'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PauseIcon, PlayIcon, TrendingUpIcon, TrendingDownIcon } from 'lucide-react'

export type AdsetAction = 'pause' | 'resume' | 'increase' | 'decrease'

interface AdsetActionDialogProps {
  open: boolean
  adsetId: string
  defaultBudget?: number
  status?: string
  onClose: () => void
  onAction: (adsetId: string, action: AdsetAction, amount: number) => void
}

export function AdsetActionDialog({ open, adsetId, defaultBudget = 0, status = '', onClose, onAction }: AdsetActionDialogProps) {
  const [amount, setAmount] = useState(defaultBudget)
  const isActive = status.toUpperCase() === 'ACTIVE'

  const handleAction = useCallback((action: AdsetAction) => {
    onAction(adsetId, action, amount)
    onClose()
  }, [adsetId, amount, onAction, onClose])

  useEffect(() => {
    setAmount(defaultBudget)
  }, [defaultBudget])

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-sm">Adset Action</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground truncate">
            ID: {adsetId}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {amount > 0 && <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground whitespace-nowrap">Budget ($)</label>
            <Input
              type="number"
              min={0}
              step={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="h-8 text-sm"
            />
          </div>}

          <div className="grid grid-cols-2 gap-2">
            {isActive ? (
              <Button
                size="sm"
                variant="outline"
                className="text-xs gap-1.5 col-span-2"
                onClick={() => handleAction('pause')}
              >
                <PauseIcon className="size-3" />
                Pause
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="text-xs gap-1.5 col-span-2"
                onClick={() => handleAction('resume')}
              >
                <PlayIcon className="size-3" />
                Resume
              </Button>
            )}
            {amount > 0 && <Button
              size="sm"
              variant="default"
              className="text-xs gap-1.5"
              onClick={() => handleAction('increase')}
            >
              <TrendingUpIcon className="size-3" />
              Increase
            </Button>}
            {amount > 0 && <Button
              size="sm"
              variant="secondary"
              className="text-xs gap-1.5"
              onClick={() => handleAction('decrease')}
            >
              <TrendingDownIcon className="size-3" />
              Decrease
            </Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
