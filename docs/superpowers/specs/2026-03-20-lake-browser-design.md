# Lake Browser - Design Spec

## Overview

Add a "Lake" button next to the Upload button in the Asset Library header. Clicking it opens a modal dialog that displays images from the Lake API, with folder selection, search, pagination, and a placeholder Sync button per asset.

## Architecture

### New Files

| File | Purpose |
|------|---------|
| `src/lib/hooks/use-api-lake.ts` | API hook for Lake endpoints (folders + assets) |
| `src/components/layout/pages/asset-library/lake-browser.tsx` | Button + Dialog component |

### Modified Files

| File | Change |
|------|--------|
| `src/components/layout/pages/asset-library/header.tsx` | Import and render `LakeBrowser` next to Upload |

## API Integration

Backend proxy already exists at `p25003_the_creator_api`:

- `GET /v1/lake/folders` → returns array of `{ id, name, parentId }`
- `GET /v1/lake/assets?folderId=...&page=1&limit=20` → returns `{ items, total, page, limit, totalPages }`

### Hook: `use-api-lake.ts`

Follows existing pattern (`use-api-asset.ts`): uses `axiosInstance`, `generateBaseApiUrl()`, `useState` for loading/error.

Exports:
- `getLakeFolders()` → fetch folders
- `getLakeAssets({ folderId, page, limit, q })` → fetch assets with pagination

## UI Components

### Button (in header)

- Position: left of Upload button
- Style: `Button variant="outline"` with `CloudIcon` + "Lake"
- Click: opens Dialog

### Dialog (lake-browser.tsx)

- Size: `max-w-4xl` (wide enough for 4-column grid)
- Header: "Lake Assets" title
- Controls: Folder dropdown (Select component) + Search input
- Body: CSS Grid 4 columns of asset cards
- Footer: Pagination controls

### Asset Card

- Thumbnail image (`thumbnailUrl`)
- Asset name (truncated)
- File size
- Sync button (placeholder)

### Sync Button - 2 States

| State | Variant | Icon | Text | Behavior |
|-------|---------|------|------|----------|
| Normal | `outline` size `sm` | `RefreshCw` | "Sync" | No-op (placeholder) |
| Synced | `ghost` size `sm`, green text | `CheckCircle` | "Synced" | Disabled |

## Data Flow

1. User clicks "Lake" button → Dialog opens
2. On open → fetch folders
3. User selects folder → fetch assets page 1
4. User changes page → fetch assets page N
5. User types search → fetch assets with `q` param
6. Sync button → placeholder, no action

## Dependencies

- shadcn: Dialog, Button, Select, Input (all already in project)
- lucide-react: CloudIcon, RefreshCw, CheckCircle (already available)
- No new npm packages needed
