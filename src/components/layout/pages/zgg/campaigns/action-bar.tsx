"use client";
import { useState, useEffect } from "react";

import { PlusIcon, Edit2Icon, ColumnsIcon, ChevronDownIcon, CircleDollarSignIcon, ALargeSmallIcon, PowerIcon, PowerOffIcon, Loader2Icon, EyeIcon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { PopupCampaign } from '@/components/layout/pages/zgg/popup-campaign/popup-create';
// import { CampaignCreator } from '@/components/layout/pages/zgg/campaign-creator/home';
import { BulkEdit } from "./bulk-edit";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger, DropdownMenuCheckboxItem
} from "@/components/ui/dropdown-menu"

import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { GoogleStatus, GoogleCampaignData } from "@/lib/types-gg";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation"; // For Client
import { toast } from "sonner";
import { useJobMonitor } from "@/components/layout/pages/zgg/queue/toast-job-process";

export const ActionBar = ({
  totalRecords,
  defaultColumns,
  // handleUpdateBulkEdit,
  // openBulkSection,
  // setOpenBulkSection,
  // showConfirmTurn,
  // setShowConfirmTurn,
  selectedCampaignIds,
  selectedAdGroupIds,
  selectedAdAssetIds,
  refreshCampaignList,
  campaigns,
  currentTab,
}: {
  totalRecords: number;
  defaultColumns: string[];
  // handleUpdateBulkEdit: (action: string, data: any) => void;
  // openBulkSection: number;
  // setOpenBulkSection: (section: number) => void;
  // showConfirmTurn: string;
  // setShowConfirmTurn: (action: string) => void;
  selectedCampaignIds: string[];
  selectedAdGroupIds: string[];
  selectedAdAssetIds: string[];
  refreshCampaignList: () => void;
  campaigns: GoogleCampaignData[];
  currentTab: string;
}) => {
  const { keys } = useKeys();

  const limits = keys?.limits;
  const limitBudgetCampaignInput = (Number(limits?.find(l => l.code === 'campaign_budget')?.maxValue) ?? 20000) / 100;

  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const [openBulkSection, setOpenBulkSection] = useState<string>("");
  const [showConfirmTurn, setShowConfirmTurn] = useState<string>("");
  const { isLoading: isLoadingQueue } = useApiQueue();
  const { updateGGCampaign, isLoading: isLoadingGGCampaign } = useApiGGCampaign();
  const { startMonitoring } = useJobMonitor();

  const handleUpdateBulkEdit = async (action: string, payloadData: any) => {
    const type = currentTab;
    if (type === "ad-groups" && action === "change_status") {
      try {
        const selectedCampaigns = campaigns.filter(campaign =>
          campaign.adGroups.some(adGroup =>
            selectedAdGroupIds.includes(adGroup.id)
          )
        );

        if (selectedCampaigns.length === 0) {
          toast.error("No campaigns selected");
          return;
        }

        // Determine new status
        const newStatus = payloadData.status === "on" ? GoogleStatus.ENABLED : GoogleStatus.PAUSED;

        // Create update data for each campaign with only status field
        const updatedCampaigns = selectedCampaigns.map(campaign => ({
          id: campaign.id,
          status: campaign.status,
          adGroups: campaign.adGroups.filter(adGroup =>
            selectedAdGroupIds.includes(adGroup.id)
          ).map(adGroup => ({
            id: adGroup.id,
            status: newStatus
          }))
        }));

        // Call update API
        const responseData = await updateGGCampaign(workspaceCode, adAccountId, {
          [adAccountId]: updatedCampaigns
        });

        if (responseData) {
          console.log('[Action Bar - Ad Groups] Response data:', responseData);
          setShowConfirmTurn("");
          setOpenBulkSection("");

          // Start monitoring the job
          if (responseData?.job_id) {
            console.log('[Action Bar - Ad Groups] Starting job monitoring for job_id:', responseData.job_id);
            startMonitoring(responseData.job_id, workspaceCode, adAccountId, {
              onComplete: (job) => {
                toast.success(
                  `Successfully updated status for ${selectedAdGroupIds.length} ad groups`
                );
                refreshCampaignList();
              },
              onFailed: (job) => {
                toast.error("Failed to update ad groups. Please check the queue for details.");
              }
            });
          } else {
            console.log('[Action Bar - Ad Groups] No job_id in response, showing success immediately');
            toast.success(
              `Successfully updated status for ${selectedAdGroupIds.length} ad groups`
            );
            refreshCampaignList();
          }
        }
      } catch (error) {
        console.error("Error updating ad groups:", error);
        toast.error("Error occurred while updating ad groups");
      }
    }
    else if (type === "campaigns") {
      try {
        // Get selected campaigns
        const selectedCampaigns = campaigns.filter(campaign =>
          selectedCampaignIds.includes(campaign.id)
        );

        if (selectedCampaigns.length === 0) {
          toast.error("No campaigns selected");
          return;
        }

        // Determine new status
        const newStatus = payloadData.status === "on" ? GoogleStatus.ENABLED : GoogleStatus.PAUSED;
        let updatedCampaigns: any[] = [];
        if (action == "change_status") {
          // Create update data for each campaign with only status field
          updatedCampaigns = selectedCampaigns.map(campaign => ({
            id: campaign.id,
            status: newStatus
          }));
        } else if (action == "change_budget") {
          console.log(payloadData);
          updatedCampaigns = payloadData;
        }

        // Call update API
        const responseData = await updateGGCampaign(workspaceCode, adAccountId, {
          [adAccountId]: updatedCampaigns
        });

        if (responseData) {
          console.log('[Action Bar - Campaigns] Response data:', responseData);
          setShowConfirmTurn("");
          setOpenBulkSection("");

          // Start monitoring the job
          if (responseData?.job_id) {
            console.log('[Action Bar - Campaigns] Starting job monitoring for job_id:', responseData.job_id);
            startMonitoring(responseData.job_id, workspaceCode, adAccountId, {
              onComplete: (job) => {
                toast.success(
                  `Successfully updated ${action === "change_status" ? "status" : "budget"} for ${selectedCampaigns.length} campaigns`
                );
                refreshCampaignList();
              },
              onFailed: (job) => {
                toast.error("Failed to update campaigns. Please check the queue for details.");
              }
            });
          } else {
            console.log('[Action Bar - Campaigns] No job_id in response, showing success immediately');
            toast.success(
              `Successfully updated ${action === "change_status" ? "status" : "budget"} for ${selectedCampaigns.length} campaigns`
            );
            refreshCampaignList();
          }
        }
      } catch (error) {
        console.error("Error updating campaigns:", error);
        toast.error("Error occurred while updating campaigns");
      }
    } else {
      console.log("handleUpdateBulkEdit", action, payloadData);
    }
  };


  const handleCreateCampaign = () => {
    router.push(
      `/gg/campaign-creator/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
    );
  };

  const userInfo = keys.userInfo;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;

  const columns = [
    { id: "impressions", label: "Impressions" },
    { id: "clicks", label: "Clicks" },
  ];

  const currentSelectedColumns = (params.get("visible") ?? "").split(",").filter((col) => col !== "");
  const [selectedColumns, setSelectedColumns] = useState(currentSelectedColumns.length > 0 ? currentSelectedColumns : defaultColumns);

  const [openPopupCampaign, setOpenPopupCampaign] = useState(false);

  // if (!userInfo || !adAccounts || !adAccountId) {
  //   return null;
  // }

  const handleColumnToggle = (columnId: string) => {
    // Toggle the column visibility
    const newSelectedColumns = selectedColumns.includes(columnId)
      ? selectedColumns.filter((id) => id !== columnId)
      : [...selectedColumns, columnId];
    console.log("newSelectedColumns", newSelectedColumns);
    setSelectedColumns(newSelectedColumns);

    // Update the URL with the new selected columns
    const url = new URL(window.location.href);
    url.searchParams.set("visible", newSelectedColumns.join(","));
    window.history.pushState({}, "", url.toString());
  };

  /* const handleShowBulkEdit = (num: number) => {
    setOpenBulkSection(num);
  }; */

  return (
    <>
      <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
        <div className="mb-2 flex w-full justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            <Button onClick={handleCreateCampaign}>
              {/* <Button onClick={() => setOpenPopupCampaign(true)}> */}
              <PlusIcon /> Create Campaigns
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant={"outline"} disabled={currentTab == "campaigns" ? selectedCampaignIds.length == 0 : currentTab == "ad-groups" ? selectedAdGroupIds.length == 0 : true}>
                  <Edit2Icon /> Bulk Edit <ChevronDownIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Bulk Edit</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => setShowConfirmTurn("on")}>
                    <PowerIcon />
                    <span>Turn on</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowConfirmTurn("off")}>
                    <PowerOffIcon />
                    <span>Turn off</span>
                  </DropdownMenuItem>
                  {currentTab === "campaigns" && <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setOpenBulkSection("budget")} >
                      <CircleDollarSignIcon />
                      <span>Edit budget & bidding</span>
                    </DropdownMenuItem>
                  </>}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
              {currentTab == "campaigns" ? selectedCampaignIds.length : currentTab == "ad-groups" ? selectedAdGroupIds.length : selectedAdAssetIds.length} of {totalRecords} {totalRecords > 1 ? "rows" : "row"}{" "}
              selected.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <ColumnsIcon />
                  <span className="hidden lg:inline">Customize Columns</span>
                  <span className="lg:hidden">Columns</span>
                  <ChevronDownIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {columns.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={selectedColumns.includes(column.id)}
                    onCheckedChange={() => handleColumnToggle(column.id)}
                  >
                    {column.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {openBulkSection != "" && <BulkEdit
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
          handleUpdateBulkEdit={handleUpdateBulkEdit}
          openBulkSection={openBulkSection}
          setOpenBulkSection={setOpenBulkSection}
          selectedCampaignIds={selectedCampaignIds}
          isLoadingQueue={isLoadingQueue}
          limitBudgetCampaignInput={limitBudgetCampaignInput}
          selectedCampaigns={campaigns.filter((campaign: GoogleCampaignData) => selectedCampaignIds.includes(campaign.id))}
        />}

        <AlertDialog open={showConfirmTurn != ""} /* onOpenChange={(open) => { setShowConfirmTurn(open ? showConfirmTurn : ""); }} */>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Change {currentTab == "campaigns" ? "campaign" : currentTab == "ad-groups" ? "ad group" : "ad asset"} status
              </AlertDialogTitle>
              <AlertDialogDescription>
                You are turning <b className="uppercase">{showConfirmTurn}</b> {currentTab == "campaigns" ? selectedCampaignIds.length : currentTab == "ad-groups" ? selectedAdGroupIds.length : selectedAdAssetIds.length} items
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoadingQueue || isLoadingGGCampaign} onClick={() => setShowConfirmTurn("")}>Cancel</AlertDialogCancel>
              <AlertDialogAction className="w-[90px]" disabled={isLoadingQueue || isLoadingGGCampaign} onClick={() => handleUpdateBulkEdit("change_status", { status: showConfirmTurn })}>
                {(isLoadingQueue || isLoadingGGCampaign) ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Confirm</span>}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </header>
    </>
  );
};
