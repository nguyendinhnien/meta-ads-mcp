"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { CaseSensitiveIcon, ImageIcon } from "lucide-react";
import { useApiUpload } from "@/lib/hooks/use-api-upload";
import { Card, CardContent } from "@/components/ui/card";
import { PlusCircle, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AssetConfig } from "@/lib/types";
import { useState, useEffect, useRef } from "react";
import { Replace } from "lucide-react";
import { cn, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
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
}
interface Campaign {
  id: string;
  name: string;
  amountSpent: number;
  budgetType: string;
  budget: number;
  currency: string;
}
export const BulkEdit = ({
  workspaceCode,
  adAccountId,
  handleUpdateBulkEdit,
  openBulkSection,
  setOpenBulkSection,
  selectedCampaignIds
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
  const [updateCampaigns, setUpdateCampaigns] = useState<any[]>([]);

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
    };
    fetchCampaigns();

  }, [adAccountId, workspaceCode, selectedCampaignIds]); // Remove getListCampaigns from dependencies

  /* const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: "1",
      name: "A|116|ANDI|N|479|xxx|2025-04-04|BR||Default Name",
      amountSpent: 0.00,
      budgetType: "Daily budget",
      budget: 11.00,
      currency: "USD"
    },
    {
      id: "2",
      name: "A|116|ANDI|N|479|xxx|2025-04-04|BR||Default Name",
      amountSpent: 0.00,
      budgetType: "Daily budget",
      budget: 1.10,
      currency: "USD"
    }
  ]); */

  const [adjustmentType, setAdjustmentType] = useState("1");
  const [adjustmentValue, setAdjustmentValue] = useState("10");
  const [adjustmentUnit, setAdjustmentUnit] = useState("%");

  const totalDailyBudget = campaigns.reduce((sum, campaign) => sum + campaign.budget, 0);
  const previousBudget = 11.00; // This would normally be calculated or stored


  const handleUpdateEditName = () => {
    // handleUpdateBulkEdit("campaign", "change_name", {})
  };
  const updateName = (nameObjOrigin: NameCampaignConfig, note: string, id: string) => {

    const nameObj = {
      ...nameObjOrigin,
      note: note,
    };

    // find campaign by id
    const found = updateCampaigns.find((campaign) => campaign.campaignPlatformId === id);
    if (!found) {
      // if not found, add to updateCampaigns
      setUpdateCampaigns((prev) => [...prev, { ...nameObj, campaignPlatformId: id }]);
      return;
    }

    const newCampaigns = updateCampaigns.map((campaign) => {
      if (campaign.campaignPlatformId === id) {
        return {
          ...campaign,
          campaignName: joinNameCampaign(nameObj, 0),
        };
      }
      return campaign;
    });
    setUpdateCampaigns(newCampaigns);
  };

  return (
    <div className="relative h-full w-full">
      <Dialog open={openBulkSection != ""} onOpenChange={(open) => setOpenBulkSection(open ? openBulkSection : "")}>
        <DialogContent className="mx-auto min-h-[70vh] w-[70vw] p-0 sm:max-w-9/10">
          <div className="flex gap-4">
            <div className="w-[230px] border-r border-gray-300 bg-gray-100/60 p-4 shadow-lg">
              <h5 className="font-bold">Bulk Edit</h5>
              <div className="mt-2">
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={openBulkSection === "name"}>
                      <a href="#" onClick={() => setOpenBulkSection("name")}>
                        <CaseSensitiveIcon />
                        <span>Name</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={openBulkSection === "budget"}>
                      <a href="#" onClick={() => setOpenBulkSection("budget")}>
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
                <DialogTitle className="ms-4">Name for 2 campaigns</DialogTitle>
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
                            onChange={(e) => updateName(nameObj, e.target.value, campaign.campaignPlatformId)}
                            placeholder=""
                            className="flex-1"
                          />
                        </div>
                      )
                    })}
                    {/* {updateCampaigns.map((c) => {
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
                  <Button variant="default" onClick={handleUpdateEditName}>
                    Save
                  </Button>
                </div>
              </div>
              <div className={cn(openBulkSection === "budget" ? "block" : "hidden")}>
                <DialogTitle className="ms-4">Campaign budget for 2 campaigns
                </DialogTitle>
                <div className="max-h-[55vh] min-h-[55vh] overflow-auto p-4 mb-4">
                  <div className="border rounded">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50">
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
                              <Select value={adjustmentType} onValueChange={setAdjustmentType}>
                                <SelectTrigger className="w-60">
                                  <SelectValue placeholder="Select adjustment" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="1">Increase daily budget by</SelectItem>
                                  <SelectItem value="2">Decrease daily budget by</SelectItem>
                                  <SelectItem value="3">Set budget to</SelectItem>
                                </SelectContent>
                              </Select>
                              <Input
                                type="text"
                                value={adjustmentValue}
                                onChange={(e) => setAdjustmentValue(e.target.value)}
                                className="w-18"
                              />
                              <Select value={adjustmentUnit} onValueChange={setAdjustmentUnit}>
                                <SelectTrigger className="w-20">
                                  <SelectValue placeholder="Unit" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="%">%</SelectItem>
                                  <SelectItem value="$">$</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                        </TableRow>

                        {campaigns.map((campaign) => (
                          <TableRow key={`budget-${campaign.id}`} className="border-t border-gray-200">
                            <TableCell className="text-sm py-4">{campaign.campaignName}</TableCell>
                            <TableCell className="text-sm py-4">$0</TableCell>
                            <TableCell className="py-4">
                              <div className="flex items-center justify-between gap-2">
                                <Select value="Daily budget" disabled>
                                  <SelectTrigger className="w-40">
                                    <SelectValue placeholder="Budget Type" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Daily budget">Daily budget</SelectItem>
                                    <SelectItem value="Lifetime budget">Lifetime budget</SelectItem>
                                  </SelectContent>
                                </Select>
                                <div className="w-[180px] flex items-center border rounded-md">
                                  <span className="px-3 text-sm text-gray-500">$</span>
                                  <Input className="border-0" placeholder="0.00" defaultValue={campaign.dailyBudget.toFixed(2)} />
                                  <span className="px-3 text-sm text-gray-500">USD</span>
                                </div>
                                {/* <div className="flex-grow text-right font-medium">${campaign.budget.toFixed(2)}</div> */}
                                {/* <div className="w-16 text-right text-gray-600">{campaign.currency}</div> */}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="mt-4 text-right text-sm">
                    Total daily budget: <span className="font-medium">${totalDailyBudget.toFixed(2)}</span> (was ${previousBudget.toFixed(2)})
                  </div>
                </div>
                <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenBulkSection("")} variant="outline">
                    Cancel
                  </Button>
                  <Button variant="default"
                  // onClick={() => handleSave(assets)}
                  >
                    Save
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
