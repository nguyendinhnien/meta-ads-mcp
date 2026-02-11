'use client'

import {
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
} from 'react'
import { Loader2Icon } from 'lucide-react'
import { SparklesIcon } from '@/components/animate-ui/icons/sparkles'
import ConfirmAlert from '@/components/custom/confirm-alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useApiAI } from '@/lib/hooks/use-api-ai'
import { cn } from '@/lib/utils'
import type { AssetConfig } from '@/lib/types'
import { toast } from 'sonner'

interface AiGeneratorCardProps {
  workspaceCode: string
  defaultAssetsSelected?: AssetConfig[]
  primaryTexts: string[]
  setPrimaryTexts: Dispatch<SetStateAction<string[]>>
  headlines: string[]
  setHeadlines: Dispatch<SetStateAction<string[]>>
}

export function AiGeneratorCard({
  workspaceCode,
  defaultAssetsSelected,
  primaryTexts,
  setPrimaryTexts,
  headlines,
  setHeadlines,
}: AiGeneratorCardProps) {
  const customPromptRef = useRef<HTMLInputElement | null>(null)
  const { isLoadingGenerate, doAIMachineGenerateText } = useApiAI()
  const [openConfirm, setOpenConfirm] = useState(false)
  const [customPrompt, setCustomPrompt] = useState('')
  const [generatedPrimaryTexts, setGeneratedPrimaryTexts] = useState<string[]>([])
  const [generatedHeadlines, setGeneratedHeadlines] = useState<string[]>([])
  const [usedPrimaryTexts, setUsedPrimaryTexts] = useState<string[]>([])
  const [usedHeadlines, setUsedHeadlines] = useState<string[]>([])
  const [openUseAllConfirm, setOpenUseAllConfirm] = useState(false)

  const handleUsePrimaryText = (text: string) => {

    // nếu primaryTexts[0] là empty string thì replace
    if (primaryTexts.length > 0 && primaryTexts[0] === "") {
      setPrimaryTexts([text, ...primaryTexts.slice(1)]);
    } else {
      setPrimaryTexts((prev) => (prev.length >= 5 ? prev : [...prev, text]));
    }

    setUsedPrimaryTexts((prev) => (prev.includes(text) ? prev : [...prev, text]))
  }

  const handleUseHeadline = (text: string) => {
    // nếu headlines[0] là empty string thì replace
    if (headlines.length > 0 && headlines[0] === "") {
      setHeadlines([text, ...headlines.slice(1)]);
    } else {
      setHeadlines((prev) => (prev.length >= 5 ? prev : [...prev, text]));
    }
    setUsedHeadlines((prev) => (prev.includes(text) ? prev : [...prev, text]))
  }

  const hasExistingTexts = (texts: string[]) =>
    texts.some((text) => text.trim() !== '')

  const applyUseAll = () => {
    const nextPrimaryTexts = generatedPrimaryTexts.slice(0, 5)
    const nextHeadlines = generatedHeadlines.slice(0, 5)

    setPrimaryTexts(nextPrimaryTexts)
    setHeadlines(nextHeadlines)
    setUsedPrimaryTexts(nextPrimaryTexts)
    setUsedHeadlines(nextHeadlines)
  }

  const handleUseAll = () => {
    const hasExisting =
      hasExistingTexts(primaryTexts) || hasExistingTexts(headlines)

    if (hasExisting) {
      setOpenUseAllConfirm(true)
      return
    }

    applyUseAll()
  }

  const processGenerateText = async () => {
    const assetCode = defaultAssetsSelected?.[0]?.assetCode || ''
    if (!assetCode) {
      return
    }

    const responseData = await doAIMachineGenerateText({
      action: 'generate_ad_text',
      customPrompt,
      workspaceCode,
      assetCode,
      options: {},
    })

    if (responseData?.error) {
      return
    }

    setGeneratedPrimaryTexts(responseData.primaryTexts || [])
    setGeneratedHeadlines(responseData.headlines || [])
    setUsedPrimaryTexts([])
    setUsedHeadlines([])
  }

  const handleAiGenerateText = () => {
    if (!customPrompt || customPrompt.trim() === '') {
      toast.error('Please enter a custom prompt to guide AI.')
      customPromptRef.current?.focus()
      return
    }

    /* if (primaryTexts[0] !== '' || headlines[0] !== '') {
      setOpenConfirm(true)
      return
    } */

    processGenerateText()
  }

  const handleCustomPromptKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key !== 'Enter') {
      return
    }

    event.preventDefault()

    if (isLoadingGenerate) {
      return
    }

    handleAiGenerateText()
  }

  return (
    <>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <h4 className="text-lg font-semibold flex gap-2">
              AI Generator
            </h4>
          </div>
          <div className="mt-2 flex gap-2">
            <Input
              ref={customPromptRef}
              name="customPrompt"
              required={true}
              placeholder="Enter a custom prompt to guide AI *"
              className="w-full"
              value={customPrompt}
              onChange={(event) => setCustomPrompt(event.target.value)}
              onKeyDown={handleCustomPromptKeyDown}
            />
            <div className="relative">
              {isLoadingGenerate && (
                <div
                  className="absolute inset-0 rounded-md animate-rainbow-border"
                  style={{
                    background:
                      'linear-gradient(90deg, #FFB3BA, #FFDFBA, #FFFFBA, #BAFFC9, #BAE1FF, #E0BBE4, #FEC8D8, #FFB3BA)',
                    backgroundSize: '400% 400%',
                    animation: 'rainbow-move 2s linear infinite',
                  }}
                />
              )}
              <Button
                disabled={isLoadingGenerate}
                className={cn('ml-2', isLoadingGenerate && 'm-[2px]')}
                variant="outline"
                onClick={handleAiGenerateText}
              >
                {isLoadingGenerate ? (
                  <Loader2Icon className="w-4 h-4 animate-spin" />
                ) : (
                  <SparklesIcon
                    animateOnHover
                    className={cn(
                      'cursor-pointer min-w-6 transition-transform duration-200 hover:scale-120 text-purple-500',
                    )}
                  />
                )}
              </Button>
            </div>
          </div>
          {generatedPrimaryTexts.length > 0 && (
            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-sm font-medium text-gray-700">
                  Generated texts
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleUseAll}
                >
                  Use All
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase text-gray-500">
                    Primary texts
                  </div>
                  {generatedPrimaryTexts.length === 0 ? (
                    <p className="text-sm text-gray-500">No results</p>
                  ) : (
                    <ul className="space-y-2">
                      {generatedPrimaryTexts.map((text, index) => (
                        <li
                          key={`generated-primary-${index}`}
                          className={cn(
                            'flex items-start justify-between gap-2 rounded-md bg-white p-2 shadow-sm',
                            usedPrimaryTexts.includes(text) && 'opacity-50',
                          )}
                        >
                          <p className="text-sm text-gray-700">{text}</p>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={primaryTexts.length >= 5}
                            onClick={() => handleUsePrimaryText(text)}
                          >
                            Use
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase text-gray-500">
                    Headlines
                  </div>
                  {generatedHeadlines.length === 0 ? (
                    <p className="text-sm text-gray-500">No results</p>
                  ) : (
                    <ul className="space-y-2">
                      {generatedHeadlines.map((text, index) => (
                        <li
                          key={`generated-headline-${index}`}
                          className={cn(
                            'flex items-start justify-between gap-2 rounded-md bg-white p-2 shadow-sm',
                            usedHeadlines.includes(text) && 'opacity-50',
                          )}
                        >
                          <p className="text-sm text-gray-700">{text}</p>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={headlines.length >= 5}
                            onClick={() => handleUseHeadline(text)}
                          >
                            Use
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <ConfirmAlert
        title="Existing texts?"
        description="Generate AI will clear your existing texts. Are you sure ?"
        open={openConfirm}
        setOpen={setOpenConfirm}
        onConfirm={processGenerateText}
        isLoading={false}
      />
      <ConfirmAlert
        title="Overwrite existing texts?"
        description="Use All will overwrite your current texts. Continue?"
        open={openUseAllConfirm}
        setOpen={setOpenUseAllConfirm}
        onConfirm={applyUseAll}
        isLoading={false}
      />
    </>
  )
}
