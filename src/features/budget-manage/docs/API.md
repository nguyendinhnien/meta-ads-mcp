# Budget Manage API Documentation

## Table of Contents
- [Overview](#overview)
- [Response Format](#response-format)
- [API Methods](#api-methods)
  - [Phase 1 - Initial Approval](#phase-1---initial-approval)
  - [Phase 2 - Official Approval](#phase-2---official-approval)
  - [Phase 3 - Tracking](#phase-3---tracking)
  - [Phase 4 - Reporting](#phase-4---reporting)
  - [Common - Filter Options](#common---filter-options)
- [Type Definitions](#type-definitions)
- [Mock Data Reference](#mock-data-reference)
- [Usage Examples](#usage-examples)
- [Implementation Notes](#implementation-notes)

---

## Overview

The budget-manage feature provides a comprehensive budget management system with 4 phases: Initial Approval, Official Approval, Tracking, and Reporting. All API interactions are centralized through the `useApiBudgetManage()` custom hook.

### Architecture
- **Custom Hook Pattern**: All API calls go through `useApiBudgetManage()` hook
- **Response Wrapper**: Unified response format using `ApiBudgetManageResponse<T>`
- **Current Status**: ⚠️ **Mock implementation** - Returns simulated data with delays (300-500ms)
- **Backend Ready**: Hook is designed for easy backend integration - replace mock implementations with real API calls

### Key Features
- Role-based access control (Requester, Finance, CEO)
- Multi-phase budget workflow
- Client-side and server-side filtering
- Real-time loading states
- Comprehensive error handling

---

## Response Format

All API methods return a unified response wrapper:

```typescript
interface ApiBudgetManageResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
```

### Success Response Example
```typescript
{
  data: {
    revenue: 125000,
    mktSpending: 42000,
    // ... other fields
  }
}
```

### Error Response Example
```typescript
{
  error: "Failed to fetch data",
  message: "Network error occurred"
}
```

---

## API Methods

### Phase 1 - Initial Approval

Phase 1 allows requesters to submit new budget requests and view previous month performance.

#### 1.1 Get Previous Month Data

**Purpose**: Retrieve previous month's performance data for context when creating new budget requests.

**Method Signature**:
```typescript
getPreviousMonthData(filters?: FilterState): Promise<ApiBudgetManageResponse<PreviousMonthData>>
```

**Request Parameters**:
- `filters` (optional): `FilterState` - Filter criteria
  - `month`: string
  - `appName`: string
  - `channel`: string
  - `platform`: string

**Response Type**: `PreviousMonthData`
```typescript
{
  revenue: number;
  mktSpending: number;
  installs: number;
  cpi: number;
  mktGrossRev: number;
}
```

**Example Usage**:
```typescript
const { getPreviousMonthData } = useApiBudgetManage();
const result = await getPreviousMonthData();
if (result.data) {
  console.log("Revenue:", result.data.revenue);
}
```

**Mock Response Example**:
```json
{
  "data": {
    "revenue": 125000,
    "mktSpending": 42000,
    "installs": 35000,
    "cpi": 1.20,
    "mktGrossRev": 33.6
  }
}
```

**Notes**:
- Currently filters parameter is accepted but not used in mock implementation
- Simulated delay: 300ms

---

#### 1.2 Get Pending Approvals

**Purpose**: Retrieve list of budget requests pending approval for Finance or CEO roles.

**Method Signature**:
```typescript
getPendingApprovals(role: UserRole): Promise<ApiBudgetManageResponse<PendingApprovalItem[]>>
```

**Request Parameters**:
- `role`: `UserRole` - User role ("requester" | "finance" | "ceo")

**Response Type**: `PendingApprovalItem[]`
```typescript
[
  {
    id: string;
    appName: string;
    channel: string;
    platform: string;
    marketingCost: number;
    forecastedRevenue: number;
    installs: number;
    submittedBy: string;
    submittedAt: string;
    status: "pending_finance" | "pending_ceo";
  }
]
```

**Example Usage**:
```typescript
const { getPendingApprovals } = useApiBudgetManage();
const result = await getPendingApprovals("finance");
if (result.data) {
  console.log("Pending items:", result.data.length);
}
```

**Mock Response Example**:
```json
{
  "data": []
}
```

**Notes**:
- Mock data currently returns empty array
- Backend should filter by role and return relevant pending approvals
- Simulated delay: 300ms

---

#### 1.3 Submit Budget Request

**Purpose**: Submit a new budget request for initial approval.

**Method Signature**:
```typescript
submitBudgetRequest(data: Phase1FormData): Promise<ApiBudgetManageResponse<void>>
```

**Request Parameters**:
- `data`: `Phase1FormData`
  ```typescript
  {
    appName: string;
    channel: string;
    platform: string;
    expectedGrossRevenue: string;
    marketingCost: string;
    installs: string;
    justification: string;
  }
  ```

**Response Type**: `void`

**Example Usage**:
```typescript
const { submitBudgetRequest } = useApiBudgetManage();
const formData: Phase1FormData = {
  appName: "Puzzle Quest",
  channel: "Facebook",
  platform: "iOS",
  expectedGrossRevenue: "60000",
  marketingCost: "20000",
  installs: "16667",
  justification: "Strong market demand expected"
};
const result = await submitBudgetRequest(formData);
if (!result.error) {
  console.log("Request submitted successfully");
}
```

**Mock Response Example**:
```json
{
  "data": undefined
}
```

**Notes**:
- Mock implementation logs data to console
- Backend should validate, create budget request, and trigger approval workflow
- Simulated delay: 500ms

---

### Phase 2 - Official Approval

Phase 2 allows reviewing and revising budgets based on actual performance compared to initial approval.

#### 2.1 Get Current Performance Data

**Purpose**: Retrieve current performance data compared to initial approved budgets.

**Method Signature**:
```typescript
getCurrentPerformanceData(filters?: FilterState): Promise<ApiBudgetManageResponse<CurrentPerformanceData[]>>
```

**Request Parameters**:
- `filters` (optional): `FilterState` - Filter criteria

**Response Type**: `CurrentPerformanceData[]`
```typescript
[
  {
    appName: string;
    channel: string;
    platform: string;
    initialGrossRevenue: number;
    initialMarketingCost: number;
    initialMktGross: number;
    initialInstalls: number;
    initialCPI: number;
    actualGrossRevenue: number;
    actualMarketingCost: number;
    actualMktGross: number;
    actualInstalls: number;
    actualCPI: number;
    status: "approved" | "pending";
    hasRevision: boolean;
    revisedMarketingCost: number;
    revisedForecast: number;
    revisionStatus: RevisionStatus;
    submittedBy: string;
    submittedAt: string;
  }
]
```

**Example Usage**:
```typescript
const { getCurrentPerformanceData } = useApiBudgetManage();
const result = await getCurrentPerformanceData();
if (result.data) {
  result.data.forEach(item => {
    console.log(`${item.appName}: ${item.status}`);
  });
}
```

**Mock Response Example**:
```json
{
  "data": [
    {
      "appName": "Puzzle Quest",
      "channel": "Facebook",
      "platform": "iOS",
      "initialGrossRevenue": 60000,
      "initialMarketingCost": 20000,
      "initialMktGross": 33.3,
      "initialInstalls": 16667,
      "initialCPI": 1.20,
      "actualGrossRevenue": 52000,
      "actualMarketingCost": 15000,
      "actualMktGross": 28.8,
      "actualInstalls": 13000,
      "actualCPI": 1.15,
      "status": "approved",
      "hasRevision": true,
      "revisedMarketingCost": 18000,
      "revisedForecast": 55000,
      "revisionStatus": "pending_finance",
      "submittedBy": "John PM",
      "submittedAt": "2025-01-15 14:30"
    }
  ]
}
```

**Notes**:
- Returns 4 mock items (Puzzle Quest, Dragon Strike, Farm Heroes, Space Wars)
- Simulated delay: 300ms

---

#### 2.2 Submit Revision

**Purpose**: Submit a budget revision request for approval.

**Method Signature**:
```typescript
submitRevision(appName: string, revisionData: Record<string, unknown>): Promise<ApiBudgetManageResponse<void>>
```

**Request Parameters**:
- `appName`: string - Name of the app to revise
- `revisionData`: Record<string, unknown> - Revision details (flexible structure)

**Response Type**: `void`

**Example Usage**:
```typescript
const { submitRevision } = useApiBudgetManage();
const revisionData = {
  revisedMarketingCost: 18000,
  revisedForecast: 55000,
  justification: "Adjusting based on current performance"
};
const result = await submitRevision("Puzzle Quest", revisionData);
if (!result.error) {
  console.log("Revision submitted");
}
```

**Mock Response Example**:
```json
{
  "data": undefined
}
```

**Notes**:
- Mock implementation logs data to console
- Backend should create revision request and trigger approval workflow
- Simulated delay: 500ms

---

#### 2.3 Approve Revision

**Purpose**: Approve a pending budget revision (Finance or CEO action).

**Method Signature**:
```typescript
approveRevision(id: string, role: UserRole): Promise<ApiBudgetManageResponse<void>>
```

**Request Parameters**:
- `id`: string - Revision ID to approve
- `role`: UserRole - Role performing the approval

**Response Type**: `void`

**Example Usage**:
```typescript
const { approveRevision } = useApiBudgetManage();
const result = await approveRevision("rev-123", "finance");
if (!result.error) {
  console.log("Revision approved");
}
```

**Mock Response Example**:
```json
{
  "data": undefined
}
```

**Notes**:
- Mock implementation logs approval to console
- Backend should validate role permissions and update revision status
- Simulated delay: 500ms

---

#### 2.4 Reject Revision

**Purpose**: Reject a pending budget revision with a reason.

**Method Signature**:
```typescript
rejectRevision(id: string, reason: string, role: UserRole): Promise<ApiBudgetManageResponse<void>>
```

**Request Parameters**:
- `id`: string - Revision ID to reject
- `reason`: string - Rejection reason/comment
- `role`: UserRole - Role performing the rejection

**Response Type**: `void`

**Example Usage**:
```typescript
const { rejectRevision } = useApiBudgetManage();
const result = await rejectRevision(
  "rev-123",
  "Budget exceeds allocated limits",
  "ceo"
);
if (!result.error) {
  console.log("Revision rejected");
}
```

**Mock Response Example**:
```json
{
  "data": undefined
}
```

**Notes**:
- Mock implementation logs rejection to console
- Backend should validate permissions, update status, and notify requester
- Simulated delay: 500ms

---

### Phase 3 - Tracking

Phase 3 provides real-time budget tracking with alerts and run-rate monitoring.

#### 3.1 Get Tracking Data

**Purpose**: Retrieve comprehensive tracking data showing initial, official, and actual performance across all approval versions.

**Method Signature**:
```typescript
getTrackingData(filters?: FilterState): Promise<ApiBudgetManageResponse<TrackingData[]>>
```

**Request Parameters**:
- `filters` (optional): `FilterState` - Filter criteria
  - Supported filters: `appName`, `channel`, `platform`
  - Filter value "All" means no filtering

**Response Type**: `TrackingData[]`
```typescript
[
  {
    appName: string;
    channel: string;
    platform: string;
    // Initial Approval
    initialGrossRevenue: number;
    initialMarketingCost: number;
    initialMktGross: number;
    initialInstalls: number;
    initialCPI: number;
    // Official Approval
    officialGrossRevenue: number;
    officialMarketingCost: number;
    officialMktGross: number;
    officialInstalls: number;
    officialCPI: number;
    // Official Approval 2 (Revised)
    official2GrossRevenue: number;
    official2MarketingCost: number;
    official2MktGross: number;
    official2Installs: number;
    official2CPI: number;
    // Actual Performance
    actualGrossRevenue: number;
    actualMarketingCost: number;
    actualMktGross: number;
    actualInstalls: number;
    actualCPI: number;
    rationaleForAdjustment: string;
    reviseStatus: "approved" | "pending";
    alert: "over" | "under" | null;
  }
]
```

**Example Usage**:
```typescript
const { getTrackingData } = useApiBudgetManage();
const filters: FilterState = {
  month: "January 2025",
  appName: "Puzzle Quest",
  channel: "All",
  platform: "All"
};
const result = await getTrackingData(filters);
if (result.data) {
  console.log(`Tracking ${result.data.length} apps`);
}
```

**Mock Response Example**:
```json
{
  "data": [
    {
      "appName": "Puzzle Quest",
      "channel": "Facebook",
      "platform": "iOS",
      "initialGrossRevenue": 60000,
      "initialMarketingCost": 20000,
      "initialMktGross": 33.3,
      "initialInstalls": 16667,
      "initialCPI": 1.20,
      "officialGrossRevenue": 65000,
      "officialMarketingCost": 22000,
      "officialMktGross": 33.8,
      "officialInstalls": 18000,
      "officialCPI": 1.22,
      "official2GrossRevenue": 67000,
      "official2MarketingCost": 21000,
      "official2MktGross": 31.3,
      "official2Installs": 18500,
      "official2CPI": 1.14,
      "actualGrossRevenue": 68000,
      "actualMarketingCost": 21500,
      "actualMktGross": 31.6,
      "actualInstalls": 19000,
      "actualCPI": 1.13,
      "rationaleForAdjustment": "Strong performance, exceeded targets",
      "reviseStatus": "approved",
      "alert": null
    }
  ]
}
```

**Notes**:
- **Client-side filtering**: Mock implementation filters data on the client
- Backend should implement server-side filtering for performance
- Returns 5 mock apps when unfiltered
- `alert` field indicates budget variance: "over" (overspending), "under" (underspending), or null
- Simulated delay: 300ms

---

### Phase 4 - Reporting

Phase 4 provides comprehensive reporting with trends, KPIs, and performance summaries.

#### 4.1 Get Monthly Trend Data

**Purpose**: Retrieve monthly trend data for revenue, marketing cost, and gross profit visualization.

**Method Signature**:
```typescript
getMonthlyTrendData(): Promise<ApiBudgetManageResponse<MonthlyTrendData[]>>
```

**Request Parameters**: None

**Response Type**: `MonthlyTrendData[]`
```typescript
[
  {
    month: string;
    revenue: number;
    mktCost: number;
    grossProfit: number;
    mktRatio: number;
  }
]
```

**Example Usage**:
```typescript
const { getMonthlyTrendData } = useApiBudgetManage();
const result = await getMonthlyTrendData();
if (result.data) {
  // Use data for chart visualization
  const chartData = result.data.map(item => ({
    month: item.month,
    revenue: item.revenue
  }));
}
```

**Mock Response Example**:
```json
{
  "data": [
    {
      "month": "Jan",
      "revenue": 320000,
      "mktCost": 102000,
      "grossProfit": 218000,
      "mktRatio": 31.9
    },
    {
      "month": "Feb",
      "revenue": 335000,
      "mktCost": 105000,
      "grossProfit": 230000,
      "mktRatio": 31.3
    }
  ]
}
```

**Notes**:
- Returns 12 months of data (Jan-Dec)
- `mktRatio` = (mktCost / revenue) * 100
- Used for trend charts in reporting phase
- Simulated delay: 300ms

---

#### 4.2 Get Dashboard KPIs

**Purpose**: Retrieve key performance indicators for the dashboard overview.

**Method Signature**:
```typescript
getDashboardKPIs(): Promise<ApiBudgetManageResponse<DashboardKPIs>>
```

**Request Parameters**: None

**Response Type**: `DashboardKPIs`
```typescript
{
  forecastedRevenue: number;
  actualRevenue: number;
  forecastedMkt: number;
  actualMkt: number;
  ytdRevenueBudget: number;
  ytdActualRevenue: number;
  ytdMktBudget: number;
  ytdActualMkt: number;
}
```

**Example Usage**:
```typescript
const { getDashboardKPIs } = useApiBudgetManage();
const result = await getDashboardKPIs();
if (result.data) {
  console.log("Actual vs Forecast:",
    result.data.actualRevenue / result.data.forecastedRevenue * 100 + "%"
  );
}
```

**Mock Response Example**:
```json
{
  "data": {
    "forecastedRevenue": 400000,
    "actualRevenue": 406000,
    "forecastedMkt": 125000,
    "actualMkt": 129400,
    "ytdRevenueBudget": 2600000,
    "ytdActualRevenue": 2450000,
    "ytdMktBudget": 800000,
    "ytdActualMkt": 773000
  }
}
```

**Notes**:
- Single object containing current month and YTD KPIs
- Used for KPI cards in dashboard header
- Simulated delay: 300ms

---

#### 4.3 Get Universal App Names Data

**Purpose**: Retrieve grouped app performance data (apps grouped by category/universal name).

**Method Signature**:
```typescript
getUniversalAppNamesData(): Promise<ApiBudgetManageResponse<UniversalAppNamesData[]>>
```

**Request Parameters**: None

**Response Type**: `UniversalAppNamesData[]`
```typescript
[
  {
    name: string;
    appNames: string[];
    currentMonthRevenue: number;
    prevMonthRevenue: number;
    ytdRevenue: number;
    lastYearYtdRevenue: number;
    currentMonthMkt: number;
    prevMonthMkt: number;
    ytdMkt: number;
    lastYearYtdMkt: number;
    forecastedRevenue: number;
  }
]
```

**Example Usage**:
```typescript
const { getUniversalAppNamesData } = useApiBudgetManage();
const result = await getUniversalAppNamesData();
if (result.data) {
  result.data.forEach(category => {
    console.log(`${category.name}: ${category.appNames.join(", ")}`);
  });
}
```

**Mock Response Example**:
```json
{
  "data": [
    {
      "name": "Casual Apps",
      "appNames": ["Puzzle Quest", "Farm Heroes"],
      "currentMonthRevenue": 184000,
      "prevMonthRevenue": 164000,
      "ytdRevenue": 1120000,
      "lastYearYtdRevenue": 945000,
      "currentMonthMkt": 59000,
      "prevMonthMkt": 52000,
      "ytdMkt": 355000,
      "lastYearYtdMkt": 298000,
      "forecastedRevenue": 175000
    }
  ]
}
```

**Notes**:
- Returns 3 categories: "Casual Apps", "Mid-Core Apps", "Racing Apps"
- Used when "Universal App Names" view is selected in Phase 4
- Simulated delay: 300ms

---

#### 4.4 Get App Names Data

**Purpose**: Retrieve individual app performance data with channel and platform breakdown.

**Method Signature**:
```typescript
getAppNamesData(): Promise<ApiBudgetManageResponse<AppNamesData[]>>
```

**Request Parameters**: None

**Response Type**: `AppNamesData[]`
```typescript
[
  {
    name: string;
    channel: string;
    platform: string;
    currentMonthRevenue: number;
    prevMonthRevenue: number;
    ytdRevenue: number;
    lastYearYtdRevenue: number;
    currentMonthMkt: number;
    prevMonthMkt: number;
    ytdMkt: number;
    lastYearYtdMkt: number;
    forecastedRevenue: number;
  }
]
```

**Example Usage**:
```typescript
const { getAppNamesData } = useApiBudgetManage();
const result = await getAppNamesData();
if (result.data) {
  result.data.forEach(app => {
    console.log(`${app.name} (${app.channel} - ${app.platform})`);
  });
}
```

**Mock Response Example**:
```json
{
  "data": [
    {
      "name": "Puzzle Quest",
      "channel": "Facebook",
      "platform": "iOS",
      "currentMonthRevenue": 118000,
      "prevMonthRevenue": 105000,
      "ytdRevenue": 720000,
      "lastYearYtdRevenue": 610000,
      "currentMonthMkt": 38000,
      "prevMonthMkt": 34000,
      "ytdMkt": 228000,
      "lastYearYtdMkt": 192000,
      "forecastedRevenue": 115000
    }
  ]
}
```

**Notes**:
- Returns 5 individual apps with channel/platform details
- Used when "App Names" view is selected in Phase 4
- Simulated delay: 300ms

---

### Common - Filter Options

#### 5.1 Get Filter Options

**Purpose**: Retrieve available filter options for the FilterBar component.

**Method Signature**:
```typescript
getFilterOptions(): Promise<ApiBudgetManageResponse<FilterOptions>>
```

**Request Parameters**: None

**Response Type**: `FilterOptions`
```typescript
{
  months: string[];
  appNames: string[];
  channels: string[];
  platforms: string[];
}
```

**Example Usage**:
```typescript
const { getFilterOptions } = useApiBudgetManage();
const result = await getFilterOptions();
if (result.data) {
  // Populate filter dropdowns
  const monthOptions = result.data.months;
  const appOptions = result.data.appNames;
}
```

**Mock Response Example**:
```json
{
  "data": {
    "months": [
      "January 2025", "February 2025", "March 2025"
    ],
    "appNames": [
      "Puzzle Quest", "Dragon Strike", "Farm Heroes", "Space Wars", "Racing Rivals"
    ],
    "channels": [
      "Facebook", "Google", "3rd Parties"
    ],
    "platforms": [
      "iOS", "Android"
    ]
  }
}
```

**Notes**:
- Returns all 12 months of 2025 in mock data
- **Fallback behavior**: Returns mock data even on error (for development)
- Backend should return dynamic options based on available data
- Simulated delay: 300ms

---

## Type Definitions

### Core Types

```typescript
type UserRole = "requester" | "finance" | "ceo";
type RevisionStatus = "none" | "pending_finance" | "pending_ceo" | "approved" | "pending";
type AlertType = "over" | "under" | null;
type PhaseNumber = 1 | 2 | 3 | 4;
```

### FilterState

```typescript
interface FilterState {
  month: string;
  appName: string;
  channel: string;
  platform: string;
}
```

### Phase1FormData

```typescript
interface Phase1FormData {
  appName: string;
  channel: string;
  platform: string;
  expectedGrossRevenue: string;  // String for form input
  marketingCost: string;          // String for form input
  installs: string;               // String for form input
  justification: string;
}
```

### PreviousMonthData

```typescript
interface PreviousMonthData {
  revenue: number;
  mktSpending: number;
  installs: number;
  cpi: number;
  mktGrossRev: number;  // Marketing cost as % of gross revenue
}
```

### PendingApprovalItem

```typescript
interface PendingApprovalItem {
  id: string;
  appName: string;
  channel: string;
  platform: string;
  marketingCost: number;
  forecastedRevenue: number;
  installs: number;
  submittedBy: string;
  submittedAt: string;
  status: "pending_finance" | "pending_ceo";
}
```

### CurrentPerformanceData

```typescript
interface CurrentPerformanceData {
  appName: string;
  channel: string;
  platform: string;
  initialGrossRevenue: number;
  initialMarketingCost: number;
  initialMktGross: number;
  initialInstalls: number;
  initialCPI: number;
  actualGrossRevenue: number;
  actualMarketingCost: number;
  actualMktGross: number;
  actualInstalls: number;
  actualCPI: number;
  status: "approved" | "pending";
  hasRevision: boolean;
  revisedMarketingCost: number;
  revisedForecast: number;
  revisionStatus: RevisionStatus;
  submittedBy: string;
  submittedAt: string;
}
```

### TrackingData

```typescript
interface TrackingData {
  appName: string;
  channel: string;
  platform: string;
  // Initial Approval
  initialGrossRevenue: number;
  initialMarketingCost: number;
  initialMktGross: number;
  initialInstalls: number;
  initialCPI: number;
  // Official Approval
  officialGrossRevenue: number;
  officialMarketingCost: number;
  officialMktGross: number;
  officialInstalls: number;
  officialCPI: number;
  // Official Approval 2 (Revised)
  official2GrossRevenue: number;
  official2MarketingCost: number;
  official2MktGross: number;
  official2Installs: number;
  official2CPI: number;
  // Actual Performance
  actualGrossRevenue: number;
  actualMarketingCost: number;
  actualMktGross: number;
  actualInstalls: number;
  actualCPI: number;
  rationaleForAdjustment: string;
  reviseStatus: "approved" | "pending";
  alert: AlertType;  // "over" | "under" | null
}
```

### MonthlyTrendData

```typescript
interface MonthlyTrendData {
  month: string;
  revenue: number;
  mktCost: number;
  grossProfit: number;
  mktRatio: number;  // Marketing cost as % of revenue
}
```

### DashboardKPIs

```typescript
interface DashboardKPIs {
  forecastedRevenue: number;
  actualRevenue: number;
  forecastedMkt: number;
  actualMkt: number;
  ytdRevenueBudget: number;
  ytdActualRevenue: number;
  ytdMktBudget: number;
  ytdActualMkt: number;
}
```

### PerformanceDataBase

```typescript
interface PerformanceDataBase {
  name: string;
  currentMonthRevenue: number;
  prevMonthRevenue: number;
  ytdRevenue: number;
  lastYearYtdRevenue: number;
  currentMonthMkt: number;
  prevMonthMkt: number;
  ytdMkt: number;
  lastYearYtdMkt: number;
  forecastedRevenue: number;
}
```

### UniversalAppNamesData

```typescript
interface UniversalAppNamesData extends PerformanceDataBase {
  appNames: string[];  // Array of app names in this category
}
```

### AppNamesData

```typescript
interface AppNamesData extends PerformanceDataBase {
  channel: string;
  platform: string;
}
```

### FilterOptions

```typescript
interface FilterOptions {
  months: string[];      // e.g., ["January 2025", "February 2025"]
  appNames: string[];    // e.g., ["Puzzle Quest", "Dragon Strike"]
  channels: string[];    // e.g., ["Facebook", "Google", "3rd Parties"]
  platforms: string[];   // e.g., ["iOS", "Android"]
}
```

### ApiBudgetManageResponse

```typescript
interface ApiBudgetManageResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
```

---

## Mock Data Reference

All mock data is defined in [budget-manage-constants.ts](../budget-manage-constants.ts):

### Available Mock Constants

- `MOCK_TRACKING_DATA` - 5 app entries (Puzzle Quest, Dragon Strike, Farm Heroes, Space Wars, Racing Rivals)
- `MOCK_MONTHLY_TREND_DATA` - 12 months of trend data (Jan-Dec)
- `MOCK_DASHBOARD_KPIS` - Single KPI object with current month and YTD metrics
- `MOCK_UNIVERSAL_APP_NAMES_DATA` - 3 app categories (Casual, Mid-Core, Racing)
- `MOCK_APP_NAMES_DATA` - 5 individual apps with channel/platform details
- `MOCK_PREVIOUS_MONTH_DATA` - Single month performance data
- `MOCK_CURRENT_PERFORMANCE_DATA` - 4 app performance entries
- `MOCK_PENDING_APPROVALS_DATA` - Currently empty array
- `MOCK_FILTER_OPTIONS` - Months (12), appNames (5), channels (3), platforms (2)

### Channels and Platforms

```typescript
CHANNELS = ["Facebook", "Google", "3rd Parties", "TikTok"]
PLATFORMS = ["iOS", "Android"]
```

### Role Labels

```typescript
ROLE_LABELS = {
  requester: "Requester (PM)",
  finance: "Finance",
  ceo: "CEO"
}
```

---

## Usage Examples

### Basic Component Integration

```typescript
import { useApiBudgetManage } from "../hooks/use-api-budget-manage";

function MyComponent() {
  const {
    isLoading,
    isError,
    getPreviousMonthData,
    submitBudgetRequest
  } = useApiBudgetManage();

  const [data, setData] = useState<PreviousMonthData | null>(null);

  useEffect(() => {
    async function fetchData() {
      const result = await getPreviousMonthData();
      if (result.data) {
        setData(result.data);
      }
    }
    fetchData();
  }, [getPreviousMonthData]);

  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Error loading data</div>;

  return <div>Revenue: ${data?.revenue}</div>;
}
```

### Parallel Data Fetching

```typescript
useEffect(() => {
  async function fetchAllData() {
    const [trends, kpis, universalApps, apps] = await Promise.all([
      getMonthlyTrendData(),
      getDashboardKPIs(),
      getUniversalAppNamesData(),
      getAppNamesData(),
    ]);

    if (trends.data) setTrends(trends.data);
    if (kpis.data) setKpis(kpis.data);
    // ...
  }
  fetchAllData();
}, []);
```

### Error Handling

```typescript
async function handleSubmit(formData: Phase1FormData) {
  const result = await submitBudgetRequest(formData);

  if (result.error) {
    toast.error(result.error);
    return;
  }

  toast.success("Budget request submitted successfully");
  navigate("/phase2");
}
```

### With Filters

```typescript
const [filters, setFilters] = useState<FilterState>({
  month: "January 2025",
  appName: "All",
  channel: "All",
  platform: "All"
});

useEffect(() => {
  async function fetchData() {
    const result = await getTrackingData(filters);
    if (result.data) {
      setTrackingData(result.data);
    }
  }
  fetchData();
}, [filters]);
```

---

## Implementation Notes

### Backend Integration Checklist

When implementing the real backend API, replace mock implementations in [use-api-budget-manage.ts](../hooks/use-api-budget-manage.ts) with actual API calls:

- [ ] Define base API URL endpoint (e.g., `/api/budget-manage`)
- [ ] Implement authentication/authorization middleware
- [ ] Create endpoint routes for all 13 methods
- [ ] Implement role-based access control
- [ ] Add request validation using type definitions
- [ ] Implement server-side filtering for performance
- [ ] Add database queries/models
- [ ] Implement approval workflow logic
- [ ] Add notification system for approvals/rejections
- [ ] Set up error logging and monitoring

### Suggested Endpoint Paths

```
GET    /api/budget-manage/previous-month?month=xxx&appName=xxx&channel=xxx&platform=xxx
GET    /api/budget-manage/pending-approvals?role=xxx
POST   /api/budget-manage/budget-request
GET    /api/budget-manage/current-performance?month=xxx&appName=xxx&channel=xxx&platform=xxx
POST   /api/budget-manage/revision
POST   /api/budget-manage/approve-revision
POST   /api/budget-manage/reject-revision
GET    /api/budget-manage/tracking?month=xxx&appName=xxx&channel=xxx&platform=xxx
GET    /api/budget-manage/monthly-trends
GET    /api/budget-manage/dashboard-kpis
GET    /api/budget-manage/universal-app-names
GET    /api/budget-manage/app-names
GET    /api/budget-manage/filter-options
```

### Authentication Requirements

- All endpoints require authenticated user
- Role-based endpoints (approve/reject) require specific role validation
- Include user context in request headers (e.g., `Authorization: Bearer <token>`)
- User ID should be extracted from token for audit trails

### Rate Limiting Considerations

- Read endpoints: 100 requests/minute per user
- Write endpoints: 20 requests/minute per user
- Implement exponential backoff for retry logic

### Data Validation Requirements

- Validate all numeric inputs are positive numbers
- Validate required string fields are non-empty
- Validate `UserRole` enum values
- Validate `FilterState` values match available options
- Sanitize text inputs to prevent XSS/injection attacks

### Performance Optimization

- Implement pagination for large datasets (tracking data, app names)
- Use database indexing on frequently filtered fields (month, appName, channel, platform)
- Cache filter options for 1 hour
- Implement response compression for large payloads

### Migration Strategy

1. Keep mock implementation alongside real API calls initially
2. Use feature flag to toggle between mock and real API
3. Gradually migrate endpoints one phase at a time
4. Monitor error rates and performance metrics
5. Remove mock code after full migration and testing

---

## Changelog

| Date | Version | Changes |
|------|---------|---------|
| 2025-01-26 | 1.0.0 | Initial API documentation created |

---

## Support

For questions or issues with the budget-manage API:
- Source code: [src/features/budget-manage/](../)
- Type definitions: [budget-manage-types.ts](../budget-manage-types.ts)
- Constants: [budget-manage-constants.ts](../budget-manage-constants.ts)
- API hook: [use-api-budget-manage.ts](../hooks/use-api-budget-manage.ts)
