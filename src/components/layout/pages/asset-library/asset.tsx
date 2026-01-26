"use client";

import { AssetConfig, TagConfig } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState } from "react";

import { CheckIcon, MoreHorizontalIcon, TagsIcon, EditIcon, TrashIcon, CircleCheckBigIcon, ImageIcon, VideoIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch"
import { FeaturesConst } from "@/constants/build-config";


interface AssetComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  asset: AssetConfig;
  tags: TagConfig[];
  handleOpenEditCreativeModal: (asset: AssetConfig) => void;
  handleRemove: (asset: AssetConfig) => void;
  handleApplyChangeShared: (asset: AssetConfig) => void;
  handleApplyTag: (asset: AssetConfig, tag: TagConfig) => void;
  handleOpenCreateTagModal: (asset: AssetConfig) => void;
  handleAddAd?: (asset: AssetConfig) => void;
  handleSelectAd?: (asset: AssetConfig) => void;
  assetSelect?: (asset: AssetConfig, isSelected: boolean) => void;
  selected?: boolean;
  asset_selected?: boolean;
  view?: string;
  assetsSelected?: AssetConfig[];
  assetCodes?: string[];
  isBrowser?: boolean;
}

export function AssetComponent({
  asset,
  className,
  tags,
  handleOpenEditCreativeModal,
  handleRemove,
  handleApplyChangeShared,
  handleApplyTag,
  handleOpenCreateTagModal,
  handleAddAd,
  assetSelect,
  selected,
  asset_selected,
  view,
  assetsSelected,
  handleSelectAd,
  assetCodes = [],
  isBrowser,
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
  const [open, setOpen] = useState(false);
  const [test_select, setTestSelect] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleTag = (asset: AssetConfig, tag: TagConfig) => {
    // setOpen(false);
    handleApplyTag(asset, tag);
  };
  const handleChangeShared = (asset: AssetConfig, isShared: boolean) => {
    // setOpen(false);
    const formattedAsset = {
      ...asset,
      isShared: isShared,
    };
    handleApplyChangeShared(formattedAsset);
  };

  const handleClick = (
    e: React.MouseEvent<HTMLAnchorElement, MouseEvent>,
    asset: AssetConfig
  ) => {
    e.preventDefault();
    // Nếu giữ Ctrl thì gọi assetSelect
    if (e.ctrlKey && assetSelect) {
      // asset_selected = !asset_selected;
      setTestSelect(!test_select);
      assetSelect(asset, !test_select);
      return;
    }
    if (handleAddAd && handleSelectAd) {
      // handleAddAd(asset);
      handleSelectAd(asset);

    } else {
      handleOpenEditCreativeModal(asset);
    }
  };

  const { creativePlacements } = asset;

  const cnPlacement = (placement: string) => {
    switch (placement) {
      case "1:1":
        return "absolute right-30 bottom-2 h-[50px] w-[50px] rounded bg-gray-200 border shadow";
      case "9:16":
        return "absolute right-16 bottom-2 h-[100px] w-[50px] rounded bg-gray-200 border shadow";
      case "1.91:1":
        return "absolute right-2 bottom-2 h-[30px] w-[50px] rounded bg-gray-200 border shadow";
      default:
        return "absolute right-2 bottom-2 h-[50px] w-[50px] rounded bg-gray-200";
    }
  };

  const thumbImage = (asset.assetType == "image" && asset.thumbPathFull) ? asset.thumbPathFull : asset.videoThumbnailPathFull;

  return (
    <div className={cn("h-full space-y-3", className)} {...props} >
      <div
        className="mb-0 relative flex min-h-[130px] flex-col overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm transition-all hover:shadow-md"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <a
          className={cn(
            "grow",
            asset.status != "done" && "blur-xs pointer-events-none",
            // selected && "border-5 border-blue-500",
          )}
          href="#"
          onClick={(e) => handleClick(e, asset)}
          style={{
            backgroundImage: `url(${thumbImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center center",
          }}
        >
          {asset.assetType == "video" && (
            <div className="absolute bottom-2 left-2 rounded-full border bg-white p-1 opacity-80">
              <VideoIcon />
            </div>
          )}

          {asset.assetType == "image" ? (
            <div className="h-full w-full bg-red-200">
              {/* <Image
                src={asset.filePathFull}
                alt={asset.assetName}
                width={width}
                height={height}
                className={cn(
                  "h-auto w-auto object-cover transition-all hover:scale-105",
                  aspectRatio === "portrait" ? "aspect-[3/4]" : "aspect-square",
                  asset.status != "done" && "blur-xs",
                )}
              /> */}
            </div>
          ) : (
            <div className={`flex h-[130px] w-full items-center justify-center`}>
              {/* <Image
                src={asset.videoThumbnailPathFull || "/assets/images/video_thumb.jpg"}
                alt={"Video"}
                width={width}
                height={height}
                className={cn(
                  "h-auto w-auto object-cover transition-all hover:scale-105",
                  aspectRatio === "portrait" ? "aspect-[3/4]" : "aspect-square",
                  asset.status != "done" && "blur-xs",
                )}
              /> */}
              {/* <video
                  controls
                  className="h-full w-full object-contain"
                  src={asset?.filePathFull}
                ></video> */}
            </div>
          )}
        </a>
        {assetsSelected && assetsSelected?.find((as: AssetConfig) => asset.assetCode == as.assetCode) && (
          <div className="absolute top-2 right-2 rounded-full border bg-white p-1 text-blue-500">
            <CircleCheckBigIcon />
          </div>
        )}
        {FeaturesConst.libraryShared && view == 'personal' && assetCodes.length == 0 && !isBrowser && <div className="absolute bottom-2 right-2 rounded-xl bg-white/30 p-1 h-[30px]">
          <Switch checked={asset.isShared} onCheckedChange={(checked) => handleChangeShared(asset, checked)} />
        </div>}
        {assetCodes.length == 0 && !isBrowser && (
          <div className="absolute top-2 left-2 z-10">
            <input
              type="checkbox"
              checked={test_select}
              onChange={(e) => { if (assetSelect) assetSelect(asset, e.target.checked); setTestSelect(!test_select); }} // bạn phải tự tạo hàm này
              className="h-4 w-4 accent-blue-500"
            />
          </div>
        )}
        {false && creativePlacements.map((placement) => (
          <div
            key={placement.placement}
            className={cn(
              cnPlacement(placement.placement),
              "pointer-events-none",
              asset.status != "done" && "blur-xs",
            )}
          >
            {placement.fileType === "video" ? (
              <div className="flex h-full w-full items-center justify-center bg-gray-200">
                {/* <video
                  controls
                  className="h-full w-full object-contain"
                  src={placement?.filePathFull}
                ></video> */}
                <img
                  src={placement?.videoThumbnailPathFull || "/assets/images/video_thumb.jpg"}
                  alt="Square format preview"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <img
                src={placement.filePathFull || "/assets/images/placeholder.jpg"}
                alt="Square format preview"
                className="h-full w-full object-contain"
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 text-sm">
        {/* <h3 className="truncate leading-none font-medium">{asset.imageSize}</h3> */}

        <div className="flex items-center gap-2">
          {asset.tags && // limit to 1 tags
            asset.tags.slice(0, 1).map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
        </div>
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px]">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => handleOpenEditCreativeModal(asset)}>
                <EditIcon />
                Edit Asset
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleOpenCreateTagModal(asset)}>
                <TagsIcon />
                Create+apply tag
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <TagsIcon className="mr-1 w-5" />
                  Apply tag
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="p-0">
                  <Command>
                    <CommandInput placeholder="Filter tag..." autoFocus={true} />
                    <CommandList>
                      <CommandEmpty>No tag found.</CommandEmpty>
                      <CommandGroup>
                        {tags.map((tag) => (
                          <CommandItem
                            key={tag.tag}
                            value={tag.tag}
                            onSelect={() => handleTag(asset, tag)}
                          >
                            {tag.tag}
                            <CheckIcon
                              className={cn(
                                "ml-auto",
                                asset.tags.includes(tag.tag) ? "opacity-100" : "opacity-0",
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600" onClick={() => handleRemove(asset)}>
                <TrashIcon />
                Delete
                {/* <DropdownMenuShortcut>⌘⌫</DropdownMenuShortcut> */}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
