"use client";
import { useState } from "react";

import { PlusIcon, Edit2Icon, ColumnsIcon, ChevronDownIcon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { Button } from "@/components/ui/button";

import { addDays } from "date-fns";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation"; // For Client

export const ActionBar = ({
  totalRecords,
  totalChecked,
  defaultColumns,
}: {
  totalRecords: number;
  totalChecked: number;
  defaultColumns: string[];
}) => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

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
    { id: "dailyBudget", label: "Daily Budget" },
    { id: "reach", label: "Reach" },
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

  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="mb-2 flex w-full justify-between gap-2 px-4">
        <div className="flex items-center gap-2">
          <Button onClick={handleCreateCampaign}>
            <PlusIcon /> Create Campaign
          </Button>
          <Button onClick={handleCreateCampaign} variant={"outline"} disabled={totalChecked == 0}>
            <Edit2Icon /> Bulk Edit
          </Button>
          <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
            {totalChecked ? totalChecked : 0} of {totalRecords} {totalRecords > 1 ? "rows" : "row"}{" "}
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
    </header>
  );
};
