'use client'

import { memo, useState, useCallback, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'
import { AdsetActionDialog, type AdsetAction } from '@/components/custom/adset-action-dialog'

export type { AdsetAction }

const INSIGHT_PATTERN = /\[campaign:\s*(\d{10,})\]\s*$/
const ADSET_PATTERN = /\[adset:\s*(\d{10,}),budget:\s*(\d+(?:\.\d+)?),status:\s*(\w+)\]\s*$/

function processInsightChildren(
  children: ReactNode,
  onInsightClick?: (campaignId: string) => void,
  onAdsetClick?: (adsetId: string, budget: number, status: string) => void,
): ReactNode {
  if (!onInsightClick && !onAdsetClick) return children

  if (typeof children === 'string') {
    // Check campaign pattern
    if (onInsightClick) {
      const match = children.match(INSIGHT_PATTERN)
      if (match) {
        const [fullMatch, campaignId] = match
        const cleanText = children.slice(0, -fullMatch.length)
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
          </>
        )
      }
    }

    // Check adset pattern
    if (onAdsetClick) {
      const adsetMatch = children.match(ADSET_PATTERN)
      if (adsetMatch) {
        const [fullMatch, adsetId, budgetStr, status] = adsetMatch
        const cleanText = children.slice(0, -fullMatch.length)
        const isPaused = status.toUpperCase() === 'PAUSED'
        return (
          <>
            {cleanText}
            <button
              type="button"
              onClick={() => onAdsetClick(adsetId, Number(budgetStr), status)}
              className={`ml-1.5 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer align-middle ${isPaused ? 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20 dark:text-gray-400' : 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-400'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
                <path d="M8 1a.75.75 0 0 1 .75.75V3h1.5a.75.75 0 0 1 0 1.5h-1.5v1.75a.75.75 0 0 1-1.5 0V4.5h-1.5a.75.75 0 0 1 0-1.5h1.5V1.75A.75.75 0 0 1 8 1ZM2 8a.75.75 0 0 1 .75-.75h10.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 8Zm3.25 3.5a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 0 1.5H6a.75.75 0 0 1-.75-.75Zm2 2.5a.75.75 0 0 1 .75-.75h.5a.75.75 0 0 1 0 1.5H8a.75.75 0 0 1-.75-.75Z" />
              </svg>
            </button>
          </>
        )
      }
    }

    return children
  }

  if (Array.isArray(children)) {
    return children.map((child, i) => (
      <span key={i}>{processInsightChildren(child, onInsightClick, onAdsetClick)}</span>
    ))
  }

  return children
}

function createMarkdownComponents(
  onInsightClick?: (campaignId: string) => void,
  onAdsetClick?: (adsetId: string, budget: number, status: string) => void,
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
        {processInsightChildren(children, onInsightClick, onAdsetClick)}
      </td>
    ),
    p: ({ children, ...props }) => (
      <p className="mb-1.5 last:mb-0" {...props}>
        {processInsightChildren(children, onInsightClick, onAdsetClick)}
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
    a: ({ children, href, ...props }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline underline-offset-2 hover:text-primary/80"
        {...props}
      >
        {children}
      </a>
    ),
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
}

function MarkdownRendererRaw({ content, className, onInsightClick, onAdsetAction }: MarkdownRendererProps) {
  const [adsetDialogState, setAdsetDialogState] = useState<{ open: boolean; adsetId: string; budget: number; status: string }>({ open: false, adsetId: '', budget: 0, status: '' })

  const handleAdsetClick = useCallback((adsetId: string, budget: number, status: string) => {
    setAdsetDialogState({ open: true, adsetId, budget, status })
  }, [])

  const handleAdsetClose = useCallback(() => {
    setAdsetDialogState({ open: false, adsetId: '', budget: 0, status: '' })
  }, [])

  const handleAdsetAction = useCallback((adsetId: string, action: AdsetAction, amount: number) => {
    onAdsetAction?.(adsetId, action, amount)
  }, [onAdsetAction])

  const components = createMarkdownComponents(onInsightClick, onAdsetAction ? handleAdsetClick : undefined)

  return (
    <div className={cn('markdown-body', className)}>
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
    </div>
  )
}

export const MarkdownRenderer = memo(MarkdownRendererRaw)
