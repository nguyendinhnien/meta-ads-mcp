"use client";
import React, { useEffect, useState, useCallback, useRef } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { MoreHorizontalIcon, PencilIcon, CopyIcon, Trash2Icon, ChevronDownIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Card, CardContent } from "@/components/ui/card";
import { CreateFakeCampaignModal, CreateFakeCampaignModalRef } from "../campaigns/create-fake-campaign-modal";
import { CreateFakeAdsetModal, CreateFakeAdsetModalRef } from "../adsets/create-fake-adset-modal";
import { CreateFakeAdModal, CreateFakeAdModalRef } from "../ads/create-fake-ad-modal";
import PaginationComponent from "@/components/custom/campaign-rules/PaginationComponent";
import NameIdCell from "@/components/custom/campaign-rules/name-id-cell";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { FakeAd, FakeAdset, FakeCampaign, FakeFacebookHierarchicalResponse } from "@/lib/types-rule";

const ITEMS_PER_PAGE = 20;

// Type declarations
type ModalMode = 'create' | 'edit' | 'clone';
type TargetType = 'campaign' | 'adset' | 'ad';
type TargetHierarchical = FakeCampaign | FakeAdset | FakeAd;

export default function FakeFacebookSection() {
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);
  const workspaceId = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";


  const { getFakeFacebookTargets, deleteFakeTarget } = useApiRule();

  // Create/Edit modal data
  const [selectedItem, setSelectedItem] = useState<TargetHierarchical>();
  const [modalMode, setModalMode] = useState<ModalMode>('create');

  // Create/Edit modal ref
  const campaignModalRef = useRef<CreateFakeCampaignModalRef>(null);
  const adsetModalRef = useRef<CreateFakeAdsetModalRef>(null);
  const adModalRef = useRef<CreateFakeAdModalRef>(null);


  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [data, setData] = useState<FakeFacebookHierarchicalResponse>({
    campaigns: [],
    metadata: {
      page: 1,
      page_size: ITEMS_PER_PAGE,
      total: 0,
      pages: 0,
      has_next: false,
      has_prev: false
    }
  });

  // Single state for all expanded items (campaigns and adsets)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const [filters, setFilters] = useState({
    platform: "",
    app_code: "",
    country_code: "",
  });

  const [sortConfig, setSortConfig] = useState({
    sort_by: "created_at",
    sort_order: "desc" as "asc" | "desc"
  });

  // Auto-expand all campaigns and adsets when init
  useEffect(() => {
    if (data.campaigns.length > 0) {
      const allIds = new Set([
        ...data.campaigns.map(campaign => campaign.campaign_id),
        ...data.campaigns.flatMap(campaign =>
          campaign.adsets.map(adset => adset.adset_id)
        )
      ]);
      setExpandedItems(allIds);
    }
  }, [data]);

  const fetchFakebookTarget = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Prepare API parameters, filtering out 'all' values
      const apiParams = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        ...sortConfig,
        ...(filters.platform !== '' ? { platform: filters.platform } : {}),
        ...(filters.app_code !== '' ? { campaign_type: filters.app_code } : {}),
        ...(filters.country_code !== '' ? { country_code: filters.country_code } : {})
      };

      const response = await getFakeFacebookTargets(apiParams);
      setData(response);
    } catch (error) {
      console.error('Failed to fetch fake campaigns:', error);
      setError('Failed to load campaigns. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, filters, sortConfig, getFakeFacebookTargets]);

  // Fetch data only on initial load
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchFakebookTarget();
    }
  }, [fetchFakebookTarget]);


  // Open modal
  const handleModalTarget = async (
    modalMode: ModalMode, targetType: TargetType, target?: TargetHierarchical
  ) => {
    setModalMode(modalMode);
    setSelectedItem(target);
    switch (targetType) {
      case 'campaign':
        campaignModalRef.current?.openModal();
        break;
      case 'adset':
        adsetModalRef.current?.openModal();
        break;
      case 'ad':
        adModalRef.current?.openModal();
        break;
    }
  };


  // Delete target
  const handleDeleteTarget = async (targetType: TargetType, targetId: string) => {
    await deleteFakeTarget(targetType, targetId, workspaceId, adAccountId);
    toast.success("Fake target deleted successfully");
    fetchFakebookTarget();
  };



  const handleSort = (column: string) => {
    setSortConfig(prev => ({
      sort_by: column,
      sort_order: prev.sort_by === column && prev.sort_order === "desc" ? "asc" : "desc"
    }));
    // Note: We don't fetch data here - user needs to click Search button
  };

  const resetFilters = () => {
    setFilters({
      platform: "",
      app_code: "",
      country_code: "",
    });
    setCurrentPage(1);
    // Fetch data after resetting filters
    setTimeout(() => fetchFakebookTarget(), 0);
  };

  // Collapse/Expand/Toggle functionality
  const collapseAll = () => {
    setExpandedItems(new Set());
  };

  const expandAll = () => {
    const allIds = new Set([
      ...data.campaigns.map(campaign => campaign.campaign_id),
      ...data.campaigns.flatMap(campaign =>
        campaign.adsets.map(adset => adset.adset_id)
      )
    ]);
    setExpandedItems(allIds);
  };

  const toggleTarget = (targetId: string) => {
    setExpandedItems(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(targetId)) {
        newExpanded.delete(targetId);
      } else {
        newExpanded.add(targetId);
      }
      return newExpanded;
    });
  };


  const totalPages = data.metadata.pages || 1;
  const totalItems = data.metadata.total || 0;

  return (
    <div className="container mx-auto py-6 pl-6 pr-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Fake Facebook Targets</h1>
        <div className="flex items-center gap-4">
          <Button
            onClick={() => handleModalTarget('create', 'campaign')}
            className="flex items-center gap-2"
          >
            <PlusIcon className="h-4 w-4" />
            Create Campaign
          </Button>
          <Button
            onClick={() => handleModalTarget('create', 'adset')}
            className="flex items-center gap-2"
          >
            <PlusIcon className="h-4 w-4" />
            Create Adset
          </Button>
          <Button
            onClick={() => handleModalTarget('create', 'ad')}
            className="flex items-center gap-2"
          >
            <PlusIcon className="h-4 w-4" />
            Create Ad
          </Button>

          <CreateFakeCampaignModal
            ref={campaignModalRef}
            onSuccess={() => fetchFakebookTarget()}
            mode={modalMode}
            workspaceId={workspaceId}
            adAccountId={adAccountId}
            showButton={false}
            {...(selectedItem && { initialData: selectedItem as FakeCampaign })}
          />

          <CreateFakeAdsetModal
            ref={adsetModalRef}
            onSuccess={() => fetchFakebookTarget()}
            mode={modalMode}
            workspaceId={workspaceId}
            adAccountId={adAccountId}
            showButton={false}
            {...(selectedItem && { initialData: selectedItem as FakeAdset })}
          />
          <CreateFakeAdModal
            ref={adModalRef}
            onSuccess={() => fetchFakebookTarget()}
            mode={modalMode}
            workspaceId={workspaceId}
            adAccountId={adAccountId}
            showButton={false}
            {...(selectedItem && { initialData: selectedItem as FakeAd })}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <Label htmlFor="platform">Platform</Label>
              <Input
                placeholder="Platform..."
                value={filters.platform}
                onChange={(e) => setFilters(pre => ({ ...pre, platform: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="app_code">App</Label>
              <Input
                placeholder="App code..."
                value={filters.app_code}
                onChange={(e) => setFilters(pre => ({ ...pre, app_code: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="country_code">Country</Label>
              <Input
                placeholder="Country..."
                value={filters.country_code}
                onChange={(e) => setFilters(pre => ({ ...pre, country_code: e.target.value }))}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
              <Button variant="default" onClick={() => {
                if (currentPage !== 1) setCurrentPage(1);
                fetchFakebookTarget();
              }}>
                Search
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expand/Collapse Controls */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
        </div>
        {data.campaigns.length > 0 && (
          <div className="text-sm text-muted-foreground">
            {data.metadata.total} total items
          </div>
        )}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("product_name")}
              >
                Name {sortConfig.sort_by === "product_name" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("platform")}
              >
                Platform {sortConfig.sort_by === "platform" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("country_code")}
              >
                Country Code {sortConfig.sort_by === "country_code" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("app_code")}
              >
                App Code {sortConfig.sort_by === "app_code" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("daily_budget")}
              >
                Budget {sortConfig.sort_by === "daily_budget" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("status")}
              >
                Status {sortConfig.sort_by === "status" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  Loading...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-red-500">
                  {error}
                </TableCell>
              </TableRow>
            ) : data.campaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  No campaigns found
                </TableCell>
              </TableRow>
            ) : (
              data.campaigns.map((campaign) => (
                <React.Fragment key={campaign.campaign_id}>
                  {/* Campaign Row */}
                  <TableRow className="hover:bg-muted/50">
                    <TableCell>
                      <div className="flex items-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleTarget(campaign.campaign_id)}
                          className="mr-2 p-1 h-6 w-6"
                        >
                          {expandedItems.has(campaign.campaign_id) ? (
                            <ChevronDownIcon className="h-4 w-4" />
                          ) : (
                            <ChevronRightIcon className="h-4 w-4" />
                          )}
                        </Button>
                        <NameIdCell name={campaign.campaign_name} id={campaign.campaign_id} />
                      </div>
                    </TableCell>
                    <TableCell>{campaign.platform}</TableCell>
                    <TableCell>{campaign.country_code}</TableCell>
                    <TableCell>{campaign.app_code}</TableCell>
                    <TableCell>${campaign.daily_budget ? campaign.daily_budget.toFixed(2) : '0.00'}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${campaign.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                        campaign.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                        {campaign.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{campaign.created_at}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontalIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Campaign Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleModalTarget('edit', 'campaign', campaign)}>
                            <PencilIcon className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleModalTarget('clone', 'campaign', campaign)}>
                            <CopyIcon className="mr-2 h-4 w-4" />
                            Clone
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDeleteTarget('campaign', campaign.campaign_id)}>
                            <Trash2Icon className="mr-2 h-4 w-4" />
                            Delete Campaign
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>

                  {/* Adsets */}
                  {expandedItems.has(campaign.campaign_id) && campaign.adsets.map((adset) => (
                    <React.Fragment key={adset.adset_id}>
                      <TableRow className="bg-slate-50/50 hover:bg-slate-100/50">
                        <TableCell>
                          <div className="flex items-center pl-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleTarget(adset.adset_id)}
                              className="mr-2 p-1 h-6 w-6"
                            >
                              {expandedItems.has(adset.adset_id) ? (
                                <ChevronDownIcon className="h-4 w-4" />
                              ) : (
                                <ChevronRightIcon className="h-4 w-4" />
                              )}
                            </Button>
                            <NameIdCell name={adset.adset_name} id={adset.adset_id} />
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">-</TableCell>
                        <TableCell className="text-muted-foreground">-</TableCell>
                        <TableCell className="text-muted-foreground">-</TableCell>
                        <TableCell>${adset.daily_budget ? adset.daily_budget.toFixed(2) : '0.00'}</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs ${adset.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                            adset.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                            {adset.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{adset.created_at}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontalIcon className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Adset Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleModalTarget('edit', 'adset', adset)}>
                                <PencilIcon className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleModalTarget('clone', 'adset', adset)}>
                                <CopyIcon className="mr-2 h-4 w-4" />
                                Clone
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDeleteTarget('adset', adset.adset_id)}>
                                <Trash2Icon className="mr-2 h-4 w-4" />
                                Delete Adset
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>

                      {/* Ads */}
                      {expandedItems.has(adset.adset_id) && adset.ads.map((ad) => (
                        <React.Fragment key={ad.ad_id}>
                          <TableRow key={ad.ad_id} className="bg-green-50/30 hover:bg-green-50/50">
                            <TableCell>
                              <div className="flex items-center pl-8">
                                <NameIdCell name={ad.ad_name} id={ad.ad_id} />
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">-</TableCell>
                            <TableCell className="text-muted-foreground">-</TableCell>
                            <TableCell className="text-muted-foreground">-</TableCell>
                            <TableCell className="text-muted-foreground">-</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded-full text-xs ${ad.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                ad.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                {ad.status}
                              </span>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{ad.created_at}</TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontalIcon className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Ad Actions</DropdownMenuLabel>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => handleModalTarget('edit', 'ad', ad)}>
                                    <PencilIcon className="mr-2 h-4 w-4" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleModalTarget('clone', 'ad', ad)}>
                                    <CopyIcon className="mr-2 h-4 w-4" />
                                    Clone
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleDeleteTarget('ad', ad.ad_id)}>
                                    <Trash2Icon className="mr-2 h-4 w-4" />
                                    Delete Ad
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        </React.Fragment>
                      ))}

                    </React.Fragment>
                  ))}
                </React.Fragment>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationComponent
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}