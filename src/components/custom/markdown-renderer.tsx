'use client'

import { memo, useState, useCallback, useMemo, isValidElement, cloneElement, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'
import { AdsetActionDialog, type AdsetAction } from '@/components/custom/adset-action-dialog'

export type { AdsetAction }

const INSIGHT_PATTERN = /\[campaign:\s*(\d{10,})\]/
const ADSET_PATTERN = /\[adset:\s*(\d{10,}),budget:\s*(\d+(?:\.\d+)?),status:\s*(\w+)(?:,account:\s*(\d+))?(?:,workspace:\s*([\w\d_-]+))?\]/

const getAllAdsetInfos = (text: string): Record<string, { adAccountId: string; workspaceCode: string }> => {
  const globalAdsetRegex = /\[adset:\s*(\d{10,}),budget:\s*(\d+(?:\.\d+)?),status:\s*([\w\d_]+)(?:,account:\s*(\d+))?(?:,workspace:\s*([\w\d_-]+))?\]/g
  const map: Record<string, { adAccountId: string; workspaceCode: string }> = {}
  let match
  globalAdsetRegex.lastIndex = 0
  while ((match = globalAdsetRegex.exec(text)) !== null) {
    const adsetId = match[1]
    const adAccountId = match[4] || ""
    const workspaceCode = match[5] || ""
    map[adsetId] = { adAccountId, workspaceCode }
  }
  return map
}

function processInsightChildren(
  children: ReactNode,
  onInsightClick?: (campaignId: string) => void,
  onAdsetClick?: (adsetId: string, budget: number, status: string) => void,
  isBulkMode?: boolean,
  selectedAdsetIds?: Set<string>,
  onToggleSelect?: (adsetId: string) => void,
  hasAdsetAction?: boolean,
): ReactNode {
  if (!onInsightClick && !onAdsetClick) return children

  if (typeof children === 'string') {
    // Check campaign pattern
    if (onInsightClick) {
      const match = children.match(INSIGHT_PATTERN)
      if (match) {
        const fullMatch = match[0]
        const campaignId = match[1]
        const matchIdx = children.indexOf(fullMatch)
        const cleanText = children.slice(0, matchIdx)
        const suffixText = children.slice(matchIdx + fullMatch.length)
        return (
          <>
            {cleanText}
            <button
              type="button"
              onClick={() => onInsightClick(campaignId)}
              className="ml-1.5 inline-flex items-center gap-0.5 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary hover:bg-primary/20 transition-colors cursor-pointer align-middle"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
                <path d="M8 1a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5A.75.75 0 0 1 8 1ZM10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM12.95 4.11a.75.75 0 1 0-1.06-1.06l-1.062 1.06a.75.75 0 0 0 1.061 1.062l1.06-1.062ZM15 8a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 15 8ZM11.89 12.95a.75.75 0 0 0 1.06-1.06l-1.06-1.062a.75.75 0 0 0-1.062 1.061l1.062 1.06ZM8 12a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5A.75.75 0 0 1 8 12ZM5.172 11.89a.75.75 0 0 0-1.061-1.062L3.05 11.89a.75.75 0 1 0 1.06 1.06l1.062-1.06ZM2.75 7.25a.75.75 0 0 0 0 1.5h1.5a.75.75 0 0 0 0-1.5h-1.5Z" />
              </svg>
            </button>
            {processInsightChildren(suffixText, onInsightClick, onAdsetClick, isBulkMode, selectedAdsetIds, onToggleSelect, hasAdsetAction)}
          </>
        )
      }
    }

    // Check adset pattern
    if (onAdsetClick && (isBulkMode || hasAdsetAction)) {
      const adsetMatch = children.match(ADSET_PATTERN)
      if (adsetMatch) {
        const fullMatch = adsetMatch[0]
        const [_, adsetId, budgetStr, status] = adsetMatch
        const matchIdx = children.indexOf(fullMatch)
        const cleanText = children.slice(0, matchIdx)
        const suffixText = children.slice(matchIdx + fullMatch.length)
        const isPaused = status.toUpperCase() === 'PAUSED'
        const isSelected = selectedAdsetIds?.has(adsetId) ?? false

        return (
          <>
            {cleanText}
            {isBulkMode ? (
              <span className="inline-flex items-center gap-1.5 align-middle select-none ml-1.5">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect?.(adsetId)}
                  className="size-3.5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer accent-primary"
                />
                <button
                  type="button"
                  onClick={() => onToggleSelect?.(adsetId)}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground hover:bg-primary/95 shadow-sm'
                      : isPaused
                        ? 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20 dark:text-gray-400'
                        : 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-400'
                  }`}
                >
                  {isSelected && (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
                      <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.208Z" clipRule="evenodd" />
                    </svg>
                  )}
                  {isSelected ? 'Selected' : status}
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onAdsetClick(adsetId, Number(budgetStr), status)}
                className={`ml-1.5 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer align-middle ${
                  isPaused
                    ? 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20 dark:text-gray-400'
                    : 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-400'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
                  <path d="M8 1a.75.75 0 0 1 .75.75V3h1.5a.75.75 0 0 1 0 1.5h-1.5v1.75a.75.75 0 0 1-1.5 0V4.5h-1.5a.75.75 0 0 1 0-1.5h1.5V1.75A.75.75 0 0 1 8 1ZM2 8a.75.75 0 0 1 .75-.75h10.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 8Zm3.25 3.5a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 0 1.5H6a.75.75 0 0 1-.75-.75Zm2 2.5a.75.75 0 0 1 .75-.75h.5a.75.75 0 0 1 0 1.5H8a.75.75 0 0 1-.75-.75Z" />
                </svg>
              </button>
            )}
            {processInsightChildren(suffixText, onInsightClick, onAdsetClick, isBulkMode, selectedAdsetIds, onToggleSelect, hasAdsetAction)}
          </>
        )
      }
    }

    return children
  }

  if (Array.isArray(children)) {
    return children.map((child, i) => (
      <span key={i}>{processInsightChildren(child, onInsightClick, onAdsetClick, isBulkMode, selectedAdsetIds, onToggleSelect, hasAdsetAction)}</span>
    ))
  }

  if (isValidElement(children)) {
    const element = children as any
    if (element.props && 'children' in element.props) {
      return cloneElement(element, {
        ...element.props,
        children: processInsightChildren(element.props.children, onInsightClick, onAdsetClick, isBulkMode, selectedAdsetIds, onToggleSelect, hasAdsetAction)
      })
    }
  }

  return children
}

function createMarkdownComponents(
  onInsightClick?: (campaignId: string) => void,
  onAdsetClick?: (adsetId: string, budget: number, status: string) => void,
  isBulkMode?: boolean,
  selectedAdsetIds?: Set<string>,
  onToggleSelect?: (adsetId: string) => void,
  hasAdsetAction?: boolean,
): Components {
  return {
    table: ({ children, ...props }) => (
      <div className="my-2 overflow-x-auto rounded-lg border border-border">
        <table
          className="w-full border-collapse text-xs"
          {...props}
        >
          {children}
        </table>
      </div>
    ),
    thead: ({ children, ...props }) => (
      <thead className="bg-muted/70" {...props}>
        {children}
      </thead>
    ),
    tbody: ({ children, ...props }) => (
      <tbody className="divide-y divide-border" {...props}>
        {children}
      </tbody>
    ),
    tr: ({ children, ...props }) => (
      <tr
        className="transition-colors hover:bg-muted/40"
        {...props}
      >
        {children}
      </tr>
    ),
    th: ({ children, ...props }) => (
      <th
        className="whitespace-normal break-words px-2 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider"
        {...props}
      >
        {children}
      </th>
    ),
    td: ({ children, ...props }) => (
      <td
        className="whitespace-normal break-words px-2 py-1.5 text-xs text-foreground"
        {...props}
      >
        {processInsightChildren(children, onInsightClick, onAdsetClick, isBulkMode, selectedAdsetIds, onToggleSelect, hasAdsetAction)}
      </td>
    ),
    p: ({ children, ...props }) => (
      <p className="mb-1.5 last:mb-0" {...props}>
        {processInsightChildren(children, onInsightClick, onAdsetClick, isBulkMode, selectedAdsetIds, onToggleSelect, hasAdsetAction)}
      </p>
    ),
    strong: ({ children, ...props }) => (
      <strong className="font-semibold" {...props}>
        {children}
      </strong>
    ),
    em: ({ children, ...props }) => (
      <em className="italic" {...props}>
        {children}
      </em>
    ),
    ul: ({ children, ...props }) => (
      <ul className="my-1 ml-4 list-disc space-y-0.5" {...props}>
        {children}
      </ul>
    ),
    ol: ({ children, ...props }) => (
      <ol className="my-1 ml-4 list-decimal space-y-0.5" {...props}>
        {children}
      </ol>
    ),
    li: ({ children, ...props }) => (
      <li className="text-sm" {...props}>
        {children}
      </li>
    ),
    code: ({ children, className, ...props }) => {
      const isInline = !className
      if (isInline) {
        return (
          <code
            className="rounded bg-muted px-1 py-0.5 text-[11px] font-mono text-primary"
            {...props}
          >
            {children}
          </code>
        )
      }
      return (
        <code
          className={cn('block overflow-x-auto rounded-md bg-muted p-3 text-[11px] font-mono', className)}
          {...props}
        >
          {children}
        </code>
      )
    },
    pre: ({ children, ...props }) => (
      <pre className="my-2 overflow-x-auto rounded-md bg-muted p-0" {...props}>
        {children}
      </pre>
    ),
    a: ({ children, href, ...props }) => {
      const text = typeof children === 'string' ? children : ''
      const ADSET_LINK_PATTERN = /^adset:\s*(\d{10,}),budget:\s*(\d+(?:\.\d+)?),status:\s*(\w+)(?:,account:\s*(\d+))?(?:,workspace:\s*([\w\d_-]+))?$/
      const match = text.match(ADSET_LINK_PATTERN)
      if (match && onAdsetClick) {
        const [_, adsetId, budgetStr, status] = match
        const isPaused = status.toUpperCase() === 'PAUSED'
        const isSelected = selectedAdsetIds?.has(adsetId) ?? false
        if (isBulkMode) {
          return (
            <span className="inline-flex items-center gap-1.5 align-middle select-none ml-1.5">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleSelect?.(adsetId)}
                className="size-3.5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer accent-primary"
              />
              <button
                type="button"
                onClick={() => onToggleSelect?.(adsetId)}
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-primary-foreground hover:bg-primary/95 shadow-sm'
                    : isPaused
                      ? 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20 dark:text-gray-400'
                      : 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-400'
                }`}
              >
                {isSelected && (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
                    <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.208Z" clipRule="evenodd" />
                  </svg>
                )}
                {isSelected ? 'Selected' : status}
              </button>
            </span>
          )
        } else {
          return (
            <button
              type="button"
              onClick={() => onAdsetClick(adsetId, Number(budgetStr), status)}
              className={`ml-1.5 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer align-middle ${
                isPaused
                  ? 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20 dark:text-gray-400'
                  : 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-400'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
                <path d="M8 1a.75.75 0 0 1 .75.75V3h1.5a.75.75 0 0 1 0 1.5h-1.5v1.75a.75.75 0 0 1-1.5 0V4.5h-1.5a.75.75 0 0 1 0-1.5h1.5V1.75A.75.75 0 0 1 8 1ZM2 8a.75.75 0 0 1 .75-.75h10.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 8Zm3.25 3.5a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 0 1.5H6a.75.75 0 0 1-.75-.75Zm2 2.5a.75.75 0 0 1 .75-.75h.5a.75.75 0 0 1 0 1.5H8a.75.75 0 0 1-.75-.75Z" />
              </svg>
            </button>
          )
        }
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2 hover:text-primary/80"
          {...props}
        >
          {children}
        </a>
      )
    },
    blockquote: ({ children, ...props }) => (
      <blockquote
        className="my-1.5 border-l-2 border-primary/30 pl-3 text-muted-foreground italic"
        {...props}
      >
        {children}
      </blockquote>
    ),
    hr: (props) => (
      <hr className="my-2 border-border" {...props} />
    ),
    h1: ({ children, ...props }) => (
      <h1 className="mb-2 text-lg font-bold" {...props}>{children}</h1>
    ),
    h2: ({ children, ...props }) => (
      <h2 className="mb-1.5 text-base font-bold" {...props}>{children}</h2>
    ),
    h3: ({ children, ...props }) => (
      <h3 className="mb-1 text-sm font-semibold" {...props}>{children}</h3>
    ),
  }
}

interface MarkdownRendererProps {
  content: string
  className?: string
  onInsightClick?: (campaignId: string) => void
  onAdsetAction?: (adsetId: string, action: AdsetAction, amount: number) => void
  onBulkCreateCampaign?: (adsetInfos: Array<{ adsetId: string; adAccountId: string; workspaceCode?: string }>) => void
}

function MarkdownRendererRaw({
  content,
  className,
  onInsightClick,
  onAdsetAction,
  onBulkCreateCampaign,
}: MarkdownRendererProps) {
  const [adsetDialogState, setAdsetDialogState] = useState<{ open: boolean; adsetId: string; budget: number; status: string }>({ open: false, adsetId: '', budget: 0, status: '' })
  const [isBulkMode, setIsBulkMode] = useState(false)
  const [selectedAdsetIds, setSelectedAdsetIds] = useState<Set<string>>(new Set())

  // Parse all adset IDs and their ad accounts in this markdown content
  const adsetInfosMap = useMemo(() => getAllAdsetInfos(content), [content])
  const allAdsetIds = useMemo(() => Object.keys(adsetInfosMap), [adsetInfosMap])
  const hasAdsets = allAdsetIds.length > 0

  const handleAdsetClick = useCallback((adsetId: string, budget: number, status: string) => {
    setAdsetDialogState({ open: true, adsetId, budget, status })
  }, [])

  const handleAdsetClose = useCallback(() => {
    setAdsetDialogState({ open: false, adsetId: '', budget: 0, status: '' })
  }, [])

  const handleAdsetAction = useCallback((adsetId: string, action: AdsetAction, amount: number) => {
    onAdsetAction?.(adsetId, action, amount)
  }, [onAdsetAction])

  const handleToggleSelect = useCallback((adsetId: string) => {
    setSelectedAdsetIds((prev) => {
      const next = new Set(prev)
      if (next.has(adsetId)) {
        next.delete(adsetId)
      } else {
        next.add(adsetId)
      }
      return next
    })
  }, [])

  const handleSelectAllToggle = useCallback(() => {
    setSelectedAdsetIds((prev) => {
      if (prev.size === allAdsetIds.length) {
        return new Set()
      } else {
        return new Set(allAdsetIds)
      }
    })
  }, [allAdsetIds])

  const components = createMarkdownComponents(
    onInsightClick,
    onAdsetAction || onBulkCreateCampaign ? handleAdsetClick : undefined,
    isBulkMode,
    selectedAdsetIds,
    handleToggleSelect,
    !!onAdsetAction,
  )

  const handleBulkCreate = useCallback(() => {
    if (!onBulkCreateCampaign) return
    const infos = Array.from(selectedAdsetIds).map((id) => ({
      adsetId: id,
      adAccountId: adsetInfosMap[id]?.adAccountId || "",
      workspaceCode: adsetInfosMap[id]?.workspaceCode || "",
    }))
    onBulkCreateCampaign(infos)
  }, [selectedAdsetIds, adsetInfosMap, onBulkCreateCampaign])

  return (
    <div className={cn('markdown-body relative pb-10', className)}>
      {hasAdsets && onBulkCreateCampaign && (
        <div className="mb-3 flex items-center justify-between border-b border-border/50 pb-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action Board ({allAdsetIds.length} adsets)</span>
          <button
            type="button"
            onClick={() => {
              setIsBulkMode(!isBulkMode)
              setSelectedAdsetIds(new Set()) // clear on toggle
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm transition-all duration-200 cursor-pointer border",
              isBulkMode
                ? "bg-primary border-primary text-primary-foreground hover:bg-primary/95"
                : "bg-muted hover:bg-muted/90 text-muted-foreground border-border"
            )}
          >
            {isBulkMode ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-3">
                  <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.208Z" clipRule="evenodd" />
                </svg>
                Exit Bulk Action
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-3">
                  <path d="M2.5 3A1.5 1.5 0 0 0 1 4.5v7A1.5 1.5 0 0 0 2.5 13h11a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 13.5 3h-11Zm0 1.5h11a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5ZM4 5.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5ZM4 8a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7A.5.5 0 0 1 4 8Zm.5 2a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1h-7Z" />
                </svg>
                Bulk Action Mode
              </>
            )}
          </button>
        </div>
      )}

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={components}
      >
        {content}
      </ReactMarkdown>

      {onAdsetAction && (
        <AdsetActionDialog
          open={adsetDialogState.open}
          adsetId={adsetDialogState.adsetId}
          defaultBudget={adsetDialogState.budget}
          status={adsetDialogState.status}
          onClose={handleAdsetClose}
          onAction={handleAdsetAction}
        />
      )}

      {isBulkMode && (
        <div className="sticky bottom-2 left-0 right-0 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 rounded-xl border border-border/80 bg-background/85 px-4 py-2.5 shadow-lg backdrop-blur-md transition-all duration-300 animate-in slide-in-from-bottom-2 mt-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-bold text-foreground">
              Selected {selectedAdsetIds.size} / {allAdsetIds.length} adsets
            </span>
            <span className="text-[9px] text-muted-foreground">
              Ready to bulk prefill Creator
            </span>
          </div>
          
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSelectAllToggle}
              className="rounded bg-muted hover:bg-muted/80 text-muted-foreground px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
            >
              {selectedAdsetIds.size === allAdsetIds.length ? 'Deselect All' : 'Select All'}
            </button>

            <button
              type="button"
              disabled={selectedAdsetIds.size === 0}
              onClick={handleBulkCreate}
              className="inline-flex items-center gap-1 rounded bg-primary hover:bg-primary/95 text-primary-foreground px-2.5 py-1 text-[11px] font-bold shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-3.5">
                <path fillRule="evenodd" d="M8 2a.75.75 0 0 1 .75.75v4.5h4.5a.75.75 0 0 1 0 1.5h-4.5v4.5a.75.75 0 0 1-1.5 0v-4.5h-4.5a.75.75 0 0 1 0-1.5h4.5v-4.5A.75.75 0 0 1 8 2Z" clipRule="evenodd" />
              </svg>
              Bulk Create
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export const MarkdownRenderer = memo(MarkdownRendererRaw)
