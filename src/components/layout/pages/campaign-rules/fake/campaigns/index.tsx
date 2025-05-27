"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import CreateFakeCampaignModal, { CreateFakeCampaignModalRef } from "./create-fake-campaign-modal";
import { MoreHorizontalIcon, PencilIcon, CopyIcon, Trash2Icon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Card, CardContent } from "@/components/ui/card";
import { FakeCampaign, PaginatedResponse } from "@/lib/types-rule";

const ITEMS_PER_PAGE = 20;

export default function FakeCampaignsSection() {
  const { getFakeCampaigns, deleteFakeCampaign } = useApiRule();

  // State for edit/clone modal
  const [selectedCampaign, setSelectedCampaign] = useState<FakeCampaign | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'clone'>('create');

  // Refs for the modals
  const createModalRef = useRef<CreateFakeCampaignModalRef>(null);
  const editModalRef = useRef<CreateFakeCampaignModalRef>(null);

  // State for delete confirmation
  const [campaignToDelete, setCampaignToDelete] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [data, setData] = useState<PaginatedResponse<FakeCampaign>>({
    items: [],
    metadata: {
      page: 1,
      page_size: ITEMS_PER_PAGE,
      total: 0,
      pages: 0,
      has_next: false,
      has_prev: false
    }
  });

  const [filters, setFilters] = useState({
    platform: "",
    campaign_type: "",
    country_code: "",
    is_active: true,
    is_campaign_budget: false
  });

  const [sortConfig, setSortConfig] = useState({
    sort_by: "created_at",
    sort_order: "desc" as "asc" | "desc"
  });

  const fetchFakeCampaigns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Prepare API parameters, filtering out 'all' values
      const apiParams = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
        ...sortConfig,
        ...(filters.platform !== '' ? { platform: filters.platform } : {}),
        ...(filters.campaign_type !== '' ? { campaign_type: filters.campaign_type } : {}),
        ...(filters.country_code !== '' ? { country_code: filters.country_code } : {})
      };

      const response = await getFakeCampaigns(apiParams);
      setData(response);
    } catch (error) {
      console.error('Failed to fetch fake campaigns:', error);
      setError('Failed to load campaigns. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, filters, sortConfig, getFakeCampaigns]);

  // Fetch data only on initial load
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchFakeCampaigns();
    }
  }, [fetchFakeCampaigns]);

  // Handle page changes separately
  const prevPageRef = useRef(currentPage);
  useEffect(() => {
    // Skip the initial render since we already fetch data in the first useEffect
    if (!isFirstRender.current && prevPageRef.current !== currentPage) {
      prevPageRef.current = currentPage;
      fetchFakeCampaigns();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // Handle edit campaign
  const handleEdit = (campaign: FakeCampaign) => {
    // Make a deep copy of the campaign to avoid reference issues
    const campaignCopy = JSON.parse(JSON.stringify(campaign));
    console.log('Edit campaign:', campaignCopy);
    setSelectedCampaign(campaignCopy);
    setModalMode('edit');
    // Use setTimeout to ensure state is updated before opening the modal
    setTimeout(() => {
      editModalRef.current?.openModal();
    }, 0);
  };

  // Handle clone campaign
  const handleClone = (campaign: FakeCampaign) => {
    // Make a deep copy of the campaign to avoid reference issues
    const campaignCopy = JSON.parse(JSON.stringify(campaign));
    console.log('Clone campaign:', campaignCopy);
    setSelectedCampaign(campaignCopy);
    setModalMode('clone');
    // Use setTimeout to ensure state is updated before opening the modal
    setTimeout(() => {
      editModalRef.current?.openModal();
    }, 0);
  };

  // Handle delete campaign
  const handleDelete = (campaignId: string) => {
    setCampaignToDelete(campaignId);
    setIsDeleteDialogOpen(true);
  };

  // Confirm delete campaign
  const confirmDelete = async () => {
    if (!campaignToDelete) return;

    try {
      await deleteFakeCampaign(campaignToDelete);
      toast.success("Fake campaign deleted successfully");
      fetchFakeCampaigns();
    } catch (error) {
      console.error("Error deleting fake campaign:", error);
      toast.error("Failed to delete fake campaign");
    } finally {
      setCampaignToDelete(null);
      setIsDeleteDialogOpen(false);
    }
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
      campaign_type: "",
      country_code: "",
      is_active: true,
      is_campaign_budget: false
    });
    setCurrentPage(1);
    // Fetch data after resetting filters
    setTimeout(() => fetchFakeCampaigns(), 0);
  };

  const totalPages = data.metadata.pages || 1;

  return (
    <div className="container mx-auto py-6 pl-6 pr-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Fake Campaigns</h1>
        <div className="flex items-center gap-4">
          {/* Create button - always shows create modal */}
          <CreateFakeCampaignModal
            ref={createModalRef}
            onSuccess={fetchFakeCampaigns}
            mode="create"
          />
        </div>
      </div>

      {/* Edit/Clone modal - hidden but accessible via ref */}
      <CreateFakeCampaignModal
        ref={editModalRef}
        onSuccess={() => {
          fetchFakeCampaigns();
          setSelectedCampaign(null);
          setModalMode('create');
        }}
        initialData={selectedCampaign || undefined}
        mode={modalMode}
        showButton={false} /* Hide the button for this instance */
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              selected fake campaign and all its data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCampaignToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
              <Label htmlFor="campaign_type">Campaign Type</Label>
              <Input
                placeholder="Campaign type..."
                value={filters.campaign_type}
                onChange={(e) => setFilters(pre => ({ ...pre, campaign_type: e.target.value }))}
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
                fetchFakeCampaigns();
              }}>
                Search
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("id")}
              >
                Campaign ID {sortConfig.sort_by === "id" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("product_name")}
              >
                Campaign Name {sortConfig.sort_by === "product_name" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("platform")}
              >
                Platform {sortConfig.sort_by === "platform" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("campaign_type")}
              >
                Type {sortConfig.sort_by === "campaign_type" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("country_code")}
              >
                Country {sortConfig.sort_by === "country_code" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("objective")}
              >
                Objective {sortConfig.sort_by === "objective" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("budget_remaining")}
              >
                Budget {sortConfig.sort_by === "budget_remaining" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("status")}
              >
                Status {sortConfig.sort_by === "status" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="cursor-pointer"
                onClick={() => handleSort("created_at")}
              >
                Created At {sortConfig.sort_by === "created_at" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  Loading...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-red-500">
                  {error}
                </TableCell>
              </TableRow>
            ) : data.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  No campaigns found
                </TableCell>
              </TableRow>
            ) : (
              data.items.map((campaign) => (
                <TableRow key={campaign.id}>
                  <TableCell>{campaign.id}</TableCell>
                  <TableCell>{campaign.product_name}</TableCell>
                  <TableCell>{campaign.platform}</TableCell>
                  <TableCell>{campaign.campaign_type}</TableCell>
                  <TableCell>{campaign.country_code}</TableCell>
                  <TableCell>{campaign.objective}</TableCell>
                  <TableCell>${campaign.daily_budget ? campaign.daily_budget.toFixed(2) : '0.00'}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs ${campaign.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                      campaign.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                      {campaign.status}
                    </span>
                  </TableCell>
                  <TableCell>{new Date(campaign.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontalIcon className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleEdit(campaign)}>
                          <PencilIcon className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleClone(campaign)}>
                          <CopyIcon className="mr-2 h-4 w-4" />
                          Clone
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(campaign.id)}>
                          <Trash2Icon className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              {currentPage > 1 && (
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => {
                      const newPage = Math.max(1, currentPage - 1);
                      setCurrentPage(newPage);
                    }}
                  />
                </PaginationItem>
              )}

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // Show pages around the current page
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      onClick={() => {
                        setCurrentPage(pageNum);
                      }}
                      isActive={currentPage === pageNum}
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}

              {currentPage < totalPages && (
                <PaginationItem>
                  <PaginationNext
                    onClick={() => {
                      const newPage = Math.min(totalPages, currentPage + 1);
                      setCurrentPage(newPage);
                    }}
                  />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
