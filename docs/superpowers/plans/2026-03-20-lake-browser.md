# Lake Browser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Lake" button in the Asset Library header that opens a modal to browse and view images from the Lake API.

**Architecture:** Separate component (`lake-browser.tsx`) with its own API hook (`use-api-lake.ts`). Follows existing patterns: `upload-section-v2.tsx` for component structure, `use-api-asset.ts` for hook pattern. Uses shadcn Dialog, Select, Button components already in the project.

**Tech Stack:** Next.js, React, TypeScript, shadcn/ui, axios, lucide-react

**Spec:** `docs/superpowers/specs/2026-03-20-lake-browser-design.md`

---

### Task 1: Create Lake API functions in `src/lib/api.ts`

**Files:**
- Modify: `src/lib/api.ts` (append at end)

**Context:** All API functions in this project are in `src/lib/api.ts`. They use `axiosInstance` (from `src/lib/axios-instance.js`) which auto-attaches auth token from cookie. Base URL comes from `generateBaseApiUrl()` which returns `process.env.NEXT_PUBLIC_URL_API`.

- [ ] **Step 1: Add Lake API functions at the end of `src/lib/api.ts`**

```typescript
// Lake API
export async function getLakeFoldersApi() {
  const url = generateBaseApiUrl() + "/v1/lake/folders";
  try {
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console_error("getLakeFoldersApi error:", error);
    throw error;
  }
}

export async function getLakeAssetsApi(params: {
  folderId?: string;
  page?: number;
  limit?: number;
  q?: string;
}) {
  const url = generateBaseApiUrl() + "/v1/lake/assets";
  try {
    const response = await axiosInstance.get(url, { params });
    return response.data;
  } catch (error) {
    console_error("getLakeAssetsApi error:", error);
    throw error;
  }
}
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | grep -i lake || echo "No lake errors"`

---

### Task 2: Create `use-api-lake.ts` hook

**Files:**
- Create: `src/lib/hooks/use-api-lake.ts`

**Context:** Follows pattern of `src/lib/hooks/use-api-asset.ts` — uses `useState` for `isLoading`/`isError`, wraps API calls with try/catch, uses `toast` from sonner for errors.

Lake API response format (from backend docs):
- Folders: `{ result: "success", data: [{ id, name, parentId }] }`
- Assets: `{ result: "success", data: { items: [...], total, page, limit, totalPages } }`

- [ ] **Step 1: Create the hook file**

```typescript
import { useState } from "react";
import { toast } from "sonner";
import { getLakeFoldersApi, getLakeAssetsApi } from "@/lib/api";

export interface LakeFolder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface LakeAsset {
  id: string;
  name: string;
  description: string;
  mimeType: string;
  size: number;
  thumbnailUrl: string;
  previewUrl: string;
  downloadUrl: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export const useApiLake = () => {
  const [isLoading, setIsLoading] = useState(false);

  const getLakeFolders = async (): Promise<LakeFolder[]> => {
    setIsLoading(true);
    try {
      const response = await getLakeFoldersApi();
      if (response.result !== "success") {
        toast.error(response.message || "Failed to fetch Lake folders");
        return [];
      }
      return response.data ?? [];
    } catch (error) {
      console.error("Error fetching Lake folders:", error);
      toast.error("Failed to fetch Lake folders");
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const getLakeAssets = async (params: {
    folderId?: string;
    page?: number;
    limit?: number;
    q?: string;
  }): Promise<{
    items: LakeAsset[];
    total: number;
    page: number;
    totalPages: number;
  }> => {
    setIsLoading(true);
    try {
      const response = await getLakeAssetsApi(params);
      if (response.result !== "success") {
        toast.error(response.message || "Failed to fetch Lake assets");
        return { items: [], total: 0, page: 1, totalPages: 0 };
      }
      return response.data ?? { items: [], total: 0, page: 1, totalPages: 0 };
    } catch (error) {
      console.error("Error fetching Lake assets:", error);
      toast.error("Failed to fetch Lake assets");
      return { items: [], total: 0, page: 1, totalPages: 0 };
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, getLakeFolders, getLakeAssets };
};
```

---

### Task 3: Create `lake-browser.tsx` component

**Files:**
- Create: `src/components/layout/pages/asset-library/lake-browser.tsx`

**Context:**
- Follow `upload-section-v2.tsx` pattern: Button as trigger, Dialog with controlled `open` state.
- shadcn components available: `Dialog*` (`src/components/ui/dialog.tsx`), `Button` (`src/components/ui/button.tsx`), `Select*` (`src/components/ui/select.tsx`), `Input` (`src/components/ui/input.tsx`)
- Dialog max-w-4xl for 4-column grid
- Fetch folders on dialog open, fetch assets when folder selected
- Sync button: 2 states (normal / synced), placeholder only

- [ ] **Step 1: Create the lake-browser component**

```tsx
"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CloudIcon, RefreshCwIcon, CheckCircleIcon, SearchIcon, Loader2Icon } from "lucide-react";
import { useApiLake, LakeFolder, LakeAsset } from "@/lib/hooks/use-api-lake";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 20;

export default function LakeBrowser() {
  const [open, setOpen] = useState(false);
  const [folders, setFolders] = useState<LakeFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("");
  const [assets, setAssets] = useState<LakeAsset[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [syncedIds, setSyncedIds] = useState<Set<string>>(new Set());

  const { isLoading, getLakeFolders, getLakeAssets } = useApiLake();

  // Fetch folders when dialog opens
  useEffect(() => {
    if (!open) return;
    (async () => {
      const data = await getLakeFolders();
      setFolders(data);
      if (data.length > 0 && !selectedFolderId) {
        setSelectedFolderId(data[0].id);
      }
    })();
  }, [open]);

  // Fetch assets when folder/page/search changes
  useEffect(() => {
    if (!open || !selectedFolderId) return;
    (async () => {
      const result = await getLakeAssets({
        folderId: selectedFolderId,
        page,
        limit: ITEMS_PER_PAGE,
        q: search || undefined,
      });
      setAssets(result.items);
      setTotalPages(result.totalPages);
      setTotal(result.total);
    })();
  }, [open, selectedFolderId, page, search]);

  const handleFolderChange = (folderId: string) => {
    setSelectedFolderId(folderId);
    setPage(1);
    setSearch("");
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSync = (assetId: string) => {
    // Placeholder - toggle synced state for demo
    setSyncedIds((prev) => {
      const next = new Set(prev);
      if (next.has(assetId)) {
        next.delete(assetId);
      } else {
        next.add(assetId);
      }
      return next;
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="rounded-full shadow">
          <CloudIcon className="me-2 h-4 w-4" /> Lake
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Lake Assets</DialogTitle>
        </DialogHeader>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <Select value={selectedFolderId} onValueChange={handleFolderChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select folder" />
            </SelectTrigger>
            <SelectContent>
              {folders.map((folder) => (
                <SelectItem key={folder.id} value={folder.id}>
                  {folder.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search assets..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {total} assets
          </span>
        </div>

        {/* Asset Grid */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2Icon className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : assets.length === 0 ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              {selectedFolderId ? "No assets found" : "Select a folder to browse assets"}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {assets.map((asset) => {
                const isSynced = syncedIds.has(asset.id);
                return (
                  <div
                    key={asset.id}
                    className="group rounded-lg border bg-card overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div className="aspect-square bg-muted relative overflow-hidden">
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-2 space-y-1">
                      <p className="text-xs font-medium truncate" title={asset.name}>
                        {asset.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(asset.size)}
                      </p>
                      <Button
                        variant={isSynced ? "ghost" : "outline"}
                        size="sm"
                        className={cn(
                          "w-full h-7 text-xs",
                          isSynced && "text-green-600 hover:text-green-600",
                        )}
                        disabled={isSynced}
                        onClick={() => handleSync(asset.id)}
                      >
                        {isSynced ? (
                          <>
                            <CheckCircleIcon className="mr-1 h-3 w-3" />
                            Synced
                          </>
                        ) : (
                          <>
                            <RefreshCwIcon className="mr-1 h-3 w-3" />
                            Sync
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2 border-t">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
```

---

### Task 4: Add LakeBrowser to header

**Files:**
- Modify: `src/components/layout/pages/asset-library/header.tsx`

**Context:** The Upload button is at line ~415-421 inside a `<div className="flex items-center gap-2">`. Add `LakeBrowser` right before `<UploadSection>`.

- [ ] **Step 1: Add import at top of header.tsx**

After the existing imports (around line 17), add:
```typescript
import LakeBrowser from "./lake-browser";
```

- [ ] **Step 2: Add LakeBrowser component before UploadSection**

Find the comment `{/* Button Lake here */}` (line 413) and replace with:
```tsx
<LakeBrowser />
```

- [ ] **Step 3: Verify the app compiles**

Run: `npm run build 2>&1 | tail -20`

- [ ] **Step 4: Commit all changes**

```bash
git add src/lib/api.ts src/lib/hooks/use-api-lake.ts src/components/layout/pages/asset-library/lake-browser.tsx src/components/layout/pages/asset-library/header.tsx
git commit -m "feat: add Lake browser button and modal to Asset Library header"
```
