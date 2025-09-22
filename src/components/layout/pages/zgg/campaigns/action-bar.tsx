"use client";
import { useState, useEffect } from "react";

import { PlusIcon, Edit2Icon, ColumnsIcon, ChevronDownIcon, CircleDollarSignIcon, ALargeSmallIcon, PowerIcon, PowerOffIcon, Loader2Icon, EyeIcon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { PopupCampaign } from '@/components/layout/pages/zgg/popup-campaign/popup-create';
// import { CampaignCreator } from '@/components/layout/pages/zgg/campaign-creator/home';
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

// import { BulkEdit } from "./bulk-edit";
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

export const ActionBar = ({
  totalRecords,
  defaultColumns,
  // handleUpdateBulkEdit,
  // openBulkSection,
  // setOpenBulkSection,
  // showConfirmTurn,
  // setShowConfirmTurn,
  selectedCampaignIds,
  refreshCampaignList,
  campaigns,
}: {
  totalRecords: number;
  defaultColumns: string[];
  // handleUpdateBulkEdit: (action: string, data: any) => void;
  // openBulkSection: number;
  // setOpenBulkSection: (section: number) => void;
  // showConfirmTurn: string;
  // setShowConfirmTurn: (action: string) => void;
  selectedCampaignIds: string[];
  refreshCampaignList: () => void;
    campaigns: GoogleCampaignData[];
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
  const { isLoading: isLoadingQueue, doCreateQueueBulkFacebook } = useApiQueue();
  const { updateGGCampaign, isLoading: isLoadingGGCampaign } = useApiGGCampaign();

  const handleUpdateBulkEdit = async (type: string, action: string, payloadData: any) => {
    if (type === "campaign" && action === "change_status") {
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

        // Create update data for each campaign with only status field
        const updatedCampaigns = selectedCampaigns.map(campaign => ({
          id: campaign.id,
          status: newStatus
        }));

        // Call update API
        const responseData = await updateGGCampaign({
          [adAccountId]: updatedCampaigns
        });

        if (responseData) {
          toast.success(
            `Successfully updated status for ${selectedCampaigns.length} campaigns`
          );
          setShowConfirmTurn("");
          setOpenBulkSection("");
          refreshCampaignList();
        }
      } catch (error) {
        console.error("Error updating campaigns:", error);
        toast.error("Error occurred while updating campaigns");
      }
    } else {
      console.log("handleUpdateBulkEdit", type, action, payloadData);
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
    { id: "dailyBudget", label: "Daily Budget" },
    { id: "bidding", label: "Bidding" },
    { id: "install", label: "Install" },
  ];

  const [selectedColumns, setSelectedColumns] = useState(defaultColumns);

  const [openPopupCampaign, setOpenPopupCampaign] = useState(false);

  // if (!userInfo || !adAccounts || !adAccountId) {
  //   return null;
  // }

  const handleColumnToggle = (columnId: string) => {
    // Toggle the column visibility
    const newSelectedColumns = selectedColumns.includes(columnId)
      ? selectedColumns.filter((id) => id !== columnId)
      : [...selectedColumns, columnId];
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
                <Button variant={"outline"} disabled={selectedCampaignIds.length == 0}>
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
                  <DropdownMenuSeparator />
                  {/* <DropdownMenuItem onClick={() => setOpenBulkSection("name")} >
                    <ALargeSmallIcon />
                    <span>Name</span>
                  </DropdownMenuItem> */}
                  <DropdownMenuItem onClick={() => setOpenBulkSection("budget")} >
                    <CircleDollarSignIcon />
                    <span>Campaign budget</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
              {selectedCampaignIds.length} of {totalRecords} {totalRecords > 1 ? "rows" : "row"}{" "}
              selected.
            </div>
          </div>
          {/* <div className="flex items-center gap-2">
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
          </div> */}
        </div>
        {/* {openBulkSection != "" && <BulkEdit
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
          handleUpdateBulkEdit={handleUpdateBulkEdit}
          openBulkSection={openBulkSection}
          setOpenBulkSection={setOpenBulkSection}
          selectedCampaignIds={selectedCampaignIds}
          isLoadingQueue={isLoadingQueue}
          limitBudgetCampaignInput={limitBudgetCampaignInput}
        />} */}

        <AlertDialog open={showConfirmTurn != ""} /* onOpenChange={(open) => { setShowConfirmTurn(open ? showConfirmTurn : ""); }} */>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Change campaign status
              </AlertDialogTitle>
              <AlertDialogDescription>
                You are turning <b className="uppercase">{showConfirmTurn}</b> {selectedCampaignIds.length} items
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoadingQueue || isLoadingGGCampaign} onClick={() => setShowConfirmTurn("")}>Cancel</AlertDialogCancel>
              <AlertDialogAction className="w-[90px]" disabled={isLoadingQueue || isLoadingGGCampaign} onClick={() => handleUpdateBulkEdit("campaign", "change_status", { status: showConfirmTurn })}>
                {(isLoadingQueue || isLoadingGGCampaign) ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Confirm</span>}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </header>
    </>
  );
};
