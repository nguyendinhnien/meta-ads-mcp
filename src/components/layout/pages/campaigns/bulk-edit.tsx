"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { CaseSensitiveIcon, ImageIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { cn, formatNameCampaign, formatNumber, joinNameCampaign } from "@/lib/utils";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignConfig, NameCampaignConfig } from "@/lib/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"


interface BulkEditProps {
  workspaceCode: string;
  adAccountId: string;
  handleUpdateBulkEdit: (type: string, action: string, data: any) => void;
  openBulkSection: string;
  setOpenBulkSection: (section: string) => void;
  selectedCampaignIds: string[];
  isLoadingQueue: boolean;
  limitBudgetCampaignInput: number;
}
/* interface Campaign {
  id: string;
  name: string;
  amountSpent: number;
  budgetType: string;
  budget: number;
  currency: string;
} */
export const BulkEdit = ({
  workspaceCode,
  adAccountId,
  handleUpdateBulkEdit,
  openBulkSection,
  setOpenBulkSection,
  selectedCampaignIds,
  isLoadingQueue,
  limitBudgetCampaignInput,
}: BulkEditProps) => {

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListCampaigns,
  } = useApiCampaign();

  // Store getListCampaigns in a ref to prevent it from causing infinite loops
  const getListCampaignsRef = useRef(getListCampaigns);

  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
  }, [getListCampaigns]);

  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [updateNameCampaigns, setUpdateNameCampaigns] = useState<any[]>([]);
  const [updateBudgetCampaigns, setUpdateBudgetCampaigns] = useState<any[]>([]);
  const [allowSave, setAllowSave] = useState<boolean>(false);
  const [allowSaveBudget, setAllowSaveBudget] = useState<boolean>(false);

  useEffect(() => {
    if (!adAccountId || !workspaceCode || !selectedCampaignIds.length) return;

    const fetchCampaigns = async () => {
      const responseData = await getListCampaignsRef.current({
        workspaceCode,
        adAccountId,
        limit: 99999,
        ids: selectedCampaignIds,
      });
      const campaigns = responseData?.campaigns ?? [];
      setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
      setUpdateNameCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
    };
    fetchCampaigns();

  }, [adAccountId, workspaceCode, selectedCampaignIds]); // Remove getListCampaigns from dependencies


  const handleUpdateEditName = () => {
    const payload = {
      campaigns: updateNameCampaigns.map((campaign) => ({
        id: campaign.campaignPlatformId,
        name: campaign.campaignName,
        old_name: campaign.oldCampaignName,
      }))
    };

    handleUpdateBulkEdit("campaign", "change_name", payload);
  };

  const handleUpdateName = (nameObjOrigin: NameCampaignConfig, note: string, id: string) => {

    if (note == '') {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    }

    const nameObj = {
      ...nameObjOrigin,
      note: note,
    };

    // find campaign by id
    const found = updateNameCampaigns.find((campaign) => campaign.campaignPlatformId === id);
    if (!found) {
      // if not found, add to updateNameCampaigns
      setUpdateNameCampaigns((prev) => [...prev, { ...nameObj, campaignPlatformId: id }]);
      return;
    }


    const newCampaigns = updateNameCampaigns.map((campaign) => {
      if (campaign.campaignPlatformId === id) {
        return {
          ...campaign,
          campaignName: joinNameCampaign(nameObj, 0),
          oldCampaignName: joinNameCampaign(nameObjOrigin, 0),
        };
      }
      return campaign;
    });

    setUpdateNameCampaigns(newCampaigns);


  };


  const [adjustmentType, setAdjustmentType] = useState("increase");
  const [adjustmentValue, setAdjustmentValue] = useState(0);
  const [adjustmentUnit, setAdjustmentUnit] = useState("%");

  const handleAdjustBudget = (adjustmentType: string, adjustmentValue: number, adjustmentUnit: string) => {

    const newCampaigns = campaigns.filter((campaign) => campaign.dailyBudget > 0).map((campaign) => {
      const dailyBudget = campaign.dailyBudget;
      let newDailyBudget = 0;

      if (adjustmentType === "increase") {
        // Increase daily budget by adjustmentValue
        newDailyBudget = adjustmentUnit === "%" ? dailyBudget * (1 + adjustmentValue / 100) : dailyBudget + (adjustmentValue * 100);
      } else if (adjustmentType === "decrease") {
        // Decrease daily budget by adjustmentValue
        newDailyBudget = adjustmentUnit === "%" ? dailyBudget * (1 - adjustmentValue / 100) : dailyBudget - (adjustmentValue * 100);
      } else if (adjustmentType === "set") {
        // Set budget to adjustmentValue

        newDailyBudget = (adjustmentValue * 100);
      }
      if (newDailyBudget > (limitBudgetCampaignInput * 100)) {
        newDailyBudget = limitBudgetCampaignInput * 100;
      }

      return {
        ...campaign,
        dailyBudget: newDailyBudget < 0 ? 0 : newDailyBudget,
        oldDailyBudget: dailyBudget,
      };
    });
    setUpdateBudgetCampaigns(newCampaigns);
    setAllowSaveBudget(true);
  };

  const isHaveCampaignsDailyBudget = campaigns.filter((campaign) => campaign.dailyBudget > 0).length > 0;
  // Calculate total daily budget, excluding campaigns present in updateBudgetCampaigns
  const totalDailyBudget = (campaigns
    .filter(campaign => !updateBudgetCampaigns.some(updated => updated.campaignPlatformId === campaign.campaignPlatformId))
    .reduce((sum, campaign) => sum + (campaign.dailyBudget > 0 ? campaign.dailyBudget : 0), 0)
    +
    updateBudgetCampaigns.reduce((sum, updated) => sum + (updated.dailyBudget > 0 ? updated.dailyBudget : 0), 0)) / 100;
  const previousBudget = (campaigns.reduce((sum, campaign) => sum + (campaign.dailyBudget > 0 ? campaign.dailyBudget : 0), 0)) / 100;

  const handleUpdateBudget = (value: string, id: string, oldValue: string) => {

    let val = parseFloat(value);
    let oldVal = parseFloat(oldValue);
    if (isNaN(val) || val < 0) {
      val = 0;
    }
    if (isNaN(oldVal) || oldVal < 0) {
      oldVal = 0;
    }
    if (val > limitBudgetCampaignInput) {
      val = limitBudgetCampaignInput;
    }

    if (val == 0) {
      setAllowSaveBudget(false);
    } else {
      setAllowSaveBudget(true);
    }

    const dailyBudget = val * 100;

    // find campaign by id
    const found = updateBudgetCampaigns.find((campaign) => campaign.campaignPlatformId === id);
    if (!found) {
      // if not found, add to updateBudgetCampaigns
      setUpdateBudgetCampaigns((prev) => [...prev, { campaignPlatformId: id, dailyBudget: dailyBudget, oldDailyBudget: oldVal }]);
      return;
    }

    const newCampaigns = updateBudgetCampaigns.map((campaign) => {
      if (campaign.campaignPlatformId === id) {
        return {
          ...campaign,
          dailyBudget: dailyBudget,
          ...(campaign.oldDailyBudget && { oldDailyBudget: campaign.oldDailyBudget }),
        };
      }
      return campaign;
    });

    setUpdateBudgetCampaigns(newCampaigns);


  };

  const handleUpdateAdjustBudget = () => {
    const payload = {
      campaigns: updateBudgetCampaigns.map((campaign) => ({
        id: campaign.campaignPlatformId,
        daily_budget: campaign.dailyBudget,
        ...(campaign.oldDailyBudget && { old_daily_budget: campaign.oldDailyBudget }),
      }))
    };
    handleUpdateBulkEdit("campaign", "change_budget", payload)
  };

  const handleChangeTab = (section: string) => {
    setOpenBulkSection(section);
  }

  return (
    <div className="relative h-full w-full">
      <Dialog open={openBulkSection != ""} onOpenChange={(open) => setOpenBulkSection(open ? openBulkSection : "")}>
        <DialogContent className="mx-auto min-h-[70vh] w-[95vw] p-0 sm:max-w-[95vw] xl:w-[75vw]">
          <div className="flex gap-4">
            <div className="w-[230px] border-r border-gray-300 bg-gray-100/60 p-4 shadow-lg">
              <h5 className="font-bold">Bulk Edit</h5>
              <div className="mt-2">
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={openBulkSection === "name"}>
                      <a href="#" onClick={() => handleChangeTab("name")} className={cn(openBulkSection !== "name" && "pointer-events-none opacity-30")}>
                        <CaseSensitiveIcon />
                        <span>Name</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={openBulkSection === "budget"}>
                      <a href="#" onClick={() => handleChangeTab("budget")} className={cn(openBulkSection !== "budget" && "pointer-events-none opacity-30")}>
                        <ImageIcon />
                        <span>Campaign Budget</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </div>
            </div>
            <div className="w-full space-y-6 py-4">
              {/* Text Section */}
              <div className={cn(openBulkSection === "name" ? "block" : "hidden")}>
                <DialogTitle className="ms-4">Name for {selectedCampaignIds.length} campaigns</DialogTitle>
                <DialogDescription className="ms-4 mb-4 text-sm text-gray-500">

                </DialogDescription>
                <div className="max-h-[55vh] min-h-[55vh] overflow-auto p-4 mb-4">
                  {/* <div className="mb-6 max-w-[600px]">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-medium">Edit all selected campaigns
                        </span>
                      </div>
                    </div>

                    <div className="mb-2 flex items-center">
                      <Input
                        defaultValue="A|116||AND|IN|479|xxx|2025-04-11||BR||Optimization Rule Test 2 (AND adset budget)"
                        // onChange={(e) => updateName(e.target.value)}
                        placeholder={""}
                        className="flex-1"
                      />
                    </div>
                  </div> */}
                  <div className="mb-6 max-w-[600px]">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-medium">Campaigns
                        </span>
                      </div>
                    </div>

                    {campaigns.map((campaign) => {
                      const nameObj = formatNameCampaign(campaign.campaignName.split("|"));
                      return (
                        <div className="mb-2 flex items-center" key={`name-${campaign.campaignPlatformId}`}>
                          {joinNameCampaign(nameObj, 3)}|{" "}
                          <Input
                            defaultValue={nameObj.note}
                            onChange={(e) => handleUpdateName(nameObj, e.target.value, campaign.campaignPlatformId)}
                            placeholder=""
                            className="flex-1"
                          />
                        </div>
                      )
                    })}
                    {/* {updateNameCampaigns.map((c) => {
                      return (
                        <div className="mb-2 flex items-center" key={`name-show-${c.campaignPlatformId}`}>
                          {c.campaignName}
                        </div>
                      )
                    })} */}

                  </div>

                </div>
                <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenBulkSection("")} variant="outline">
                    Cancel
                  </Button>
                  <Button className="w-[120px]" disabled={isLoadingCampaign || isLoadingQueue || !allowSave} variant="default" onClick={handleUpdateEditName}>
                    {isLoadingQueue || isLoadingCampaign ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Change Name</span>}
                  </Button>
                </div>
              </div>
              <div className={cn(openBulkSection === "budget" ? "block" : "hidden")}>
                <DialogTitle className="ms-4">Campaign budget for {selectedCampaignIds.length} campaigns
                </DialogTitle>
                <div className="max-h-[55vh] min-h-[55vh] overflow-auto p-4 mb-4">
                  <div className="border rounded">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-1/2 font-medium">Campaign name</TableHead>
                          <TableHead className="w-[100px] font-medium text-nowrap">Spent</TableHead>
                          <TableHead className="w-full font-medium">Campaign budget</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="text-sm py-4">Edit all selected campaigns</TableCell>
                          <TableCell className="text-sm py-4"></TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center gap-2">
                              <Select disabled={!isHaveCampaignsDailyBudget} value={adjustmentType}
                                onValueChange={(val) => {
                                  setAdjustmentType(val);
                                  if (val == 'set') {
                                    setAdjustmentUnit("$");
                                  }
                                  handleAdjustBudget(val, adjustmentValue, adjustmentUnit);
                                }}>
                                <SelectTrigger className="w-60">
                                  <SelectValue placeholder="Select adjustment" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="increase">Increase daily budget by</SelectItem>
                                  <SelectItem value="decrease">Decrease daily budget by</SelectItem>
                                  <SelectItem value="set">Set budget to</SelectItem>
                                </SelectContent>
                              </Select>
                              <Input
                                disabled={!isHaveCampaignsDailyBudget}
                                type="number"
                                inputMode="decimal"
                                pattern="[0-9]*"
                                min={0}
                                value={adjustmentValue}
                                onChange={(e) => {
                                  // Only allow numbers and decimals
                                  let val = parseFloat(e.target.value.replace(/[^0-9.]/g, ""));
                                  if (adjustmentType == 'set' && val > limitBudgetCampaignInput) {
                                    val = limitBudgetCampaignInput;
                                  } else if ((adjustmentType == 'increase' || adjustmentType == 'decrease') && val > 100) {
                                    if (adjustmentUnit == '$') {
                                      val = limitBudgetCampaignInput;
                                    } else {
                                      val = 100;
                                    }
                                  }

                                  setAdjustmentValue(val);
                                  handleAdjustBudget(adjustmentType, val, adjustmentUnit);
                                }}
                                className="w-18"
                              />
                              <Select disabled={!isHaveCampaignsDailyBudget} value={adjustmentUnit} onValueChange={(val) => {
                                setAdjustmentUnit(val);
                                handleAdjustBudget(adjustmentType, adjustmentValue, val);
                              }}>
                                <SelectTrigger className="w-20">
                                  <SelectValue placeholder="Unit" />
                                </SelectTrigger>
                                <SelectContent >
                                  <SelectItem key={"type-%"} value="%" disabled={adjustmentType == 'set'}>%</SelectItem>
                                  <SelectItem key={"type-$"} value="$">$</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                        </TableRow>

                        {campaigns.map((campaign) => {
                          const campUpdate = updateBudgetCampaigns.find((c) => c.campaignPlatformId === campaign.campaignPlatformId);
                          const dailyBudget = (campUpdate ? campUpdate.dailyBudget : campaign.dailyBudget) / 100;

                          return (
                            <TableRow key={`budget-${campaign.campaignPlatformId}`} className="border-t border-gray-200">
                              <TableCell className="text-sm py-4">{campaign.campaignName}</TableCell>
                              <TableCell className="text-sm py-4">$0</TableCell>
                              <TableCell className="py-4">
                                {campaign.dailyBudget == 0 ? (
                                  <div className="flex items-center justify-between gap-2">
                                    <Select value="Adset Budget" disabled>
                                      <SelectTrigger className="w-40">
                                        <SelectValue placeholder="Budget Type" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Adset Budget">Adset Budget</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>) : (<div>
                                    <div className="flex items-center justify-between gap-2">
                                      <Select value="Daily budget" disabled>
                                        <SelectTrigger className="w-40">
                                          <SelectValue placeholder="Budget Type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="Daily budget">Daily budget</SelectItem>
                                          <SelectItem disabled value="Lifetime budget">Lifetime budget</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <div className="w-[180px] flex items-center border rounded-md">
                                        <span className="px-3 text-sm text-gray-500">$</span>
                                        <Input min={1} className="border-0" placeholder="0.00" value={formatNumber(dailyBudget, false)}
                                          onChange={(e) => handleUpdateBudget(e.target.value, campaign.campaignPlatformId, campaign.dailyBudget.toString())} />
                                        <span className="px-3 text-sm text-gray-500">USD</span>
                                      </div>
                                    </div>
                                    {dailyBudget <= 5 && (
                                      <div className="text-right text-red-500 mt-1">
                                        Warning: This budget may be too low compared to the number of ad sets.
                                      </div>
                                    )}

                                  </div>)}

                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                    {/* {updateBudgetCampaigns.map((c) => {
                      return (
                        <div className="mb-2 flex items-center" key={`name-show-${c.campaignPlatformId}`}>
                          {c.campaignPlatformId} | ${c.dailyBudget}
                        </div>
                      )
                    })} */}
                  </div>

                  <div className="mt-4 text-right text-sm">
                    Total daily budget: <span className="font-medium">${totalDailyBudget.toFixed(2)}</span> (was ${previousBudget.toFixed(2)})
                  </div>
                </div>
                <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenBulkSection("")} variant="outline">
                    Cancel
                  </Button>
                  <Button className="w-[120px]" variant="default" disabled={isLoadingCampaign || !isHaveCampaignsDailyBudget || isLoadingQueue || !allowSaveBudget}
                    onClick={() => handleUpdateAdjustBudget()}
                  >
                    {isLoadingQueue || isLoadingCampaign ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Update Budget</span>}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
