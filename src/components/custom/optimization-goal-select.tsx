import { memo, useCallback, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ObjectiveBadge } from '@/components/custom/objective-badge'
import { cn } from '@/lib/utils'
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react'
import { ObjectiveTypeOption } from '@/lib/types'
import { ObjectiveTypeOptions } from "@/constants/booster-constants";


interface OptimizationGoalSelectProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  options?: ObjectiveTypeOption[]
  badgeClasses?: Record<string, string>
  id?: string
  label?: string
  placeholder?: string
  className?: string
}



function OptimizationGoalSelectComponent({
  value,
  onChange,
  disabled = false,
  options = ObjectiveTypeOptions,
  id = 'objective-type',
  label = 'Objective Type',
  placeholder = 'Select objective type...',
  className,
}: OptimizationGoalSelectProps) {
  const [open, setOpen] = useState(false)

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  )

  const handleSelect = useCallback(
    (currentValue: string) => {
      setOpen(false)
      onChange(currentValue)
    },
    [onChange],
  )

  return (
    <div className={cn('grid grid-cols-4 items-center gap-4', className)}>
      <Label htmlFor={id} className={cn('text-right')}>
        {label}
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            disabled={disabled}
            variant='outline'
            role='combobox'
            id={id}
            className='col-span-3 w-full justify-between'
          >
            {selectedOption ? (
              <span className='flex items-center gap-2'>
                <ObjectiveBadge
                  value={selectedOption.value}
                />
                <span>{selectedOption.label}</span>
              </span>
            ) : (
              placeholder
            )}
            <ChevronsUpDownIcon className='opacity-50' />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          onOpenAutoFocus={(e) => e.preventDefault()}
          className='p-0'
          style={{ pointerEvents: 'auto' }}
        >
          <Command>
            <CommandList>
              <CommandEmpty>No objective type found.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    onSelect={handleSelect}
                  >
                    <span className='flex items-center gap-2'>
                      <div className='w-[40px]'>
                        <ObjectiveBadge
                          value={option.value}
                        />
                      </div>
                      <span>{option.label}</span>
                    </span>
                    <CheckIcon
                      className={cn(
                        'ml-auto',
                        value === option.value
                          ? 'opacity-100'
                          : 'opacity-0',
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}

export const OptimizationGoalSelect = memo(OptimizationGoalSelectComponent)
