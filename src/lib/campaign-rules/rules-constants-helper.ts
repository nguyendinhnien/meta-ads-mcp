import { CreateRuleConst, SelectCampaignConst } from '@/constants/rules-constants'

// Type definitions for better TypeScript support
export type SimpleRuleKey = keyof typeof SelectCampaignConst
export type CreateRuleKey = keyof typeof CreateRuleConst
export type RuleConstantKey = SimpleRuleKey | CreateRuleKey

export type GroupedRuleKey = 'metrics' | 'operators' | 'actionType'

export interface RuleOption {
  value: string | number
  label: string
  disabled?: boolean
}

export interface GroupedRuleOption {
  label: string
  options: RuleOption[]
}

export interface SelectOption {
  value: string | number
  label: string
  disabled?: boolean
}

export interface GroupedSelectOption {
  label: string
  options: SelectOption[]
}

/**
 * Get all options for a specific rule constant key
 * @param key - The rule constant key
 * @returns Array of options or the raw array for simple types
 */
export function getRuleOptions(key: RuleConstantKey): any[] {
  if (key in SelectCampaignConst) {
    return SelectCampaignConst[key as SimpleRuleKey]
  }
  if (key in CreateRuleConst) {
    return CreateRuleConst[key as CreateRuleKey]
  }
  throw new Error(`Rule constant key "${key}" not found`)
}

/**
 * Get a specific rule item by value
 * @param key - The rule constant key
 * @param value - The value to search for
 * @returns The matching item or undefined
 */
export function getRuleItem(key: RuleConstantKey, value: any): any {
  const options = getRuleOptions(key)
  
  // Handle simple arrays (platforms, countries)
  if (typeof options[0] === 'string') {
    return options.find(item => item === value)
  }
  
  // Handle grouped options (metrics, operators, actionType)
  if (options[0] && 'options' in options[0]) {
    for (const group of options as GroupedRuleOption[]) {
      const found = group.options.find(item => item.value === value)
      if (found) return found
    }
    return undefined
  }
  
  // Handle value/label objects
  return options.find((item: any) => item.value === value)
}

/**
 * Get the label for a specific value
 * @param key - The rule constant key
 * @param value - The value to get label for
 * @returns The label string or the value itself for simple arrays
 */
export function getRuleLabel(key: RuleConstantKey, value: any): string {
  const item = getRuleItem(key, value)
  
  if (!item) return String(value)
  
  // For simple arrays, return the value itself
  if (typeof item === 'string') return item
  
  // For objects with label property
  return item.label || String(value)
}

/**
 * Get flattened options from grouped rule constants
 * @param key - The grouped rule constant key
 * @returns Flattened array of all options
 */
export function getFlatOptions(key: GroupedRuleKey): RuleOption[] {
  const options = getRuleOptions(key) as GroupedRuleOption[]
  return options.flatMap(group => group.options)
}

/**
 * Get options for a specific group within grouped rule constants
 * @param key - The grouped rule constant key
 * @param groupLabel - The group label to filter by
 * @returns Array of options for the specified group
 */
export function getGroupOptions(key: GroupedRuleKey, groupLabel: string): RuleOption[] {
  const options = getRuleOptions(key) as GroupedRuleOption[]
  const group = options.find(g => g.label === groupLabel)
  return group ? group.options : []
}

/**
 * Get all group labels for grouped rule constants
 * @param key - The grouped rule constant key
 * @returns Array of group labels
 */
export function getGroups(key: GroupedRuleKey): string[] {
  const options = getRuleOptions(key) as GroupedRuleOption[]
  return options.map(group => group.label)
}

/**
 * Get only enabled options (non-disabled)
 * @param key - The rule constant key
 * @returns Array of enabled options
 */
export function getEnabledOptions(key: RuleConstantKey): any[] {
  const options = getRuleOptions(key)
  
  // Handle simple arrays (all enabled)
  if (typeof options[0] === 'string') {
    return options
  }
  
  // Handle grouped options
  if (options[0] && 'options' in options[0]) {
    return (options as GroupedRuleOption[]).map(group => ({
      ...group,
      options: group.options.filter(item => !item.disabled)
    })).filter(group => group.options.length > 0)
  }
  
  // Handle value/label objects
  return options.filter((item: any) => !item.disabled)
}

/**
 * Get only enabled options (non-disabled)
 * @param key - The rule constant key
 * @returns Array of enabled options keys
 */
export function getEnabledOptionsKey(key: RuleConstantKey): any[] {
  const options = getEnabledOptions(key)
  return options.map(item => item.value)
}

/**
 * Get only disabled options
 * @param key - The rule constant key
 * @returns Array of disabled options
 */
export function getDisabledOptions(key: RuleConstantKey): any[] {
  const options = getRuleOptions(key)
  
  // Handle simple arrays (none disabled)
  if (typeof options[0] === 'string') {
    return []
  }
  
  // Handle grouped options
  if (options[0] && 'options' in options[0]) {
    return (options as GroupedRuleOption[]).map(group => ({
      ...group,
      options: group.options.filter(item => item.disabled)
    })).filter(group => group.options.length > 0)
  }
  
  // Handle value/label objects
  return options.filter((item: any) => item.disabled)
}

/**
 * Search for rule options containing a specific term
 * @param searchTerm - The term to search for
 * @param keys - Optional array of keys to search in (searches all if not provided)
 * @returns Array of matching options with their source key
 */
export function searchRuleOptions(searchTerm: string, keys?: RuleConstantKey[]): Array<{
  key: RuleConstantKey
  item: any
  group?: string
}> {
  const searchKeys = keys || [
    ...Object.keys(SelectCampaignConst) as SimpleRuleKey[],
    ...Object.keys(CreateRuleConst) as CreateRuleKey[]
  ]
  
  const results: Array<{
    key: RuleConstantKey
    item: any
    group?: string
  }> = []
  
  const searchLower = searchTerm.toLowerCase()
  
  for (const key of searchKeys) {
    const options = getRuleOptions(key)
    
    // Handle simple arrays
    if (typeof options[0] === 'string') {
      options.forEach(item => {
        if (item.toLowerCase().includes(searchLower)) {
          results.push({ key, item })
        }
      })
      continue
    }
    
    // Handle grouped options
    if (options[0] && 'options' in options[0]) {
      (options as GroupedRuleOption[]).forEach(group => {
        group.options.forEach(item => {
          if (item.label.toLowerCase().includes(searchLower) || 
              String(item.value).toLowerCase().includes(searchLower)) {
            results.push({ key, item, group: group.label })
          }
        })
      })
      continue
    }
    
    // Handle value/label objects
    options.forEach((item: any) => {
      if (item.label?.toLowerCase().includes(searchLower) || 
          String(item.value).toLowerCase().includes(searchLower)) {
        results.push({ key, item })
      }
    })
  }
  
  return results
}

/**
 * Find rule items by multiple values
 * @param key - The rule constant key
 * @param values - Array of values to find
 * @returns Array of matching items
 */
export function findRulesByValues(key: RuleConstantKey, values: any[]): any[] {
  return values.map(value => getRuleItem(key, value)).filter(Boolean)
}

/**
 * Check if a specific value exists in rule constants
 * @param key - The rule constant key
 * @param value - The value to check
 * @returns True if value exists
 */
export function isValidRuleValue(key: RuleConstantKey, value: any): boolean {
  return getRuleItem(key, value) !== undefined
}

/**
 * Check if a rule constant has a specific option
 * @param key - The rule constant key
 * @param value - The value to check for
 * @returns True if option exists
 */
export function hasRuleOption(key: RuleConstantKey, value: any): boolean {
  return isValidRuleValue(key, value)
}

/**
 * Format rule options for React Select components
 * @param key - The rule constant key
 * @param includeDisabled - Whether to include disabled options
 * @returns Array formatted for React Select
 */
export function getSelectOptions(key: RuleConstantKey, includeDisabled: boolean = false): SelectOption[] {
  const options = includeDisabled ? getRuleOptions(key) : getEnabledOptions(key)
  
  // Handle simple arrays
  if (typeof options[0] === 'string') {
    return options.map(item => ({
      value: item,
      label: item
    }))
  }
  
  // Handle grouped options - flatten them
  if (options[0] && 'options' in options[0]) {
    return getFlatOptions(key as GroupedRuleKey).filter(item => 
      includeDisabled || !item.disabled
    )
  }
  
  // Handle value/label objects
  return options.map((item: any) => ({
    value: item.value,
    label: item.label,
    disabled: item.disabled
  }))
}

/**
 * Format grouped rule options for React Select components
 * @param key - The grouped rule constant key
 * @param includeDisabled - Whether to include disabled options
 * @returns Array formatted for React Select with groups
 */
export function getGroupedSelectOptions(key: GroupedRuleKey, includeDisabled: boolean = false): GroupedSelectOption[] {
  const options = includeDisabled ? getRuleOptions(key) : getEnabledOptions(key)
  
  return (options as GroupedRuleOption[]).map(group => ({
    label: group.label,
    options: group.options
      .filter(item => includeDisabled || !item.disabled)
      .map(item => ({
        value: item.value,
        label: item.label,
        disabled: item.disabled
      }))
  })).filter(group => group.options.length > 0)
}

/**
 * Get all available rule constant keys
 * @returns Object with simple and grouped keys
 */
export function getAllRuleKeys(): {
  simple: SimpleRuleKey[]
  create: CreateRuleKey[]
  grouped: GroupedRuleKey[]
} {
  return {
    simple: Object.keys(SelectCampaignConst) as SimpleRuleKey[],
    create: Object.keys(CreateRuleConst) as CreateRuleKey[],
    grouped: ['metrics', 'operators', 'actionType']
  }
}

/**
 * Get statistics about rule constants
 * @returns Object with counts and details
 */
export function getRuleStats(): {
  totalKeys: number
  simpleKeys: number
  createKeys: number
  groupedKeys: number
  totalOptions: number
} {
  const keys = getAllRuleKeys()
  let totalOptions = 0
  
  // Count simple options
  keys.simple.forEach(key => {
    totalOptions += getRuleOptions(key).length
  })
  
  // Count create options
  keys.create.forEach(key => {
    const options = getRuleOptions(key)
    if (options[0] && 'options' in options[0]) {
      totalOptions += getFlatOptions(key as GroupedRuleKey).length
    } else {
      totalOptions += options.length
    }
  })
  
  return {
    totalKeys: keys.simple.length + keys.create.length,
    simpleKeys: keys.simple.length,
    createKeys: keys.create.length,
    groupedKeys: keys.grouped.length,
    totalOptions
  }
}

// Export all constants for direct access if needed
export { CreateRuleConst, SelectCampaignConst }

