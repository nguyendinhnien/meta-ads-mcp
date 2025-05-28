import { useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontalIcon, TrashIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const CampaignButtons = ({
  indx,
  campaign,
  action,
  handleRemoveCampaign,
  handleAddAdset,
  handleCopyCampaign,
  totalCampaigns,
}: {
  indx: number;
  campaign: any;
  action: "copy" | "create" | "edit";
  handleRemoveCampaign: (indx: number) => void;
  handleAddAdset: (indx: number) => void;
  handleCopyCampaign: (campaign: any) => void;
  totalCampaigns: number;
}) => {
  const [open, setOpen] = useState(false);

  const allowDelete = totalCampaigns > 1 || action == "copy";

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm">
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[150px]">
        <DropdownMenuGroup>
          {action !== "edit" && (
            <DropdownMenuItem
              onClick={() => handleCopyCampaign(campaign)}
              disabled={!campaign.storeAppInfo || !campaign.pageInfo}
            >
              <CopyIcon />
              Duplicate
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onClick={() => handleAddAdset(indx)}>
            <TrashIcon />
            Add Adset
          </DropdownMenuItem>
          {campaign.zps_action == "create_campaign" && (
            <DropdownMenuItem
              disabled={!allowDelete}
              className={cn(!allowDelete ? "opacity-50" : "text-red-600")}
              onClick={() => handleRemoveCampaign(indx)}
            >
              <TrashIcon className={cn(!allowDelete ? "" : "text-red-600")} />
              Remove
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
