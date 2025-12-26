"use client";
import { useState, useEffect } from "react";

import { PlusIcon, Edit2Icon, ColumnsIcon, ChevronDownIcon, CircleDollarSignIcon, ALargeSmallIcon, PowerIcon, PowerOffIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger, DropdownMenuCheckboxItem
} from "@/components/ui/dropdown-menu"

import { useApiQueue } from "@/lib/hooks/use-api-queue";

import { BulkEdit } from "./bulk-edit";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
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
  selectedCampaignIds
}: {
  totalRecords: number;
  defaultColumns: string[];
  // handleUpdateBulkEdit: (action: string, data: any) => void;
  // openBulkSection: number;
  // setOpenBulkSection: (section: number) => void;
  // showConfirmTurn: string;
  // setShowConfirmTurn: (action: string) => void;
  selectedCampaignIds: string[];
}) => {
  const { keys } = useKeys();

  const limits = keys?.limits;
  const limitBudgetCampaignInput = (Number(limits?.find(l => l.code === 'campaign_budget')?.maxValue) ?? 20000) / 100;

  const router = useRouter();
  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const [openBulkSection, setOpenBulkSection] = useState<string>("");
  const [showConfirmTurn, setShowConfirmTurn] = useState<string>("");
  const { isLoading: isLoadingQueue, doCreateQueueBulkFacebook } = useApiQueue();

  const handleUpdateBulkEdit = async (type: string, action: string, payloadData: any) => {

    const payload = { ...payloadData, ids: selectedCampaignIds };

    // Update Queue turn on/off campaign
    const res = await doCreateQueueBulkFacebook({
      workspaceCode,
      adAccountId,
      type,
      action,
      payload,
    });
    if (res.result === "success") {

      if (res.stats.total) {
        toast.success(
          res.stats.total + " queues created successfully." + (res.allowAutoApprove ? " Auto-approved" : " Waiting for approval (" + res.finalApproveRole + ")"),
        );
      } else if (res.stats.is_qc) {
        toast.success("QC - Update successfully");

        const url = new URL(window.location.href);
        url.searchParams.set("rand", Math.random().toString());
        window.history.pushState({}, "", url.toString());
      } else {
        toast.error("No queues created. Please check your selection.");
      }
      setShowConfirmTurn("");
      setOpenBulkSection("");
    }
  };


  const handleCreateCampaign = () => {
    router.push(
      `/fb/campaign-manage/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
    );
  };

  const userInfo = keys.userInfo;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;

  const columns = [
    { id: "status", label: "Status" },
    { id: "totalDailyBudget", label: "Daily Budget" },
    { id: "installs", label: "Installs" },
    { id: "cpi", label: "CPI" },
    { id: "spend", label: "Spend" },
    { id: "reach", label: "Reach" },
    { id: "impressions", label: "Impressions" },
    { id: "clicks", label: "Clicks" },
    { id: "cpm", label: "CPM" },
    { id: "ctr", label: "CTR" },
    { id: "cti", label: "CTI" },
  ];

  const [selectedColumns, setSelectedColumns] = useState(defaultColumns);

  if (!userInfo || !adAccounts || !adAccountId) {
    return null;
  }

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
              <PlusIcon /> Create Campaign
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
                  {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                    <DropdownMenuItem onClick={() => setShowConfirmTurn("on-qc")}>
                      <PowerIcon />
                      <span>Turn on (QC)</span>
                    </DropdownMenuItem>)}


                  <DropdownMenuItem onClick={() => setShowConfirmTurn("on")}>
                    <PowerIcon />
                    <span>Turn on</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowConfirmTurn("off")}>
                    <PowerOffIcon />
                    <span>Turn off</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setOpenBulkSection("name")} >
                    <ALargeSmallIcon />
                    <span>Name</span>
                  </DropdownMenuItem>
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
          <div className="flex items-center gap-2">
            <DropdownMenu modal={false}>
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
                    onCheckedChange={() => {
                      handleColumnToggle(column.id);
                    }}
                    onSelect={(e) => e.preventDefault()}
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
        />}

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
              <AlertDialogCancel disabled={isLoadingQueue} onClick={() => setShowConfirmTurn("")}>Cancel</AlertDialogCancel>
              <AlertDialogAction className="w-[90px]" disabled={isLoadingQueue} onClick={() => handleUpdateBulkEdit("campaign", "change_status", { status: showConfirmTurn })}>
                {isLoadingQueue ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Confirm</span>}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </header>
    </>
  );
};
