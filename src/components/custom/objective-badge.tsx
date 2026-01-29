import { memo } from 'react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ObjectiveTypeOptions } from "@/constants/booster-constants";

interface ObjectiveBadgeProps {
  value: string
  className?: string
}


const badgeClasses: Record<string, string> = {
  blue: 'border-blue-200 bg-blue-100 text-blue-700',
  green: 'border-green-200 bg-green-100 text-green-700',
  purple: 'border-purple-200 bg-purple-100 text-purple-700',
}

function ObjectiveBadgeComponent({ value }: ObjectiveBadgeProps) {

  const selectedOption = ObjectiveTypeOptions.find((option) => option.value === value)
  if (!selectedOption) return <Badge className={cn('border px-2 py-0.5 text-xs ', 'border-red-200 bg-red-100 text-red-700')}>
    Error
  </Badge>

  const className = badgeClasses[selectedOption.color]
  return (
    <Badge className={cn('border px-2 py-0.5 text-xs', className)}>
      {selectedOption.code}
    </Badge>
  )
}

export const ObjectiveBadge = memo(ObjectiveBadgeComponent)
