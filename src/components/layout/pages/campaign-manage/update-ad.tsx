import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { PencilIcon } from "lucide-react";

export const ButtonUpdateAd = ({
  ad,
  handleData,
  open,
  setOpen,
}: {
  ad: any;
  handleData: (ad: any) => void;
  open: boolean;
  setOpen: (val: boolean) => void;
}) => {
  const [name, setName] = useState(ad.name);
  const [viewAd, setViewAd] = useState(ad);

  const handleUpdate = () => {
    const viewAd = updateViewAd();

    handleData(viewAd);
    setOpen(false);
  };

  const updateViewAd = () => {
    const newAd = {
      ...viewAd,
      name,
    };
    setViewAd(newAd);

    return newAd;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[425px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Ad Settings</DialogTitle>
          <DialogDescription>
            {/* Make changes to your ad here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor="ad_name" className="text-right">
              Ad Name
            </Label>
            <Input
              id="name"
              defaultValue={viewAd.name}
              className="col-span-2"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleUpdate}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
