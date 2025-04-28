"use client";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Label } from "@/components/ui/label";

interface EditCampaignProps {
  campaignIndex: number;
  setCampaignIndex: (index: number) => void;
  campaign: any;
  handleUpdateCampaign: (updatedCampaign: any) => void;
}

export const EditCampaign = ({
  campaignIndex,
  setCampaignIndex,
  campaign,
  handleUpdateCampaign,
}: EditCampaignProps) => {


  const [note, setNote] = useState(campaign?.nameObj?.note ?? "");

  const handleUpdate = () => {
    handleUpdateCampaign({
      customName: note,
    });
    setCampaignIndex(-1);
  };

  return (
    <Dialog open={campaignIndex > -1} onOpenChange={(open) => {
      setCampaignIndex(open ? campaignIndex : -1);
    }}>
      <DialogContent className="max-w-[425px] sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>Edit Campaign</DialogTitle>
          <DialogDescription>
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="note" className="text-right">
              Custom Name
            </Label>
            <Input
              id="note"
              defaultValue={note}
              className="col-span-2"
              onChange={(e) => setNote(e.target.value)}
            />

          </div>

        </div>
        <DialogFooter>
          <Button onClick={handleUpdate}>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
