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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SettingsIcon } from "lucide-react";

export const DialogSaveAsAdset = ({
  adset,
  handleSaveAs,
  openDialogSaveAs,
  setOpenDialogSaveAs,
}: {
  adset: any;
  handleSaveAs: (adset: any) => void;
  openDialogSaveAs: boolean;
  setOpenDialogSaveAs: (open: boolean) => void;
}) => {
  const [name, setName] = useState(adset.name);
  const [deepLink, setDeepLink] = useState(adset.deep_link);
  const [viewAdset, setViewAdset] = useState(adset);

  console.log(adset);

  const handleUpdate = () => {
    const viewAdset = updateViewAdset();

    // handleSaveAs(viewAdset);
    setOpenDialogSaveAs(false);
  };

  const updateViewAdset = () => {
    const dataUpdate = {
      name,
      deep_link: deepLink,
      daily_budget: viewAdset.daily_budget,
    };
    setViewAdset(dataUpdate);

    return dataUpdate;
  };

  return (
    <Dialog open={openDialogSaveAs} onOpenChange={setOpenDialogSaveAs}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[525px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Adset - Save as</DialogTitle>
          <DialogDescription>
            {/* Make changes to your adset here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor="adset_name" className="text-right">
              Adset Name
            </Label>
            <Input
              id="name"
              defaultValue={viewAdset.name}
              className="col-span-2"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <Label htmlFor="daily_budget" className="text-right">
              Daily Budget ($){" "}
            </Label>
            <Input
              type="number"
              id="daily_budget"
              defaultValue={viewAdset.daily_budget / 100}
              onChange={(e) =>
                setViewAdset({
                  ...viewAdset,
                  daily_budget: parseFloat(e.target.value) * 100,
                })
              }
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
