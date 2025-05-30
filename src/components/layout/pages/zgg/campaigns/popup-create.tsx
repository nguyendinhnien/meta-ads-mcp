import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, PageConfig } from "@/lib/types";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const PopupCreateCampaign = ({
  open,
  action,
  setOpen,
}: {
  open: boolean,
  action: string,
  setOpen: (open: boolean) => void;
}) => {

  const [fullCampaignName, setFullCampaignName] = useState("");
  const [dailyBudget, setDailyBudget] = useState("");
  const [allowSave, setAllowSave] = useState(true);


  const handleChangeName = (e: any) => {
    const n = e.target.value;
    setFullCampaignName(n);
    const nameParts = n.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);
    if (nameFormatted.country == "") {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    }
  };

  const handleChangeDailyBudget = (e: any) => {

  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Campaign</DialogTitle>
          <DialogDescription>
            {/* {totalBudgetText} */}
            Create new Google Ads campaign here.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="campaign_name" className="text-left">
              Campaign Name
            </Label>
            <Input
              disabled={action !== "create"}
              id="name"
              value={fullCampaignName}
              className="col-span-3"
              onChange={handleChangeName}
            />
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="daily_budget" className="text-left">
              Daily budget
            </Label>
            <Input
              id="daily_budget"
              value={dailyBudget}
              className="col-span-3"
              onChange={handleChangeDailyBudget}
            />
          </div>

          <Separator className="my-2" />

          {/* <div className="flex w-full flex-col items-center justify-center">
            <Card>
              <CardHeader>
                <CardTitle>Budget Strategy</CardTitle>
                <CardDescription>
                  {action == "edit" && (
                    <p className="text-sm text-gray-600">
                      Note: You cannot change Budget Strategy on UA-Booster, because Facebook limits
                      each change within a 2-hour window. You could update in Facebook Ads Manager.
                    </p>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <RadioGroup
                  value={campaignStrategy}
                  onValueChange={handleOnOff}
                  className="space-y-4"
                >
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="on" id="campaignBudgetOn" disabled={action == "edit"} />
                    <div className="grid gap-1.5">
                      <Label htmlFor="campaignBudgetOn" className="font-semibold">
                        Campaign Budget
                      </Label>
                      <p className="text-sm text-gray-600">
                        Automatically distribute your budget to the best opportunities across your
                        campaign. Also known as Advantage campaign budget.
                      </p>
                      <div className="flex items-center gap-4">
                        <Label htmlFor="daily_budget">Daily Budget ($) </Label>
                        <Input
                          className="w-30"
                          type="number"
                          id="daily_budget"
                          value={
                            typeof viewCampaign?.daily_budget === "number" && !isNaN(viewCampaign.daily_budget)
                              ? viewCampaign.daily_budget / 100
                              : ""
                          }
                          onChange={(e) => handleChangeCampaignBudget(e)}
                          disabled={campaignStrategy === "off"}
                          min={viewCampaign.adsets.length}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <RadioGroupItem
                      value="off"
                      id="campaignBudgetOff"
                      disabled={action == "edit"}
                    />
                    <div className="grid w-full gap-1.5">
                      <Label htmlFor="campaignBudgetOff" className="font-semibold">
                        Ad set budget{" "}
                        {totalAdsetBudget > 0 && `(${formatCurrency(totalAdsetBudgetFormatted)} / day)`}
                      </Label>
                      <p className="text-sm text-gray-600">
                        Set different bid strategies or budget schedules for each ad set.
                      </p>

                      <Dialog open={openAdsetsBudget} onOpenChange={setOpenAdsetsBudget}>
                        <DialogTrigger asChild>
                          <Button
                            className="w-fit"
                            variant="outline"
                            size={"sm"}
                            disabled={campaignStrategy == "on"}
                          >
                            Edit ad sets budget
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                          <DialogHeader>
                            <DialogTitle>Ad sets budget</DialogTitle>
                            <DialogDescription>
                              Turning off Advantage campaign budget distributes the unspent budget
                              into each ad set. Once you turn off Advantage campaign budget,
                              you&apos;ll need to wait at least <b>2 hours</b> until turning it on
                              again.
                            </DialogDescription>
                          </DialogHeader>
                          <div>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Ad set</TableHead>
                                  <TableHead className="w-[120px] text-right">
                                    Daily budget ($)
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewCampaign.adsets.map((adset: any, indx: number) => (
                                  <TableRow key={indx}>
                                    <TableCell className="font-medium">{adset.name}</TableCell>
                                    <TableCell className="text-right">
                                      <Input
                                        className="text-right"
                                        type="number"
                                        value={
                                          adset.daily_budget != null ? adset.daily_budget / 100 : 0 // Cents to USD
                                        }
                                        onChange={(e) => handleChangeAdsetDailyBudget(e, indx)}
                                        disabled={campaignStrategy === "on"}
                                        min={1}
                                      />
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          <DialogFooter>
                            <DialogClose asChild>
                              <Button type="button" variant="secondary">
                                Close
                              </Button>
                            </DialogClose>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </div> */}
        </div>
        {/* <DialogFooter>
          <Button disabled={!allowSave} onClick={handleUpdate}>
            Save changes
          </Button>
        </DialogFooter> */}
      </DialogContent>
    </Dialog>
  );
};
