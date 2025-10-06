"use client";
import { useState, useCallback, useEffect } from "react";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TagConfig, AssetConfig } from "@/lib/types";
import { useSearchParams } from "next/navigation";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

import { GalleryAsset } from "../asset-library/gallery";
import { CampaignCard } from "./ai-modal/campaign-card";

export const AiModal = ({
  open,
  setOpen,
  selectedCampaigns,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedCampaigns: { id: string, name: string }[];
}) => {

  const [days, setDays] = useState(30);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="items-between flex h-full max-w-[425px] flex-col justify-between sm:h-9/10 sm:max-w-9/10 overflow-auto"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>AI Campaign Performance Analyzer ({selectedCampaigns.length} campaigns)</DialogTitle>
          <div><Tabs defaultValue={days.toString()} onValueChange={(value) => setDays(parseInt(value))} className="mt-4">
            <TabsList>
              <TabsTrigger value="7">7 days</TabsTrigger>
              <TabsTrigger value="14">14 days</TabsTrigger>
              <TabsTrigger value="30">30 days</TabsTrigger>
              <TabsTrigger value="60">60 days</TabsTrigger>
              <TabsTrigger value="90">90 days</TabsTrigger>
            </TabsList>
          </Tabs></div>
        </DialogHeader>
        <div className="grow">
          <main className="flex-grow overflow-y-auto space-y-6 ">
            {selectedCampaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} days={days} />
            ))}
          </main>
        </div>
        {/* <DialogFooter>
          <Button>Save changes</Button>
        </DialogFooter> */}
      </DialogContent>
    </Dialog>
  );
};
