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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  limitBudgetAdsetInput,
}: {
  adset: any;
  handleData: (adset: any) => void;
  action: "copy" | "create" | "edit";
  openDialogEdit: boolean;
  setOpenDialogEdit: (open: boolean) => void;
  budgetType: "campaign" | "adset";
  limitBudgetAdsetInput: number;
}) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(adset.name);
  const [deepLink, setDeepLink] = useState(adset.deep_link);
  const [viewAdset, setViewAdset] = useState(adset);

  const handleUpdate = () => {
    const viewAdset = updateViewAdset();
    console.log(viewAdset);
    handleData(viewAdset);
    setOpenDialogEdit(false);
  };

  const updateViewAdset = () => {
    const dataUpdate = {
      name,
      deep_link: deepLink,
      optimization_goal: viewAdset.optimization_goal,
      ...(budgetType === "adset" ? { daily_budget: viewAdset.daily_budget } : {}),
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
          <DialogTitle>Adset</DialogTitle>
          <DialogDescription>
            {/* Make changes to your adset here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-3 items-center gap-2">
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
          {/* <div className="grid grid-cols-3 items-center gap-2">
            <Label htmlFor="optimization_goal" className="text-right">
              Performance goal
            </Label>
            {!viewAdset.id ? (
              <Tabs defaultValue={viewAdset.optimization_goal ?? "APP_INSTALLS"} onValueChange={(value) => setViewAdset({ ...viewAdset, optimization_goal: value })} className="col-span-2 w-full">
                <TabsList className="">
                  <TabsTrigger disabled value="APP_INSTALLS">MAI</TabsTrigger>
                  <TabsTrigger disabled value="OFFSITE_CONVERSIONS">AEO</TabsTrigger>
                  <TabsTrigger disabled value="VALUE">VO</TabsTrigger>
                </TabsList>
                <TabsContent value="APP_INSTALLS" className="text-sm">
                  Mobile App Installs
                </TabsContent>
                <TabsContent value="OFFSITE_CONVERSIONS" className="text-sm">App Event Optimization</TabsContent>
                <TabsContent value="VALUE" className="text-sm">Value Optimization</TabsContent>
              </Tabs>) : (
              <Input
                id="optimization_goal"
                defaultValue={viewAdset.optimization_goal}
                className="col-span-2"
                disabled
              />
            )}
          </div> */}
          {action != "edit" && (
            <div className="grid grid-cols-3 items-center gap-2">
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
          {budgetType === "adset" && (
            <div className="grid grid-cols-3 items-center gap-2">
              <Label htmlFor="daily_budget" className="text-right">
                Daily Budget ($){" "}
              </Label>
              <Input
                type="number"
                id="daily_budget"
                value={viewAdset.daily_budget != null ? viewAdset.daily_budget / 100 : 0} // Cent to USD
                onChange={(e) => {

                  // Remove all non-digit characters except commas
                  const raw = e.target.value.replace(/,/g, "");
                  let num = parseFloat(raw) * 100;
                  if (num > limitBudgetAdsetInput) {
                    num = limitBudgetAdsetInput;
                  }

                  setViewAdset({
                    ...viewAdset,
                    daily_budget: num, // USD to Cents
                  })
                }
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
