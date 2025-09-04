"use client";

import { EllipsisIcon, PencilIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Image from "next/image";
import HoverZoomImage from "@/components/custom/hover-zoom-image";

import { ButtonUpdateAd } from "./update-ad";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { Switch } from "@/components/ui/switch";

export const Ad = ({
  ad,
  indx3,
  handleRemoveAd,
  handleUpdateAd,
}: {
  ad: any;
  indx3: number;
  handleRemoveAd: (indx3: number) => void;
  handleUpdateAd: (indx3: number, ad: any) => void;
}) => {
  const handleRemove = () => {
    handleRemoveAd(indx3);
  };

  const handleData = (ad: any) => {
    handleUpdateAd(indx3, ad);
  };

  const [open, setOpen] = useState(false);

  const handleChangeAdStatus = (active: boolean) => {
    const newAd = {
      ...ad,
      status: active ? "ACTIVE" : "PAUSED"
    };
    handleUpdateAd(indx3, newAd);
  };


  return (
    <div
      className={cn(
        "group relative",
        // ad.zps_action == "delete_ad" ? "pointer-events-none line-through opacity-50" : "",
        ad.status == "PAUSED" ? "opacity-50" : "",

      )}
    >
      <div className="flex items-center gap-2">
        <HoverZoomImage
          width={30}
          height={30}
          src={ad?.creative?.image_url || ad?.creative?.thumbnail_url || ''}
          alt={ad?.name || 'Ad image'}
        />
        {/* <Image
          className="rounded-md"
          src={ad.creative.thumbnail_url}
          alt={ad.name}
          width={30}
          height={30}
          priority
        /> */}
        <small>{ad.name}</small>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="invisible absolute top-0 right-0 z-999 bg-white group-hover:visible"
          >
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-36">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setOpen(true)}>
              <PencilIcon />
              <span>Edit</span>
            </DropdownMenuItem>

            {/* <DropdownMenuItem>
              <PencilIcon />
              <span>Edit</span>
            </DropdownMenuItem> */}
            {/* <DropdownMenuItem disabled={ad.id} className="text-red-700" onClick={handleRemove}>
              <TrashIcon />
              <span>Remove</span>
            </DropdownMenuItem> */}
            {<DropdownMenuItem disabled={!ad?.id} onClick={handleRemove}>
              <Switch checked={ad.status == "ACTIVE"} onCheckedChange={(checked) => handleChangeAdStatus(checked)} /> {ad.status}
            </DropdownMenuItem>}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <ButtonUpdateAd ad={ad} handleData={handleData} open={open} setOpen={setOpen} />
    </div>
  );
};
