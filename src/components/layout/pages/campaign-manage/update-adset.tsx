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
import { SettingsIcon, EditIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export const ButtonUpdateAdset = ({
  adset,
  handleData,
  action,
  openDialogEdit,
  setOpenDialogEdit,
  budgetType,
}: {
  adset: any;
  handleData: (adset: any) => void;
  action: "copy" | "create" | "edit";
  openDialogEdit: boolean;
  setOpenDialogEdit: (open: boolean) => void;
  budgetType: "campaign" | "adset";
}) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(adset.name);
  const [deepLink, setDeepLink] = useState(adset.deep_link);
  const [viewAdset, setViewAdset] = useState(adset);

  const handleUpdate = () => {
    const viewAdset = updateViewAdset();

    handleData(viewAdset);
    setOpenDialogEdit(false);
  };

  const updateViewAdset = () => {
    const dataUpdate = {
      name,
      deep_link: deepLink,
      ...(budgetType == "adset" ? { daily_budget: viewAdset.daily_budget } : {}),
    };
    setViewAdset(dataUpdate);

    return dataUpdate;
  };

  return (
    <Dialog open={openDialogEdit} onOpenChange={setOpenDialogEdit}>
      <DialogTrigger asChild>
        {/* <DropdownMenuItem>
          <EditIcon />
          Edit
        </DropdownMenuItem> */}
        {/* <Button variant="ghost" size="sm">
          <SettingsIcon />
        </Button> */}
      </DialogTrigger>
      <DialogContent
        className="max-w-[425px] sm:max-w-[425px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Adset Settings</DialogTitle>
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
          {action != "edit" && (
            <div className="grid grid-cols-3 items-center gap-4">
              <Label htmlFor="deepLink" className="text-right">
                Deep link
              </Label>
              <Input
                id="deepLink"
                defaultValue={viewAdset.deep_link}
                className="col-span-2"
                onChange={(e) => setDeepLink(e.target.value)}
              />
            </div>
          )}
          {budgetType == "adset" && (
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
          )}
        </div>
        <DialogFooter>
          <Button onClick={handleUpdate}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
