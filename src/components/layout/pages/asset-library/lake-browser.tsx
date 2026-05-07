"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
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
  const searchParams = useSearchParams();
  const adAccountId = useMemo(() => searchParams.get("adAccountId") ?? "", [searchParams]);
  const workspaceCode = useMemo(() => searchParams.get("workspaceCode") ?? "", [searchParams]);

  const [open, setOpen] = useState(false);
  const [folders, setFolders] = useState<LakeFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("");
  const [assets, setAssets] = useState<LakeAsset[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set());

  const { isLoading, getLakeFolders, getLakeAssets, syncLakeAsset } = useApiLake();

  // Fetch folders when dialog opens
  useEffect(() => {
    if (!open || !adAccountId) return;
    (async () => {
      const data = await getLakeFolders(adAccountId);
      setFolders(data);
      if (data.length > 0 && !selectedFolderId) {
        setSelectedFolderId(data[0].id);
      }
    })();
  }, [open, adAccountId]);

  // Fetch assets when folder/page/search changes
  useEffect(() => {
    if (!open || !selectedFolderId || !adAccountId) return;
    (async () => {
      const result = await getLakeAssets({
        adAccountId,
        folderId: selectedFolderId,
        page,
        limit: ITEMS_PER_PAGE,
        q: search || undefined,
      });
      setAssets(result.items);
      setTotalPages(result.totalPages);
      setTotal(result.total);
    })();
  }, [open, selectedFolderId, page, search, adAccountId]);

  const handleFolderChange = (folderId: string) => {
    setSelectedFolderId(folderId);
    setPage(1);
    setSearch("");
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSync = async (asset: LakeAsset) => {
    if (!workspaceCode || !adAccountId) return;
    setSyncingIds((prev) => new Set(prev).add(asset.id));
    try {
      const result = await syncLakeAsset({
        lakeId: asset.id,
        downloadUrl: asset.downloadUrl,
        workspaceCode,
        adAccountId,
        assetName: asset.name,
      });
      if (result?.asset_code) {
        setAssets((prev) =>
          prev.map((a) =>
            a.id === asset.id ? { ...a, uaAssetCode: result.asset_code } : a,
          ),
        );
      }
    } finally {
      setSyncingIds((prev) => {
        const next = new Set(prev);
        next.delete(asset.id);
        return next;
      });
    }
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
                const isSynced = !!asset.uaAssetCode;
                const isSyncing = syncingIds.has(asset.id);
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
                        disabled={isSynced || isSyncing}
                        onClick={() => handleSync(asset)}
                      >
                        {isSynced ? (
                          <>
                            <CheckCircleIcon className="mr-1 h-3 w-3" />
                            Synced
                          </>
                        ) : isSyncing ? (
                          <>
                            <Loader2Icon className="mr-1 h-3 w-3 animate-spin" />
                            Syncing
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
