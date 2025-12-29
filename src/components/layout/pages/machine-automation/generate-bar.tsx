'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2Icon, SparklesIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface GenerateBarProps {
  userTextInput: string
  setUserTextInput: (value: string) => void
  aspectRatios: string[]
  setAspectRatios: (value: string[]) => void
  imageCount: number
  setImageCount: (value: number) => void
  creatorMode: string
  isLoading: boolean
  isDisabled: boolean
  onGeneratePrompt: () => void
  onGenerateCreative: () => void
  onGenerateBrainstorm: () => void
}

export function GenerateBar({
  userTextInput,
  setUserTextInput,
  aspectRatios,
  setAspectRatios,
  imageCount,
  setImageCount,
  creatorMode,
  isLoading,
  isDisabled,
  onGeneratePrompt,
  onGenerateCreative,
  onGenerateBrainstorm,
}: GenerateBarProps) {
  const handleGenerate = creatorMode === 'prompt' ? onGeneratePrompt : creatorMode === 'creative' ? onGenerateCreative : onGenerateBrainstorm;

  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isLoading) {
      setElapsedSeconds(0)
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1)
      }, 1000)
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [isLoading])

  return (
    <div className="p-4 border-t bg-white dark:bg-white/10">
      <div className="flex gap-3 items-center">
        <div className="flex-1">
          <Textarea
            id="user-text-input"
            value={userTextInput}
            onChange={(e) => setUserTextInput(e.target.value)}
            placeholder="Enter text for generation..."
            className="min-h-[40px]"
          />
        </div>
        <div className="flex items-center gap-2">
          {/* Aspect Ratio Badge Selectors */}
          <div className="flex gap-1">
            <Badge
              variant={aspectRatios.includes('1:1') ? 'default' : 'outline'}
              className={cn(
                'cursor-pointer text-xs px-3 py-1 transition-colors',
                aspectRatios.includes('1:1')
                  ? 'bg-blue-500 text-white hover:bg-blue-600'
                  : 'hover:bg-gray-100 border-gray-300'
              )}
              onClick={() => {
                setAspectRatios(['1:1'])
              }}
            >
              1:1
            </Badge>
            <Badge
              variant={aspectRatios.includes('9:16') ? 'default' : 'outline'}
              className={cn(
                'cursor-pointer text-xs px-3 py-1 transition-colors',
                aspectRatios.includes('9:16')
                  ? 'bg-blue-500 text-white hover:bg-blue-600'
                  : 'hover:bg-gray-100 border-gray-300'
              )}
              onClick={() => {
                setAspectRatios(['9:16'])
              }}
            >
              9:16
            </Badge>
          </div>

          {/* Image Count Selector */}
          {creatorMode === 'prompt' && (
            <Select
              value={imageCount.toString()}
              onValueChange={(value) => setImageCount(Number(value))}
            >
              <SelectTrigger className="w-[80px]" id="image-count">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1</SelectItem>
                <SelectItem value="2">2</SelectItem>
                <SelectItem value="4">4</SelectItem>
                <SelectItem value="8">8</SelectItem>
                <SelectItem value="12">12</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="relative">
          {isLoading && (
            <div
              className="absolute inset-0 rounded-md animate-rainbow-border"
              style={{
                background: 'linear-gradient(90deg, #FFB3BA, #FFDFBA, #FFFFBA, #BAFFC9, #BAE1FF, #E0BBE4, #FEC8D8, #FFB3BA)',
                backgroundSize: '400% 400%',
                animation: 'rainbow-move 2s linear infinite',
              }}
            />
          )}
          <Button
            onClick={handleGenerate}
            disabled={isLoading || isDisabled}
            className={cn(
              'relative',
              isLoading && 'm-[2px] w-44'
            )}
          >
            {isLoading ? (
              <Loader2Icon className="w-3 h-3 animate-spin" />
            ) : (
              <SparklesIcon className="w-4 h-4" />
            )}
            {creatorMode === 'prompt' && 'Generate'}
            {creatorMode === 'creative' && 'Generate Ideas'}
            {creatorMode === 'brainstorm' && 'Brainstorm'}
            {isLoading && <span className="ml-1">({elapsedSeconds}s)</span>}
          </Button>
        </div>
      </div>
    </div>
  )
}
