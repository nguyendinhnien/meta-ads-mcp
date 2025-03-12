"use client";
import { useState, useCallback, useEffect } from "react";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AppConfig, CountryConfig, PageConfig } from "@/lib/types";
import { Check, ChevronsUpDown } from "lucide-react";
import { TagConfig, AssetConfig } from "@/lib/types";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditIcon } from "lucide-react";
import { cn } from "@/lib/utils";

import { GalleryAsset } from "./../asset-library/gallery";
import { Header } from "./../asset-library/header";

export const AssetBrowser = ({
  open,
  setOpen,
  handleAddAd,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  handleAddAd: (asset: AssetConfig) => void;
}) => {
  const [tags, setTags] = useState<TagConfig[]>([]);

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const workspaceCode = params.get("workspaceCode") ?? "";

  const { isLoading: isLoadingTag, isError: isErrorTag, getListTags } = useApiTag();

  const fetchList = useCallback(async () => {
    const fetchTags = async () => {
      const responseData = await getListTags({ workspaceCode });
      const tags = responseData?.tags ?? [];

      setTags(tags);
    };
    fetchTags();
  }, []);

  useEffect(() => {
    fetchList();
  }, []);

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="items-between flex h-full max-w-[425px] flex-col justify-between sm:h-9/10 sm:max-w-9/10"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Asset Browser</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grow">
          <Header tags={tags} isBrowser />
          <GalleryAsset tags={tags} setTags={setTags} handleAddAd={handleAddAd} isBrowser />
        </div>
        {/* <DialogFooter>
          <Button>Save changes</Button>
        </DialogFooter> */}
      </DialogContent>
    </Dialog>
  );
};
