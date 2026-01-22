# Budget-Manage Feature Documentation

## Overview

**Budget-Manage** is a comprehensive marketing budget management system integrated into the UA-Booster application. It provides a 4-phase workflow for managing monthly marketing budgets across multiple games, platforms, and channels with role-based approval workflows.

### Key Capabilities

- Multi-phase budget lifecycle management
- Role-based access control (Requester, Finance, CEO)
- Budget request submission and approval workflows
- Real-time tracking and run-rate monitoring
- Performance reporting with trend analysis
- Excel/PDF export functionality
- Dynamic filtering by month, app, channel, and platform

---

## Architecture

### File Structure

```
src/features/budget-manage/
├── BudgetManageSection.tsx              # Main entry point & phase orchestration
├── budget-manage-constants.ts           # Mock data & type definitions
├── budget-manage-types.ts               # TypeScript interfaces
├── budget-manage-utils.ts               # Calculation utilities
├── components/
│   ├── filters/
│   │   └── FilterBar.tsx                # Filter controls
│   ├── layout/
│   │   ├── DashboardHeader.tsx          # Header with role switcher
│   │   └── PhaseNavigation.tsx          # Phase tab navigation
│   ├── phases/
│   │   ├── Phase1InitialApproval.tsx    # Budget request submission
│   │   ├── Phase2OfficialApproval.tsx   # Budget revision & approval
│   │   ├── Phase3Tracking.tsx           # Run-rate monitoring
│   │   └── Phase4Reporting.tsx          # Performance reporting
│   └── shared/
│       ├── ApprovalActions.tsx          # Approve/Reject buttons
│       ├── ChartSkeleton.tsx            # Loading skeleton
│       ├── KPICard.tsx                  # KPI display card
│       ├── PendingApprovalsList.tsx     # Pending approvals list
│       ├── PhaseSkeleton.tsx            # Phase loading state
│       ├── RoleSwitcher.tsx             # Demo role switcher
│       └── StatusBadge.tsx              # Status badge component
├── contexts/
│   └── BudgetManageContext.tsx          # Feature-wide state management
├── hooks/
│   ├── use-api-budget-manage.ts         # API integration hook
│   └── use-mobile.tsx                   # Mobile detection
└── utils/
    └── exportUtils.ts                   # Excel/PDF export
```

### Technology Stack

- **React 19**: UI framework
- **TypeScript**: Type safety
- **Next.js 15**: App Router with dynamic imports
- **TailwindCSS**: Styling
- **shadcn/ui**: UI component library
- **Recharts**: Data visualization
- **xlsx**: Excel export functionality

---

## State Management

### BudgetManageContext

**Location**: [src/features/budget-manage/contexts/BudgetManageContext.tsx](src/features/budget-manage/contexts/BudgetManageContext.tsx)

The context provides feature-wide state management for:

#### State

```typescript
{
  role: "requester" | "finance" | "ceo"
  filters: {
    month: string
    appName: string
    channel: string
    platform: string
  }
}
```

#### Methods

- `setRole(role)` - Switch user role (demo functionality)
- `getRoleLabel(role)` - Get human-readable role name
- `setFilters(filters)` - Update filter state
- `resetFilters()` - Reset all filters to default

#### Usage

```typescript
import { useBudgetManage } from "@/features/budget-manage/contexts/BudgetManageContext"

const { role, filters, setRole, setFilters } = useBudgetManage()
```

### Data Flow

```
BudgetManageProvider (Context wrapper)
    ↓
BudgetManageSection (Main component, tracks activePhase)
    ↓
PhaseNavigation (Tab switching)
    ↓
Phase Components 1-4
    ├── useBudgetManage() → Get role/filters
    ├── useApiBudgetManage() → Fetch data
    └── Render role-specific UI
```

---

## The 4-Phase Workflow

### Phase 1: Initial Approval

**File**: [src/features/budget-manage/components/phases/Phase1InitialApproval.tsx](src/features/budget-manage/components/phases/Phase1InitialApproval.tsx)

**Purpose**: Submit monthly budget requests for the upcoming month

#### Requester View

Displays a form to submit budget requests:

**Previous Month Performance** (read-only KPI cards):
- Gross Revenue
- Marketing Cost
- Installs
- CPI
- Marketing/Revenue Ratio

**Budget Request Form**:
- Marketing Cost (input)
- Expected Installs (input)
- Rationales/Justification (textarea)
- Auto-calculated CPI = Marketing Cost / Installs
- Submit button → sends for approval (Finance → CEO)

#### Finance/CEO View

Review and approve incoming budget requests:
- Pending Approvals List component
- Approve/Reject actions
- Workflow indicator: Requester → Finance → CEO

**Data Source**: Hardcoded `previousMonthData` object
> **TODO**: Replace with API call to `/api/budget-manage/previous-month`

---

### Phase 2: Official Approval

**File**: [src/features/budget-manage/components/phases/Phase2OfficialApproval.tsx](src/features/budget-manage/components/phases/Phase2OfficialApproval.tsx)

**Purpose**: Review and revise budgets based on actual performance vs. initial approval

#### Requester View

**Current Month Performance Table**:
Compares Initial Approval vs Actual Performance with variance indicators

| Metric | Initial Approval | Actual Performance | Variance % | Alert |
|--------|-----------------|-------------------|------------|-------|
| Gross Revenue | $500K | $450K | -10% | Under |
| Marketing Cost | $100K | $105K | +5% | Over |
| Installs | 10K | 9.5K | -5% | Under |
| CPI | $10.00 | $11.05 | +10.5% | Over |
| Run Rate Gross Revenue % | 100% | 90% | -10% | - |

**Revision Form**:
- Revised Marketing Cost (input)
- Revised Installs (input)
- Justification (textarea)
- Auto-calculated revised CPI
- Workflow indicator: You → Finance → CEO
- Submit Revision button

#### Finance View

- Current Month Performance Overview table
- Pending Budget Revisions list (status = `pending_finance`)
- Approve/Reject actions

#### CEO View

- Same as Finance, but shows all revisions (including `pending_ceo`)
- Final approval authority

**Status Flow**: `pending_finance` → `pending_ceo` → `approved`

**Data Source**: Hardcoded `currentPerformance` array in component
> **TODO**: Replace with API call to `/api/budget-manage/current-performance`

**Key Calculations**:
- Run Rate: `(actual / target) * 100`
- Variance: `((actual - initial) / initial) * 100`

---

### Phase 3: Tracking

**File**: [src/features/budget-manage/components/phases/Phase3Tracking.tsx](src/features/budget-manage/components/phases/Phase3Tracking.tsx)

**Purpose**: Monitor budget utilization and run-rate with real-time alerts

#### Features

**Approval Version Selector**:
- **v1**: Compare Initial Approval vs Official Approval
- **v2**: Compare Official Approval vs Official Approval 2 (revised)

**Summary Stats Card**:
- Official Approved MKT (total)
- Actual Marketing (total)
- Budget Utilization %
- Games Over Budget (count)

**Tracking Table**:

| App | Initial | Official | Actual | Run Rate % | Rationale | Status | Alert |
|-----|---------|----------|--------|------------|-----------|--------|-------|
| Game 1 | $100K | $110K | $105K | 95.5% | Adjusted for... | Approved | Under |
| Game 2 | $50K | $55K | $60K | 109.1% | Higher CPI... | Approved | Over |

**Columns** (dynamic based on selected version):
- First Approval (Initial for v1, Official for v2)
- Second Approval (Official for v1, Official2 for v2)
- Actual Performance
- Run Rate % (actual vs selected version)
- Rationale for adjustment
- Status badge
- Alert indicator (over/under)

**Export**: Excel and PDF export buttons

**Data Source**: `MOCK_TRACKING_DATA` from constants (5 game entries)
> **TODO**: Replace with API call via `useApiBudgetManage().getTrackingData(filters)`

**Calculations**:
- Run Rate: `(actual / target) * 100`
- Budget Utilization: `(totalActual / totalOfficial) * 100`
- Games Over Budget: Count items where `actual > official`

---

### Phase 4: Reporting

**File**: [src/features/budget-manage/components/phases/Phase4Reporting.tsx](src/features/budget-manage/components/phases/Phase4Reporting.tsx)

**Purpose**: Consolidated performance reports and trend analysis

#### KPI Cards (6 cards)

**Current Month**:
1. Actual Gross Revenue vs Forecasted (with variance %)
2. Actual Marketing Cost vs Forecasted (with variance %)
3. Actual Gross Profit vs Forecasted (with variance %)

**Year-to-Date (YTD)**:
4. YTD Gross Revenue vs Budget (with variance %)
5. YTD Marketing Cost vs Budget (with variance %)
6. YTD Gross Profit vs Budget (with variance %)

#### Trend Charts (12-month view)

1. **Revenue Trend** (Area Chart)
   - Gross Revenue over time

2. **Marketing Cost Trend** (Area Chart)
   - Marketing spend over time

3. **Gross Profit Trend** (Area Chart)
   - Profit margin over time

4. **MKT/Gross Revenue Ratio Trend** (Line Chart)
   - Marketing efficiency ratio over time

#### Performance Summary Table

**View Toggle**: Universal AppNames vs Individual AppNames

**Universal View** (aggregated by category):
- Casual Apps (Puzzle Quest, Farm Heroes)
- Mid-Core Apps (Dragon Strike, Space Wars)
- Racing Apps (Racing Rivals)

**Individual View** (per game):
- Puzzle Quest
- Dragon Strike
- Farm Heroes
- Space Wars
- Racing Rivals

**Columns**:
- Name (app or category)
- Current Month: Gross Revenue, MKT Cost, Gross Profit
- Previous Month: Gross Revenue, MKT Cost, Gross Profit
- YTD: Gross Revenue, MKT Cost, Gross Profit
- Forecasted Gross Revenue
- MKT/Gross Revenue Ratio
- MOM % (Month-over-Month change)
- YOY % (Year-over-Year change)

**Export**: Excel and PDF export buttons

**Data Sources**:
- `MOCK_DASHBOARD_KPIS`
- `MOCK_MONTHLY_TREND_DATA` (12 months)
- `MOCK_UNIVERSAL_APP_NAMES_DATA` (3 categories)
- `MOCK_APP_NAMES_DATA` (5 games)

> **TODO**: Replace with API calls:
> - `useApiBudgetManage().getDashboardKPIs()`
> - `useApiBudgetManage().getMonthlyTrendData()`
> - `useApiBudgetManage().getUniversalAppNamesData()`
> - `useApiBudgetManage().getAppNamesData()`

**Calculations**:
- Gross Profit: `revenue - marketingCost`
- MKT/Revenue Ratio: `(mkt / revenue) * 100`
- MOM %: `((current - previous) / previous) * 100`
- YOY %: `((current - yearAgo) / yearAgo) * 100`

---

## Type Definitions

**Location**: [src/features/budget-manage/budget-manage-types.ts](src/features/budget-manage/budget-manage-types.ts)

### Core Types

```typescript
// User roles
type UserRole = "requester" | "finance" | "ceo"

// Phase tracking
type PhaseNumber = 1 | 2 | 3 | 4

// Status types
type RevisionStatus = "none" | "pending_finance" | "pending_ceo" | "approved" | "pending"
type AlertType = "over" | "under" | null

// Filter state
interface FilterState {
  month: string
  appName: string
  channel: string
  platform: string
}
```

### Phase-Specific Types

#### Phase 1

```typescript
interface Phase1FormData {
  appName: string
  channel: string
  platform: string
  expectedGrossRevenue: number
  marketingCost: number
  installs: number
  justification: string
}
```

#### Phase 3

```typescript
interface TrackingData {
  appName: string
  channel: string
  platform: string

  // Initial approval metrics
  initialGrossRevenue: number
  initialMarketingCost: number
  initialInstalls: number
  initialCPI: number

  // Official approval metrics
  officialGrossRevenue: number
  officialMarketingCost: number
  officialInstalls: number
  officialCPI: number

  // Official2 approval metrics (revisions)
  official2GrossRevenue: number
  official2MarketingCost: number
  official2Installs: number
  official2CPI: number

  // Actual performance
  actualGrossRevenue: number
  actualMarketingCost: number
  actualInstalls: number
  actualCPI: number

  // Metadata
  rationaleForAdjustment: string
  reviseStatus: RevisionStatus
  alert: AlertType
}
```

#### Phase 4

```typescript
interface DashboardKPIs {
  forecastedRevenue: number
  actualRevenue: number
  forecastedMkt: number
  actualMkt: number
  forecastedGrossProfit: number
  actualGrossProfit: number
  ytdRevenueBudget: number
  ytdActualRevenue: number
  ytdMktBudget: number
  ytdActualMkt: number
  ytdGrossProfitBudget: number
  ytdActualGrossProfit: number
}

interface PerformanceDataBase {
  name: string
  currentMonthRevenue: number
  prevMonthRevenue: number
  ytdRevenue: number
  currentMonthMkt: number
  prevMonthMkt: number
  ytdMkt: number
  forecastedRevenue: number
}

interface UniversalAppNameData extends PerformanceDataBase {
  appNames: string[]
}
```

---

## Utility Functions

**Location**: [src/features/budget-manage/budget-manage-utils.ts](src/features/budget-manage/budget-manage-utils.ts)

### Calculation Utilities

```typescript
// Run rate calculation
getRunRate(actual: number, target: number): number
// Returns: (actual / target) * 100

// Variance calculation
calculateVariance(actual: number, initial: number): number
// Returns: ((actual - initial) / initial) * 100

// Gross profit
calculateGrossProfit(revenue: number, mkt: number): number
// Returns: revenue - mkt
```

### Aggregation Utilities

```typescript
// Phase 3: Sum all tracking data
calculateTrackingTotals(data: TrackingData[]): TrackingTotals

// Phase 3: Calculate derived metrics from totals
calculateTrackingTotalCalc(totals: TrackingTotals): TrackingTotalCalc

// Phase 3: Get comparison values based on version
getVersionComparisonValues(item: TrackingData, version: "v1" | "v2"): VersionComparisonValues

// Phase 4: Calculate performance metrics
getCalculatedPerformanceData(item: PerformanceDataBase): CalculatedPerformanceData

// Phase 4: Sum performance data
calculatePerformanceTotals(data: PerformanceDataBase[]): PerformanceTotals
```

### Formatting Utilities

```typescript
// Format as $123K
formatCurrencyK(value: number): string

// Format as $1.23M
formatCurrencyM(value: number): string

// Format as +12.34% or -12.34%
formatPercentageWithSign(value: number): string

// Format as 12.34%
formatPercentage(value: number): string
```

---

## Role-Based Access Control

### Role Definitions

| Role | Description | Access |
|------|-------------|--------|
| **Requester** | Marketing manager submitting budget requests | Submit requests, view own submissions, submit revisions |
| **Finance** | Finance team reviewing budgets | Review & approve requests, first-level approval |
| **CEO** | Executive final approval | Final approval authority, see all pending items |

### Role-Specific UI

#### Phase 1
- **Requester**: Budget request form
- **Finance/CEO**: Approval review interface

#### Phase 2
- **Requester**: Revision form with current performance comparison
- **Finance**: Review revisions pending finance approval
- **CEO**: Review all pending revisions (final authority)

#### Phase 3 & 4
- **All Roles**: Same view (tracking and reporting are read-only)

### Role Switcher (Demo Feature)

**Component**: [src/features/budget-manage/components/shared/RoleSwitcher.tsx](src/features/budget-manage/components/shared/RoleSwitcher.tsx)

Located in the header, allows switching between roles for demonstration purposes.

> **Note**: In production, roles should be determined by authentication/authorization from the backend.

---

## API Integration

**Location**: [src/features/budget-manage/hooks/use-api-budget-manage.ts](src/features/budget-manage/hooks/use-api-budget-manage.ts)

### Current State: Mock Data

All API functions currently return mock data with simulated delays (300-500ms).

### API Hook Interface

```typescript
const {
  // Phase 1: Budget submission
  submitBudgetRequest,

  // Phase 2: Revisions
  submitRevision,
  approveRevision,
  rejectRevision,

  // Phase 3: Tracking
  getTrackingData,

  // Phase 4: Reporting
  getMonthlyTrendData,
  getDashboardKPIs,
  getUniversalAppNamesData,
  getAppNamesData,
} = useApiBudgetManage()
```

### Mock Data Sets

**Location**: [src/features/budget-manage/budget-manage-constants.ts](src/features/budget-manage/budget-manage-constants.ts)

1. **MOCK_TRACKING_DATA** (5 games)
   - Puzzle Quest, Dragon Strike, Farm Heroes, Space Wars, Racing Rivals
   - Complete metrics across all approval stages

2. **MOCK_MONTHLY_TREND_DATA** (12 months)
   - Jan-Dec with revenue, mktCost, grossProfit, mktRatio

3. **MOCK_DASHBOARD_KPIS**
   - Current month and YTD KPIs

4. **MOCK_UNIVERSAL_APP_NAMES_DATA** (3 categories)
   - Casual Apps, Mid-Core Apps, Racing Apps

5. **MOCK_APP_NAMES_DATA** (5 individual apps)
   - Individual performance data

> **See**: [BUDGET_API_INTEGRATION_PLAN.md](BUDGET_API_INTEGRATION_PLAN.md) for detailed migration plan

---

## Export Functionality

**Location**: [src/features/budget-manage/utils/exportUtils.ts](src/features/budget-manage/utils/exportUtils.ts)

### Excel Export

```typescript
exportToExcel(
  data: Array<Record<string, unknown>>,
  filename: string,
  sheetName: string
): void
```

Uses `xlsx` library to:
1. Convert data array to worksheet
2. Auto-size columns
3. Download as Excel file

**Used in**:
- Phase 3: Export tracking data
- Phase 4: Export performance summary

### PDF Export

Infrastructure exists but is currently commented out. Ready for future implementation.

---

## Filter System

**Component**: [src/features/budget-manage/components/filters/FilterBar.tsx](src/features/budget-manage/components/filters/FilterBar.tsx)

### Filter Options

Currently hardcoded in component:

```typescript
// Months: Jan 2024 - Dec 2024
const months = ["2024-01", "2024-02", ..., "2024-12"]

// App names
const appNames = ["All", "Puzzle Quest", "Dragon Strike", ...]

// Channels
const channels = ["All", "Facebook", "Google", "TikTok", ...]

// Platforms
const platforms = ["All", "iOS", "Android", "Web"]
```

### Filter State

Managed by BudgetManageContext and applied in:
- Phase 3: Filter tracking data
- Phase 4: Filter performance data (future implementation)

> **TODO**: Replace hardcoded options with dynamic data from backend

---

## Performance Optimizations

### Code Splitting

Phase components use dynamic imports with Suspense:

```typescript
const Phase1 = dynamic(() => import("./components/phases/Phase1InitialApproval"))
const Phase2 = dynamic(() => import("./components/phases/Phase2OfficialApproval"))
const Phase3 = dynamic(() => import("./components/phases/Phase3Tracking"))
const Phase4 = dynamic(() => import("./components/phases/Phase4Reporting"))
```

### Memoization

Extensive use of `useMemo` and `useCallback`:
- Calculation results cached
- Event handlers memoized
- Filtered/sorted data memoized

### Suspense Boundaries

Loading states handled with:
- `<PhaseSkeleton />` for phase content
- `<ChartSkeleton />` for charts
- Fallback UI during dynamic imports

---

## Component Library

### Shared Components

| Component | Purpose | Props |
|-----------|---------|-------|
| **KPICard** | Display metric cards | `title`, `value`, `previousValue`, `icon`, `variant` |
| **StatusBadge** | Show approval status | `status`, `variant` |
| **ApprovalActions** | Approve/Reject dropdown | `onApprove`, `onReject` |
| **PendingApprovalsList** | List pending items | `items`, `onApprove`, `onReject` |
| **PhaseSkeleton** | Loading placeholder | None |
| **ChartSkeleton** | Chart loading state | None |
| **RoleSwitcher** | Demo role selector | None (uses context) |

### Layout Components

| Component | Purpose |
|-----------|---------|
| **DashboardHeader** | Feature header with logo, role switcher, notifications |
| **PhaseNavigation** | 4-phase tab navigation with icons |
| **FilterBar** | Filter controls (month, app, channel, platform) |

### shadcn/ui Components Used

- Button, Card, CardContent, CardDescription, CardHeader, CardTitle
- Table, TableBody, TableCell, TableHead, TableHeader, TableRow
- Input, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue
- Badge, Alert, AlertDescription
- DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
- Switch, Label
- Tabs, TabsList, TabsTrigger

### Icons (Lucide React)

- DollarSign, Users, TrendingUp, TrendingDown, AlertCircle
- FileText, Download, Calendar, Filter
- CheckCircle, XCircle, Clock, Send
- Building, User, Crown (role icons)

---

## Testing Strategy

### Unit Testing (Future)

Recommended test coverage:
- Utility functions in `budget-manage-utils.ts`
- Calculation logic (run rate, variance, gross profit)
- Formatting functions

### Integration Testing (Future)

- API hook responses
- Filter application
- Phase navigation
- Role switching behavior

### E2E Testing (Future)

- Complete budget submission workflow
- Approval workflow (Finance → CEO)
- Export functionality
- Multi-phase navigation

---

## Known Limitations & Future Enhancements

### Current Limitations

1. **Mock Data**: All data is hardcoded
2. **No Persistence**: No database integration
3. **Demo Roles**: Role switching is client-side only
4. **Static Filters**: Filter options are hardcoded
5. **No Pagination**: All data loaded at once
6. **No Real-time Updates**: No WebSocket/polling for live data

### Planned Enhancements

1. **Backend API Integration** (see BUDGET_API_INTEGRATION_PLAN.md)
2. **Real Authentication & Authorization**
3. **Database Persistence**
4. **Real-time Notifications**
5. **Advanced Filtering & Search**
6. **Pagination for Large Datasets**
7. **PDF Export Enhancement**
8. **Audit Trail & History**
9. **Bulk Operations**
10. **Advanced Analytics & Insights**

---

## Development Guidelines

### Adding a New Phase

1. Create component in `src/features/budget-manage/components/phases/Phase[N]*.tsx`
2. Add to dynamic imports in `BudgetManageSection.tsx`
3. Update `PHASE_LABELS` in `budget-manage-constants.ts`
4. Add icon to `PhaseNavigation.tsx`
5. Define types in `budget-manage-types.ts`
6. Add API methods to `use-api-budget-manage.ts`

### Adding New Metrics

1. Add to type definitions in `budget-manage-types.ts`
2. Create calculation function in `budget-manage-utils.ts`
3. Update mock data in `budget-manage-constants.ts`
4. Update UI components to display new metric
5. Update API endpoints to return new data

### Styling Guidelines

- Use Tailwind utility classes
- Follow existing component patterns
- Maintain responsive design (desktop/mobile)
- Use theme colors from design system
- Keep accessibility in mind (ARIA labels, keyboard navigation)

---

## Troubleshooting

### Common Issues

**Issue**: Filters not applying
- Check `BudgetManageContext` state
- Verify filter logic in phase components
- Ensure filter values match data format

**Issue**: Export not working
- Check browser console for errors
- Verify data format matches export utility expectations
- Ensure `xlsx` dependency is installed

**Issue**: Role switching not updating UI
- Context may not be wrapping component
- Check conditional rendering based on `role`
- Verify `useBudgetManage()` hook is called

**Issue**: Calculations incorrect
- Check utility functions in `budget-manage-utils.ts`
- Verify data types (number vs string)
- Check for division by zero

---

## Related Documentation

- [BUDGET_API_INTEGRATION_PLAN.md](BUDGET_API_INTEGRATION_PLAN.md) - API integration plan
- [TECH_STACK.md](TECH_STACK.md) - Overall project tech stack
- [LIFECYCLE_GUIDE.md](LIFECYCLE_GUIDE.md) - Development workflow

---

## Support & Contribution

For questions or contributions related to the budget-manage feature:

1. Review this documentation
2. Check the API integration plan
3. Follow existing patterns and conventions
4. Test thoroughly before submitting changes

---

**Last Updated**: 2026-01-22
**Version**: 1.0.0
**Maintainer**: UA-Booster Development Team
