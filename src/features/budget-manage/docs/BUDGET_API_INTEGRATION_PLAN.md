# Budget-Manage API Integration Plan

## Executive Summary

This document outlines the implementation plan to replace all mock/hardcoded data in the budget-manage feature with real backend API integration. The feature currently uses five distinct mock datasets across four phases. This plan provides a systematic approach to migrate to production-ready API calls while maintaining backward compatibility during development.

---

## Current State Analysis

### Mock Data Inventory

| Data Set | Location | Used In | Records | Size |
|----------|----------|---------|---------|------|
| **MOCK_TRACKING_DATA** | budget-manage-constants.ts:26 | Phase 3 | 5 games | ~500 lines |
| **MOCK_MONTHLY_TREND_DATA** | budget-manage-constants.ts:298 | Phase 4 | 12 months | ~150 lines |
| **MOCK_DASHBOARD_KPIS** | budget-manage-constants.ts:187 | Phase 4 | 1 object | ~20 lines |
| **MOCK_UNIVERSAL_APP_NAMES_DATA** | budget-manage-constants.ts:363 | Phase 4 | 3 categories | ~50 lines |
| **MOCK_APP_NAMES_DATA** | budget-manage-constants.ts:463 | Phase 4 | 5 apps | ~80 lines |
| **Phase 1 previous month data** | Phase1InitialApproval.tsx:30 | Phase 1 | Inline | ~15 lines |
| **Phase 2 current performance** | Phase2OfficialApproval.tsx:35 | Phase 2 | Inline | ~50 lines |

### Hardcoded Configuration

| Item | Location | Issue |
|------|----------|-------|
| **Filter Options** | FilterBar.tsx | Months, apps, channels, platforms are static arrays |
| **Role Definitions** | Client-side only | No backend authentication integration |
| **Phase Labels** | budget-manage-constants.ts | Static labels (acceptable) |

---

## API Architecture Overview

### Proposed Backend Endpoints

#### Base URL Structure

```
# Main API (following existing pattern)
BASE_URL = https://api.ua-booster.com/api/v1

# Budget Management endpoints
/budget-manage/*
```

#### Endpoint Specifications

##### 1. Phase 1 Endpoints

```http
# Get previous month performance (for reference in new request)
GET /budget-manage/previous-month
Query Params:
  - month: string (YYYY-MM format)
  - appName?: string
  - channel?: string
  - platform?: string
Response:
{
  "grossRevenue": number,
  "marketingCost": number,
  "installs": number,
  "cpi": number,
  "mktRevenueRatio": number
}

# Submit budget request
POST /budget-manage/requests
Body:
{
  "appName": string,
  "channel": string,
  "platform": string,
  "month": string,
  "expectedGrossRevenue": number,
  "marketingCost": number,
  "installs": number,
  "justification": string,
  "requestedBy": string (user ID),
  "requestedAt": string (ISO timestamp)
}
Response:
{
  "requestId": string,
  "status": "pending_finance",
  "createdAt": string
}
```

##### 2. Phase 2 Endpoints

```http
# Get current month performance vs initial approval
GET /budget-manage/current-performance
Query Params:
  - month: string (current month)
  - appName?: string
  - channel?: string
  - platform?: string
Response:
{
  "items": [
    {
      "appName": string,
      "channel": string,
      "platform": string,
      "initialApproval": {
        "grossRevenue": number,
        "marketingCost": number,
        "installs": number,
        "cpi": number
      },
      "actualPerformance": {
        "grossRevenue": number,
        "marketingCost": number,
        "installs": number,
        "cpi": number
      },
      "runRatePercent": number,
      "alert": "over" | "under" | null,
      "reviseStatus": "none" | "pending_finance" | "pending_ceo" | "approved"
    }
  ]
}

# Submit budget revision
POST /budget-manage/revisions
Body:
{
  "appName": string,
  "month": string,
  "revisedMarketingCost": number,
  "revisedInstalls": number,
  "justification": string,
  "submittedBy": string (user ID)
}
Response:
{
  "revisionId": string,
  "status": "pending_finance",
  "createdAt": string
}

# Get pending revisions for approval
GET /budget-manage/revisions/pending
Query Params:
  - role: "finance" | "ceo"
  - month?: string
Response:
{
  "revisions": [
    {
      "id": string,
      "appName": string,
      "submittedBy": string,
      "submittedAt": string,
      "currentBudget": number,
      "revisedBudget": number,
      "justification": string,
      "status": "pending_finance" | "pending_ceo",
      "approvalChain": ["finance", "ceo"]
    }
  ]
}

# Approve revision
POST /budget-manage/revisions/:id/approve
Body:
{
  "approvedBy": string (user ID),
  "role": "finance" | "ceo",
  "notes?: string
}

# Reject revision
POST /budget-manage/revisions/:id/reject
Body:
{
  "rejectedBy": string (user ID),
  "role": "finance" | "ceo",
  "reason": string
}
```

##### 3. Phase 3 Endpoints

```http
# Get tracking data (all approval stages + actual)
GET /budget-manage/tracking
Query Params:
  - month?: string (defaults to current month)
  - appName?: string
  - channel?: string
  - platform?: string
  - page?: number (default: 1)
  - limit?: number (default: 50)
Response:
{
  "items": [
    {
      "appName": string,
      "channel": string,
      "platform": string,

      "initialApproval": {
        "grossRevenue": number,
        "marketingCost": number,
        "installs": number,
        "cpi": number
      },

      "officialApproval": {
        "grossRevenue": number,
        "marketingCost": number,
        "installs": number,
        "cpi": number
      },

      "officialApproval2": {  // If revised
        "grossRevenue": number,
        "marketingCost": number,
        "installs": number,
        "cpi": number
      },

      "actualPerformance": {
        "grossRevenue": number,
        "marketingCost": number,
        "installs": number,
        "cpi": number
      },

      "rationaleForAdjustment": string,
      "reviseStatus": "none" | "approved" | "pending",
      "alert": "over" | "under" | null
    }
  ],
  "pagination": {
    "page": number,
    "limit": number,
    "total": number,
    "totalPages": number
  }
}
```

##### 4. Phase 4 Endpoints

```http
# Get dashboard KPIs
GET /budget-manage/kpis
Query Params:
  - month: string (YYYY-MM)
Response:
{
  "currentMonth": {
    "forecasted": {
      "revenue": number,
      "mkt": number,
      "grossProfit": number
    },
    "actual": {
      "revenue": number,
      "mkt": number,
      "grossProfit": number
    }
  },
  "ytd": {
    "budget": {
      "revenue": number,
      "mkt": number,
      "grossProfit": number
    },
    "actual": {
      "revenue": number,
      "mkt": number,
      "grossProfit": number
    }
  }
}

# Get monthly trend data (12 months)
GET /budget-manage/trends/monthly
Query Params:
  - startMonth: string (YYYY-MM)
  - endMonth: string (YYYY-MM)
  - appName?: string
  - channel?: string
Response:
{
  "months": [
    {
      "month": string (YYYY-MM),
      "revenue": number,
      "mktCost": number,
      "grossProfit": number,
      "mktRatio": number
    }
  ]
}

# Get universal app names performance (aggregated by category)
GET /budget-manage/performance/universal
Query Params:
  - month: string (YYYY-MM)
Response:
{
  "categories": [
    {
      "name": string,
      "appNames": string[],
      "currentMonth": {
        "revenue": number,
        "mkt": number,
        "grossProfit": number
      },
      "prevMonth": {
        "revenue": number,
        "mkt": number,
        "grossProfit": number
      },
      "ytd": {
        "revenue": number,
        "mkt": number
      },
      "forecasted": {
        "revenue": number
      }
    }
  ]
}

# Get individual app names performance
GET /budget-manage/performance/apps
Query Params:
  - month: string (YYYY-MM)
  - channel?: string
  - platform?: string
Response:
{
  "apps": [
    {
      "name": string,
      "channel": string,
      "platform": string,
      "currentMonth": {
        "revenue": number,
        "mkt": number,
        "grossProfit": number
      },
      "prevMonth": {
        "revenue": number,
        "mkt": number,
        "grossProfit": number
      },
      "ytd": {
        "revenue": number,
        "mkt": number
      },
      "forecasted": {
        "revenue": number
      }
    }
  ]
}
```

##### 5. Filter Options Endpoints

```http
# Get available filter options
GET /budget-manage/filters
Response:
{
  "months": string[],  // ["2024-01", "2024-02", ...]
  "appNames": string[],
  "channels": string[],
  "platforms": string[]
}
```

---

## Implementation Plan

### Phase 1: Preparation & Setup

**Duration**: 1-2 days

#### Tasks

1. **Backend API Development** (Backend Team)
   - [ ] Create database schema for budget management
   - [ ] Implement all 15+ API endpoints
   - [ ] Add authentication middleware
   - [ ] Add role-based authorization (requester, finance, ceo)
   - [ ] Write API tests
   - [ ] Deploy to QC environment

2. **Frontend Setup** (Frontend Team)
   - [ ] Review existing axios instance configuration
   - [ ] Define API base URLs in environment variables
   - [ ] Create TypeScript response types matching API specs
   - [ ] Set up error handling patterns

#### Deliverables
- Backend APIs deployed to QC
- API documentation (Swagger/Postman)
- Environment variables configured

---

### Phase 2: Update API Hook

**Duration**: 1 day

**File**: [src/features/budget-manage/hooks/use-api-budget-manage.ts](src/features/budget-manage/hooks/use-api-budget-manage.ts)

#### Current Code Pattern

```typescript
export const useApiBudgetManage = () => {
  // Phase 3: Get tracking data
  const getTrackingData = async (filters?: FilterState) => {
    await new Promise((resolve) => setTimeout(resolve, 500))

    let filteredData = MOCK_TRACKING_DATA
    if (filters) {
      // Apply filters...
    }

    return filteredData
  }

  // ... more mock functions
}
```

#### New Implementation

```typescript
import { axiosInstance } from "@/lib/axios-instance"
import { useCallback, useState } from "react"

export const useApiBudgetManage = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  // Phase 1: Get previous month performance
  const getPreviousMonthPerformance = useCallback(async (filters: FilterState) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/previous-month", {
        params: {
          month: filters.month,
          appName: filters.appName !== "All" ? filters.appName : undefined,
          channel: filters.channel !== "All" ? filters.channel : undefined,
          platform: filters.platform !== "All" ? filters.platform : undefined,
        },
      })

      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch data"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 1: Submit budget request
  const submitBudgetRequest = useCallback(async (data: Phase1FormData) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.post("/budget-manage/requests", data)
      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to submit request"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 2: Get current performance
  const getCurrentPerformance = useCallback(async (filters: FilterState) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/current-performance", {
        params: {
          month: filters.month,
          appName: filters.appName !== "All" ? filters.appName : undefined,
          channel: filters.channel !== "All" ? filters.channel : undefined,
          platform: filters.platform !== "All" ? filters.platform : undefined,
        },
      })

      return response.data.items
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch data"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 2: Submit revision
  const submitRevision = useCallback(async (appName: string, revisionData: any) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.post("/budget-manage/revisions", {
        appName,
        ...revisionData,
      })
      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to submit revision"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 2: Approve revision
  const approveRevision = useCallback(async (id: string, approvedBy: string, role: UserRole) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.post(`/budget-manage/revisions/${id}/approve`, {
        approvedBy,
        role,
      })
      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to approve revision"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 2: Reject revision
  const rejectRevision = useCallback(async (id: string, rejectedBy: string, role: UserRole, reason: string) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.post(`/budget-manage/revisions/${id}/reject`, {
        rejectedBy,
        role,
        reason,
      })
      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to reject revision"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 3: Get tracking data
  const getTrackingData = useCallback(async (filters?: FilterState) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/tracking", {
        params: {
          month: filters?.month,
          appName: filters?.appName !== "All" ? filters?.appName : undefined,
          channel: filters?.channel !== "All" ? filters?.channel : undefined,
          platform: filters?.platform !== "All" ? filters?.platform : undefined,
        },
      })

      return response.data.items
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch tracking data"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 4: Get monthly trend data
  const getMonthlyTrendData = useCallback(async (startMonth: string, endMonth: string) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/trends/monthly", {
        params: { startMonth, endMonth },
      })

      return response.data.months
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch trend data"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 4: Get dashboard KPIs
  const getDashboardKPIs = useCallback(async (month: string) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/kpis", {
        params: { month },
      })

      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch KPIs"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 4: Get universal app names performance
  const getUniversalAppNamesData = useCallback(async (month: string) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/performance/universal", {
        params: { month },
      })

      return response.data.categories
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch universal data"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Phase 4: Get individual app names performance
  const getAppNamesData = useCallback(async (month: string, filters?: FilterState) => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/performance/apps", {
        params: {
          month,
          channel: filters?.channel !== "All" ? filters?.channel : undefined,
          platform: filters?.platform !== "All" ? filters?.platform : undefined,
        },
      })

      return response.data.apps
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch app data"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Get filter options
  const getFilterOptions = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.get("/budget-manage/filters")
      return response.data
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch filters"))
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    error,
    getPreviousMonthPerformance,
    submitBudgetRequest,
    getCurrentPerformance,
    submitRevision,
    approveRevision,
    rejectRevision,
    getTrackingData,
    getMonthlyTrendData,
    getDashboardKPIs,
    getUniversalAppNamesData,
    getAppNamesData,
    getFilterOptions,
  }
}
```

#### Tasks

- [ ] Add loading and error state management
- [ ] Implement all API calls with proper error handling
- [ ] Add request/response type definitions
- [ ] Test error scenarios (network errors, 404, 500, etc.)
- [ ] Add request cancellation for component unmount
- [ ] Add retry logic for failed requests (optional)

---

### Phase 3: Update Phase 1 Component

**Duration**: 0.5 days

**File**: [src/features/budget-manage/components/phases/Phase1InitialApproval.tsx](src/features/budget-manage/components/phases/Phase1InitialApproval.tsx)

#### Changes Required

**Current**:
```typescript
const previousMonthData = {
  grossRevenue: 850000,
  marketingCost: 180000,
  installs: 15000,
  cpi: 12.0,
  mktRevenueRatio: 21.18,
}
```

**New**:
```typescript
const { filters } = useBudgetManage()
const { getPreviousMonthPerformance, submitBudgetRequest, loading, error } = useApiBudgetManage()
const [previousMonthData, setPreviousMonthData] = useState(null)

useEffect(() => {
  const fetchData = async () => {
    try {
      const data = await getPreviousMonthPerformance(filters)
      setPreviousMonthData(data)
    } catch (err) {
      console.error("Failed to load previous month data:", err)
    }
  }

  fetchData()
}, [filters, getPreviousMonthPerformance])
```

#### Tasks

- [ ] Replace hardcoded `previousMonthData` with API call
- [ ] Add loading state UI (skeleton or spinner)
- [ ] Add error state UI with retry button
- [ ] Update submit handler to use `submitBudgetRequest`
- [ ] Add success toast notification
- [ ] Test form submission flow

---

### Phase 4: Update Phase 2 Component

**Duration**: 0.5 days

**File**: [src/features/budget-manage/components/phases/Phase2OfficialApproval.tsx](src/features/budget-manage/components/phases/Phase2OfficialApproval.tsx)

#### Changes Required

**Current**:
```typescript
const currentPerformance = [
  {
    appName: "Puzzle Quest",
    channel: "Facebook",
    // ... hardcoded data
  },
  // ... more items
]
```

**New**:
```typescript
const { role, filters } = useBudgetManage()
const {
  getCurrentPerformance,
  submitRevision,
  approveRevision,
  rejectRevision,
  loading,
  error
} = useApiBudgetManage()
const [currentPerformance, setCurrentPerformance] = useState([])

useEffect(() => {
  const fetchData = async () => {
    try {
      const data = await getCurrentPerformance(filters)
      setCurrentPerformance(data)
    } catch (err) {
      console.error("Failed to load current performance:", err)
    }
  }

  fetchData()
}, [filters, getCurrentPerformance])
```

#### Tasks

- [ ] Replace hardcoded `currentPerformance` array with API call
- [ ] Add loading state UI
- [ ] Add error handling UI
- [ ] Update revision submit handler to use `submitRevision`
- [ ] Update approval actions to use `approveRevision`/`rejectRevision`
- [ ] Add success/error toast notifications
- [ ] Test approval workflow

---

### Phase 5: Update Phase 3 Component

**Duration**: 0.5 days

**File**: [src/features/budget-manage/components/phases/Phase3Tracking.tsx](src/features/budget-manage/components/phases/Phase3Tracking.tsx)

#### Changes Required

**Current**:
```typescript
import { MOCK_TRACKING_DATA } from "@/features/budget-manage/budget-manage-constants"

const trackingData = useMemo(() => {
  let filteredData = MOCK_TRACKING_DATA
  // Apply filters...
  return filteredData
}, [filters])
```

**New**:
```typescript
const { filters } = useBudgetManage()
const { getTrackingData, loading, error } = useApiBudgetManage()
const [trackingData, setTrackingData] = useState([])

useEffect(() => {
  const fetchData = async () => {
    try {
      const data = await getTrackingData(filters)
      setTrackingData(data)
    } catch (err) {
      console.error("Failed to load tracking data:", err)
    }
  }

  fetchData()
}, [filters, getTrackingData])
```

#### Tasks

- [ ] Replace `MOCK_TRACKING_DATA` with API call
- [ ] Remove filter logic (now handled by backend)
- [ ] Add loading state UI
- [ ] Add error handling UI with retry
- [ ] Update pagination if needed
- [ ] Test filtering functionality
- [ ] Test export with real data

---

### Phase 6: Update Phase 4 Component

**Duration**: 1 day

**File**: [src/features/budget-manage/components/phases/Phase4Reporting.tsx](src/features/budget-manage/components/phases/Phase4Reporting.tsx)

#### Changes Required

Replace **4 separate mock datasets** with API calls:

**Current**:
```typescript
import {
  MOCK_DASHBOARD_KPIS,
  MOCK_MONTHLY_TREND_DATA,
  MOCK_UNIVERSAL_APP_NAMES_DATA,
  MOCK_APP_NAMES_DATA,
} from "@/features/budget-manage/budget-manage-constants"
```

**New**:
```typescript
const { filters } = useBudgetManage()
const {
  getDashboardKPIs,
  getMonthlyTrendData,
  getUniversalAppNamesData,
  getAppNamesData,
  loading,
  error,
} = useApiBudgetManage()

const [kpis, setKpis] = useState(null)
const [trendData, setTrendData] = useState([])
const [universalData, setUniversalData] = useState([])
const [appData, setAppData] = useState([])

useEffect(() => {
  const fetchAllData = async () => {
    try {
      const [kpisRes, trendsRes, universalRes, appsRes] = await Promise.all([
        getDashboardKPIs(filters.month),
        getMonthlyTrendData("2024-01", "2024-12"),  // Last 12 months
        getUniversalAppNamesData(filters.month),
        getAppNamesData(filters.month, filters),
      ])

      setKpis(kpisRes)
      setTrendData(trendsRes)
      setUniversalData(universalRes)
      setAppData(appsRes)
    } catch (err) {
      console.error("Failed to load reporting data:", err)
    }
  }

  fetchAllData()
}, [filters, getDashboardKPIs, getMonthlyTrendData, getUniversalAppNamesData, getAppNamesData])
```

#### Tasks

- [ ] Replace all 4 mock datasets with API calls
- [ ] Implement parallel data fetching with `Promise.all`
- [ ] Add comprehensive loading states (per section)
- [ ] Add error handling with partial data display
- [ ] Update chart data mapping for API response format
- [ ] Update table data mapping
- [ ] Test all 4 data sources independently
- [ ] Test export with real data

---

### Phase 7: Update FilterBar Component

**Duration**: 0.5 days

**File**: [src/features/budget-manage/components/filters/FilterBar.tsx](src/features/budget-manage/components/filters/FilterBar.tsx)

#### Changes Required

**Current**:
```typescript
const months = ["2024-01", "2024-02", /* ... hardcoded */]
const appNames = ["All", "Puzzle Quest", /* ... hardcoded */]
const channels = ["All", "Facebook", "Google", /* ... hardcoded */]
const platforms = ["All", "iOS", "Android", /* ... hardcoded */]
```

**New**:
```typescript
const { getFilterOptions } = useApiBudgetManage()
const [filterOptions, setFilterOptions] = useState({
  months: [],
  appNames: [],
  channels: [],
  platforms: [],
})

useEffect(() => {
  const fetchOptions = async () => {
    try {
      const options = await getFilterOptions()
      setFilterOptions({
        months: options.months,
        appNames: ["All", ...options.appNames],
        channels: ["All", ...options.channels],
        platforms: ["All", ...options.platforms],
      })
    } catch (err) {
      console.error("Failed to load filter options:", err)
      // Fallback to hardcoded options
    }
  }

  fetchOptions()
}, [getFilterOptions])
```

#### Tasks

- [ ] Replace hardcoded filter arrays with API call
- [ ] Add fallback to hardcoded values on error
- [ ] Add "All" option to each filter
- [ ] Test dynamic filter population
- [ ] Handle empty filter options gracefully

---

### Phase 8: Environment Configuration

**Duration**: 0.5 days

#### Environment Variables

Add to `.env.qc`, `.env.development`, `.env.production`:

```bash
# Budget Management API Base URL
NEXT_PUBLIC_BUDGET_API_URL=https://api-qc.ua-booster.com/api/v1

# Or use existing base URL if budget endpoints are on same API
# NEXT_PUBLIC_API_URL already exists
```

#### Update axios-instance.js

```typescript
// If budget API is on separate service
export const budgetApiInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BUDGET_API_URL,
  // ... same config as main instance
})

// Or use existing axiosInstance if on same API
```

#### Tasks

- [ ] Add environment variables to all env files
- [ ] Update axios instance configuration
- [ ] Test QC environment connection
- [ ] Document environment setup in README

---

### Phase 9: Error Handling & Loading States

**Duration**: 1 day

#### Global Error Handler

Create: `src/features/budget-manage/components/shared/ErrorDisplay.tsx`

```typescript
interface ErrorDisplayProps {
  error: Error | null
  retry?: () => void
  title?: string
}

export function ErrorDisplay({ error, retry, title = "Failed to load data" }: ErrorDisplayProps) {
  if (!error) return null

  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {error.message}
        {retry && (
          <Button variant="outline" size="sm" onClick={retry} className="ml-4">
            Retry
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
```

#### Loading State Components

Already exist:
- `<PhaseSkeleton />` for phases
- `<ChartSkeleton />` for charts

Add as needed:
- Table skeleton
- KPI card skeleton

#### Tasks

- [ ] Create reusable error display component
- [ ] Add retry functionality to all API calls
- [ ] Implement proper loading states in all phases
- [ ] Add partial data display (show what loaded successfully)
- [ ] Add timeout handling (10s timeout)
- [ ] Test network failure scenarios

---

### Phase 10: Testing

**Duration**: 2 days

#### Unit Tests

Test files to create:
- `use-api-budget-manage.test.ts` - API hook tests with mock axios
- `budget-manage-utils.test.ts` - Calculation utility tests (already testable)

#### Integration Tests

- Test each phase with real API in QC environment
- Test filter application across all phases
- Test approval workflow (Phase 1 → Phase 2)
- Test export functionality with real data

#### E2E Tests (Optional)

- Complete budget request → approval → tracking → reporting flow
- Role-based access (requester, finance, ceo)
- Error handling and retry flows

#### Test Scenarios

| Scenario | Expected Behavior |
|----------|------------------|
| **API Success** | Data loads correctly, UI updates |
| **API 404** | Error message displayed, retry button works |
| **API 500** | Error message displayed, retry button works |
| **Network Error** | Error message displayed, retry button works |
| **Timeout** | Request cancelled, error displayed |
| **Empty Data** | Empty state UI displayed |
| **Partial Data** | Show loaded data, error for failed parts |
| **Filter Change** | New API call triggered, data updates |
| **Rapid Filter Change** | Debounce prevents multiple calls |

#### Tasks

- [ ] Write unit tests for API hook
- [ ] Write integration tests for each phase
- [ ] Test all error scenarios
- [ ] Test loading states
- [ ] Test filter functionality
- [ ] Test export with real data
- [ ] Performance test with large datasets
- [ ] Cross-browser testing

---

### Phase 11: Migration Strategy

**Duration**: Ongoing during development

#### Feature Flag Approach (Recommended)

Add environment variable to toggle between mock and real API:

```typescript
// .env.qc
NEXT_PUBLIC_USE_MOCK_BUDGET_DATA=false

// .env.development (for local dev without backend)
NEXT_PUBLIC_USE_MOCK_BUDGET_DATA=true
```

Update API hook:

```typescript
export const useApiBudgetManage = () => {
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK_BUDGET_DATA === "true"

  const getTrackingData = useCallback(async (filters?: FilterState) => {
    if (useMock) {
      // Return mock data (existing logic)
      await new Promise((resolve) => setTimeout(resolve, 500))
      return MOCK_TRACKING_DATA
    }

    // Real API call
    setLoading(true)
    try {
      const response = await axiosInstance.get("/budget-manage/tracking", {
        params: { /* ... */ },
      })
      return response.data.items
    } catch (err) {
      setError(err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [useMock])

  // ... same for all other methods
}
```

#### Benefits

- Local development without backend dependency
- Easy testing of mock vs real data
- Gradual rollout to users
- Easy rollback if issues occur

#### Tasks

- [ ] Add feature flag environment variable
- [ ] Implement conditional logic in API hook
- [ ] Keep mock data in constants as fallback
- [ ] Document flag usage for developers
- [ ] Test both mock and real modes

---

### Phase 12: Documentation & Handoff

**Duration**: 1 day

#### Documentation Updates

Update the following files:

1. **BUDGET_MANAGE.md**
   - Update "API Integration" section
   - Remove "TODO" comments
   - Add API endpoint references
   - Update examples with real data patterns

2. **README.md** (or project docs)
   - Add budget API environment variables
   - Document feature flag usage
   - Add API setup instructions

3. **API Documentation** (Backend)
   - Ensure Swagger/Postman docs are complete
   - Add example requests/responses
   - Document error codes and messages

#### Code Comments

Remove or update TODO comments in:
- Phase component files
- API hook file
- Constants file (if keeping mock data as fallback)

#### Tasks

- [ ] Update BUDGET_MANAGE.md
- [ ] Update project README
- [ ] Review and update code comments
- [ ] Create migration guide for team
- [ ] Document rollback procedure
- [ ] Knowledge transfer session with team

---

## Data Migration Checklist

Track progress of replacing each mock dataset:

### Phase 1
- [ ] Previous month performance data → API endpoint
- [ ] Budget request submission → API endpoint

### Phase 2
- [ ] Current performance data → API endpoint
- [ ] Revision submission → API endpoint
- [ ] Pending revisions → API endpoint
- [ ] Approve/reject actions → API endpoints

### Phase 3
- [ ] Tracking data (MOCK_TRACKING_DATA) → API endpoint
- [ ] Filter options → API endpoint

### Phase 4
- [ ] Dashboard KPIs (MOCK_DASHBOARD_KPIS) → API endpoint
- [ ] Monthly trend data (MOCK_MONTHLY_TREND_DATA) → API endpoint
- [ ] Universal app names data (MOCK_UNIVERSAL_APP_NAMES_DATA) → API endpoint
- [ ] Individual app names data (MOCK_APP_NAMES_DATA) → API endpoint

### Shared
- [ ] Filter options (months, apps, channels, platforms) → API endpoint

---

## Risk Assessment & Mitigation

### Risks

| Risk | Impact | Probability | Mitigation |
|------|--------|------------|-----------|
| **Backend API delays** | High | Medium | Use feature flag to continue with mock data |
| **API performance issues** | Medium | Low | Implement caching, pagination, lazy loading |
| **Breaking API changes** | High | Medium | Version API endpoints, maintain backwards compatibility |
| **Data format mismatches** | Medium | Medium | Strict TypeScript types, schema validation |
| **Authentication issues** | High | Low | Thorough testing of auth flows in all phases |
| **Network failures** | Medium | High | Robust error handling, retry logic, offline fallback |

### Mitigation Strategies

1. **Feature Flag**: Allow quick rollback to mock data
2. **Gradual Rollout**: Test with small user group first
3. **Monitoring**: Add logging for API calls and errors
4. **Fallback Data**: Keep mock data as emergency fallback
5. **Performance Monitoring**: Track API response times
6. **Error Tracking**: Integrate Sentry or similar for production errors

---

## Timeline Summary

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| 1. Preparation & Setup | 1-2 days | Backend team |
| 2. Update API Hook | 1 day | Phase 1 complete |
| 3. Update Phase 1 | 0.5 days | Phase 2 complete |
| 4. Update Phase 2 | 0.5 days | Phase 2 complete |
| 5. Update Phase 3 | 0.5 days | Phase 2 complete |
| 6. Update Phase 4 | 1 day | Phase 2 complete |
| 7. Update FilterBar | 0.5 days | Phase 2 complete |
| 8. Environment Config | 0.5 days | Phase 1 complete |
| 9. Error Handling | 1 day | Phases 3-7 complete |
| 10. Testing | 2 days | Phases 3-9 complete |
| 11. Migration Strategy | Ongoing | All phases |
| 12. Documentation | 1 day | All phases complete |

**Total Estimated Duration**: 8-10 days (excluding backend development)

---

## Success Criteria

### Functional Requirements

- [ ] All 5 mock datasets replaced with real API calls
- [ ] All phases load data from backend successfully
- [ ] Filter functionality works across all phases
- [ ] Approval workflow functions end-to-end
- [ ] Export functionality works with real data
- [ ] Error states display properly
- [ ] Loading states display properly
- [ ] Retry functionality works

### Non-Functional Requirements

- [ ] API response time < 2 seconds for all endpoints
- [ ] No console errors in production
- [ ] Proper TypeScript typing (no `any` types)
- [ ] Error rate < 1% in production
- [ ] Mobile responsive (all phases)
- [ ] Accessibility standards met (WCAG 2.1 AA)

### Documentation Requirements

- [ ] API endpoints documented
- [ ] Environment setup documented
- [ ] Migration guide created
- [ ] Code comments updated
- [ ] BUDGET_MANAGE.md updated

---

## Post-Launch Monitoring

### Metrics to Track

1. **API Performance**
   - Response times per endpoint
   - Error rates
   - Timeout occurrences

2. **User Experience**
   - Page load times
   - Time to interactive
   - User error encounters

3. **Business Metrics**
   - Budget request submission rate
   - Approval workflow completion rate
   - Export usage

### Monitoring Tools

- **Backend**: API logs, performance monitoring
- **Frontend**: Error tracking (Sentry), analytics (Google Analytics)
- **Alerts**: Set up alerts for error spikes, slow responses

---

## Rollback Plan

If critical issues occur post-launch:

1. **Immediate**: Set `NEXT_PUBLIC_USE_MOCK_BUDGET_DATA=true` in environment
2. **Deploy**: Push config change to production (< 5 minutes)
3. **Verify**: Confirm mock data loads correctly
4. **Investigate**: Debug API issues offline
5. **Fix**: Resolve issues in QC environment
6. **Re-deploy**: Re-enable API after thorough testing

---

## Appendix

### Related Files Reference

| File | Purpose |
|------|---------|
| [BUDGET_MANAGE.md](BUDGET_MANAGE.md) | Feature documentation |
| [src/features/budget-manage/hooks/use-api-budget-manage.ts](src/features/budget-manage/hooks/use-api-budget-manage.ts) | API integration hook |
| [src/features/budget-manage/budget-manage-constants.ts](src/features/budget-manage/budget-manage-constants.ts) | Mock data & constants |
| [src/lib/axios-instance.js](src/lib/axios-instance.js) | Axios configuration |

### External Resources

- [Axios Documentation](https://axios-http.com/)
- [React Query](https://tanstack.com/query/latest) - Consider for advanced data fetching
- [SWR](https://swr.vercel.app/) - Alternative data fetching library

---

**Last Updated**: 2026-01-22
**Version**: 1.0.0
**Author**: UA-Booster Development Team
**Status**: Ready for Implementation
