"use client";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

import { Badge } from "@/components/ui/badge";
import { PlusCircle } from "lucide-react";
import { AssetConfig } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useState } from "react";
import Image from "next/image";

interface AssetComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  asset: AssetConfig;
  aspectRatio?: "portrait" | "square";
  tags: string[];
  width?: number;
  height?: number;
  handleOpenEditCreativeModal: (
    e: React.MouseEvent<HTMLAnchorElement, MouseEvent>,
    asset: AssetConfig,
  ) => void;
  handleRemove: (asset: AssetConfig) => void;
}

export function AssetComponent({
  asset,
  aspectRatio = "portrait",
  width,
  height,
  className,
  tags,
  handleOpenEditCreativeModal,
  handleRemove,
  ...props
}: AssetComponentProps) {
  /* const handleOpenEditCreativeModal = (
    e: React.MouseEvent<HTMLAnchorElement, MouseEvent>,
    asset: AssetConfig,
  ) => {
    e.preventDefault();
    console.log("asset", asset);
  };
 */
  return (
    <div className={cn("h-full space-y-3", className)} {...props}>
      <ContextMenu>
        <ContextMenuTrigger>
          <div className="overflow-hidden rounded-lg border border-gray-300">
            {/* <a className="shrink-0" href={asset.filePathFull} data-fancybox="gallery"></a> */}
            <a className="shrink-0" href="#" onClick={(e) => handleOpenEditCreativeModal(e, asset)}>
              {asset.assetType == "image" ? (
                <Image
                  src={asset.filePathFull}
                  alt={asset.assetName}
                  width={width}
                  height={height}
                  className={cn(
                    "h-auto w-auto object-cover transition-all hover:scale-105",
                    aspectRatio === "portrait" ? "aspect-[3/4]" : "aspect-square",
                  )}
                />
              ) : (
                <div className={`flex h-[170px] w-full items-center justify-center bg-gray-200`}>
                  <video
                    controls
                    className="h-full w-full object-contain"
                    src={asset?.filePathFull}
                  ></video>
                </div>
              )}
            </a>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-40">
          <ContextMenuSub>
            <ContextMenuSubTrigger>Add to Tag</ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-48">
              <ContextMenuItem>
                <PlusCircle className="mr-2 h-4 w-4" />
                New Tag
              </ContextMenuItem>
              <ContextMenuSeparator />
              {tags.map((tag) => (
                <ContextMenuItem key={tag}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    className="mr-2 h-4 w-4"
                    viewBox="0 0 24 24"
                  >
                    <path d="M21 15V6M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 12H3M16 6H3M12 18H3" />
                  </svg>
                  {tag}
                </ContextMenuItem>
              ))}
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => handleRemove(asset)}>Remove</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm">
        <h3 className="truncate leading-none font-medium">{asset.imageSize}</h3>
        <p className="mt-1">
          <Badge variant="outline">pusoy</Badge>
        </p>
      </div>
    </div>
  );
}
