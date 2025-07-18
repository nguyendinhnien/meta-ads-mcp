/**
 * Campaign Rules Utilities
 * 
 * This module provides utilities for working with campaign rules constants
 * and other rule-related functionality.
 */

// Export all helper functions and types
export * from './rules-constants-helper'

// Export specific commonly used functions for convenience
export {
  getRuleOptions,
  getRuleLabel,
  getFlatOptions,
  getSelectOptions,
  getGroupedSelectOptions,
  searchRuleOptions,
  isValidRuleValue,
  hasRuleOption
} from './rules-constants-helper'

// Re-export the original constants for direct access if needed
export { SelectCampaignConst, CreateRuleConst } from '@/constants/rules-constants'
