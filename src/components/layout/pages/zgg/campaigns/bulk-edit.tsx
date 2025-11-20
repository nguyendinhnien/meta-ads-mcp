"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { InfoIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { cn, formatCurrencyUSD, formatNameCampaign, formatNumber, formatTimeAgo, joinNameCampaign, formatNumberToBillableUnit } from "@/lib/utils";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { NameCampaignConfig } from "@/lib/types";
import { GoogleCampaignBudgetBiddingHistoryData, GoogleCampaignData, GoogleCurrencyConstant } from "@/lib/types-gg";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

interface BulkEditProps {
  workspaceCode: string;
  adAccountId: string;
  handleUpdateBulkEdit: (action: string, data: any) => void;
  openBulkSection: string;
  setOpenBulkSection: (section: string) => void;
  selectedCampaignIds: string[];
  isLoadingQueue: boolean;
  limitBudgetCampaignInput: number;
  selectedCampaigns: GoogleCampaignData[];
}
export const BulkEdit = ({
  workspaceCode,
  adAccountId,
  handleUpdateBulkEdit,
  openBulkSection,
  setOpenBulkSection,
  selectedCampaignIds,
  isLoadingQueue,
  limitBudgetCampaignInput,
  selectedCampaigns,
}: BulkEditProps) => {

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListCampaigns,
  } = useApiCampaign();

  const {
    getListGGCampaignBudgetBiddingHistory,
  } = useApiGGCampaign();

  // Store getListCampaigns in a ref to prevent it from causing infinite loops
  const getListCampaignsRef = useRef(getListCampaigns);
  const getListGGCampaignBudgetBiddingHistoryRef = useRef(getListGGCampaignBudgetBiddingHistory);

  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
  }, [getListCampaigns]);

  // Update the ref when getListGGCampaignBudgetBiddingHistory changes
  useEffect(() => {
    getListGGCampaignBudgetBiddingHistoryRef.current = getListGGCampaignBudgetBiddingHistory;
  }, [getListGGCampaignBudgetBiddingHistory]);

  const [campaigns, setCampaigns] = useState<GoogleCampaignData[]>(selectedCampaigns);
  const [updateNameCampaigns, setUpdateNameCampaigns] = useState<any[]>([]);
  const [updateBudgetCampaigns, setUpdateBudgetCampaigns] = useState<any[]>([]);
  const [updateBiddingCampaigns, setUpdateBiddingCampaigns] = useState<any[]>([]);
  const [campaignBudgetBiddingHistory, setCampaignBudgetBiddingHistory] = useState<{ [key: string]: GoogleCampaignBudgetBiddingHistoryData[] }>({});
  // Call getListGGCampaignBudgetBiddingHistory when updateBudgetCampaigns changes
  useEffect(() => {
    console.log('[Bulk Edit] updateBudgetCampaigns changed:', selectedCampaignIds);
    if (selectedCampaignIds.length > 0) {
      const campaignIds = selectedCampaignIds.join(",");
      const fetchData = async () => {
        const response = await getListGGCampaignBudgetBiddingHistoryRef.current({
          workspaceCode,
          adAccountId,
          campaignId: campaignIds,
          limit: 3,
        });
        console.log('[Bulk Edit] response:', response);
        setCampaignBudgetBiddingHistory(response);
      };
      fetchData();
    }
  }, [selectedCampaignIds, workspaceCode, adAccountId]);
  const [allowSave, setAllowSave] = useState<boolean>(false);
  const [allowSaveBudget, setAllowSaveBudget] = useState<boolean>(false);
  const [allowSaveBidding, setAllowSaveBidding] = useState<boolean>(false);

  // State for confirmation dialog
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [openHistoryDialogId, setOpenHistoryDialogId] = useState<string | null>(null);

  const adAccount = useSearchParams().get("adAccountId");
  const { keys, setKeys } = useKeys();
  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccount);
  const currencyCode = googleAdAccount?.currency_code || "USD";
  const googleCurrencies = keys?.googleCurrencies || [];
  const currencyConstant = googleCurrencies.find((currency: GoogleCurrencyConstant) => currency.currencyCode === currencyCode);
  const billableUnitMicros = currencyConstant?.billableUnitMicros || 1000000; // if not found, use 1000000 as default

  const handleUpdateEditName = () => {
    const payload = {
      campaigns: updateNameCampaigns.map((campaign) => ({
        id: campaign.id,
        name: campaign.campaignName,
        old_name: campaign.oldCampaignName,
      }))
    };

    handleUpdateBulkEdit("change_name", payload);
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
    const found = updateNameCampaigns.find((campaign) => campaign.id === id);
    if (!found) {
      // if not found, add to updateNameCampaigns
      setUpdateNameCampaigns((prev) => [...prev, { ...nameObj, id: id }]);
      return;
    }

    const newCampaigns = updateNameCampaigns.map((campaign) => {
      if (campaign.id === id) {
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

  const [biddingAdjustmentType, setBiddingAdjustmentType] = useState("increase");
  const [biddingAdjustmentValue, setBiddingAdjustmentValue] = useState(0);
  const [biddingAdjustmentUnit, setBiddingAdjustmentUnit] = useState("%");

  const handleAdjustBudget = (adjustmentType: string, adjustmentValue: number, adjustmentUnit: string) => {

    const newCampaigns = campaigns.filter((campaign) => Number(campaign.campaignBudget.amountMicros) > 0).map((campaign) => {
      const dailyBudget = Number(campaign.campaignBudget.amountMicros); // / 1000000;
      let newDailyBudget = 0;

      if (adjustmentType === "increase") {
        // Increase daily budget by adjustmentValue
        newDailyBudget = adjustmentUnit === "%" ? dailyBudget * (1 + adjustmentValue / 100) : dailyBudget + (adjustmentValue * 1000000);
      } else if (adjustmentType === "decrease") {
        // Decrease daily budget by adjustmentValue
        newDailyBudget = adjustmentUnit === "%" ? dailyBudget * (1 - adjustmentValue / 100) : dailyBudget - (adjustmentValue * 1000000);
      } else if (adjustmentType === "set") {
        // Set budget to adjustmentValue
        newDailyBudget = (adjustmentValue * 1000000);
      }
      newDailyBudget = newDailyBudget < 0 ? 0 : newDailyBudget;
      newDailyBudget = Number(formatNumberToBillableUnit(newDailyBudget / 1000000, billableUnitMicros)) * 1000000;

      return {
        ...campaign,
        dailyBudget: newDailyBudget,
        oldDailyBudget: dailyBudget,
      };
    });
    setUpdateBudgetCampaigns(newCampaigns);
    setAllowSaveBudget(true);
  };

  const handleAdjustBidding = (adjustmentType: string, adjustmentValue: number, adjustmentUnit: string) => {
    const newCampaigns = campaigns.filter((campaign) => Number(campaign.targetCpaMicros) > 0).map((campaign) => {
      const targetCpa = Number(campaign.targetCpaMicros);
      let newTargetCpa = 0;

      if (adjustmentType === "increase") {
        // Increase target CPA by adjustmentValue
        newTargetCpa = adjustmentUnit === "%" ? targetCpa * (1 + adjustmentValue / 100) : targetCpa + (adjustmentValue * 1000000);
      } else if (adjustmentType === "decrease") {
        // Decrease target CPA by adjustmentValue
        newTargetCpa = adjustmentUnit === "%" ? targetCpa * (1 - adjustmentValue / 100) : targetCpa - (adjustmentValue * 1000000);
      } else if (adjustmentType === "set") {
        // Set target CPA to adjustmentValue
        newTargetCpa = (adjustmentValue * 1000000);
      }
      newTargetCpa = newTargetCpa < 0 ? 0 : newTargetCpa;
      newTargetCpa = Number(formatNumberToBillableUnit(newTargetCpa / 1000000, billableUnitMicros)) * 1000000;
      return {
        ...campaign,
        targetCpa: newTargetCpa,
        oldTargetCpa: targetCpa,
      };
    });
    setUpdateBiddingCampaigns(newCampaigns);
    setAllowSaveBidding(true);
  };

  const isHaveCampaignsDailyBudget = campaigns.filter((campaign) => Number(campaign.campaignBudget.amountMicros) > 0).length > 0;
  const isHaveCampaignsTargetCpa = campaigns.filter((campaign) => Number(campaign.targetCpaMicros) > 0).length > 0;
  // Calculate total daily budget, excluding campaigns present in updateBudgetCampaigns
  const totalDailyBudget = (campaigns
    .filter(campaign => !updateBudgetCampaigns.some(updated => updated.id === campaign.id))
    .reduce((sum, campaign) => sum + (Number(campaign.campaignBudget.amountMicros) > 0 ? Number(campaign.campaignBudget.amountMicros) / 1000000 : 0), 0)
    +
    updateBudgetCampaigns.reduce((sum, updated) => sum + (updated.dailyBudget > 0 ? updated.dailyBudget : 0), 0)) / 1000000;
  const previousBudget = campaigns.reduce((sum, campaign) => sum + (Number(campaign.campaignBudget.amountMicros) > 0 ? Number(campaign.campaignBudget.amountMicros) / 1000000 : 0), 0);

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
    const found = updateBudgetCampaigns.find((campaign) => campaign.id === id);
    if (!found) {
      // if not found, add to updateBudgetCampaigns
      setUpdateBudgetCampaigns((prev) => [...prev, { id: id, dailyBudget: dailyBudget, oldDailyBudget: oldVal }]);
      return;
    }

    const newCampaigns = updateBudgetCampaigns.map((campaign) => {
      if (campaign.id === id) {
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

  const handleUpdateBidding = (value: string, id: string, oldValue: string) => {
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
      setAllowSaveBidding(false);
    } else {
      setAllowSaveBidding(true);
    }

    let targetCpa = val * 1000000;
    targetCpa = Math.round(targetCpa);
    // find campaign by id
    const found = updateBiddingCampaigns.find((campaign) => campaign.id === id);
    if (!found) {
      // if not found, add to updateBiddingCampaigns
      setUpdateBiddingCampaigns((prev) => [...prev, { id: id, targetCpa: targetCpa, oldTargetCpa: Math.round(oldVal * 1000000) }]);
      return;
    }

    const newCampaigns = updateBiddingCampaigns.map((campaign) => {
      if (campaign.id === id) {
        return {
          ...campaign,
          targetCpa: targetCpa,
          ...(campaign.oldTargetCpa && { oldTargetCpa: campaign.oldTargetCpa }),
        };
      }
      return campaign;
    });

    setUpdateBiddingCampaigns(newCampaigns);
  };

  const handleConfirmUpdate = () => {
    setShowConfirmDialog(true);
  };

  const handleConfirmUpdateBoth = async () => {
    await handleUpdateBoth();
    setShowConfirmDialog(false);
  };

  // Generate detailed description for confirmation dialog
  const generateUpdateDescription = () => {
    const changes: Array<{
      campaignName: string;
      campaignId: string;
      fromBudget: string | null;
      toBudget: string | null;
      fromBidding: string | null;
      toBidding: string | null;
      lastUpdated: string | null;
      campaignHistory: GoogleCampaignBudgetBiddingHistoryData[];
    }> = [];

    // Get all campaigns that have changes
    const allChangedCampaignIds = new Set([
      ...updateBudgetCampaigns.map(c => c.id),
      ...updateBiddingCampaigns.map(c => c.id)
    ]);

    allChangedCampaignIds.forEach((campaignId) => {
      const originalCampaign = campaigns.find(c => c.id === campaignId);
      if (!originalCampaign) return;

      const budgetChange = updateBudgetCampaigns.find(c => c.id === campaignId);
      const biddingChange = updateBiddingCampaigns.find(c => c.id === campaignId);

      // Get the latest history record for this campaign
      const campaignHistory = campaignBudgetBiddingHistory[campaignId] || [];
      let lastUpdated: string | null = null;
      if (campaignHistory.length > 0) {
        // Sort by createdAt descending and get the first (latest) record
        const latestHistory = [...campaignHistory].sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })[0];
        lastUpdated = formatTimeAgo(latestHistory.createdAt);
      }

      changes.push({
        campaignName: originalCampaign.name,
        campaignId: originalCampaign.id,
        fromBudget: budgetChange ? formatCurrencyUSD(Number(originalCampaign.campaignBudget.amountMicros) / 1000000, true, "en-US", currencyCode) : null,
        toBudget: budgetChange ? formatCurrencyUSD(budgetChange.dailyBudget / 1000000, true, "en-US", currencyCode) : null,
        fromBidding: biddingChange ? formatCurrencyUSD(Number(originalCampaign.targetCpaMicros) / 1000000, true, "en-US", currencyCode) : null,
        toBidding: biddingChange ? formatCurrencyUSD(biddingChange.targetCpa / 1000000, true, "en-US", currencyCode) : null,
        lastUpdated,
        campaignHistory: [...campaignHistory].sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }),
      });
    });

    return changes;
  };

  const handleUpdateBoth = () => {
    // Combine all campaigns with their changes
    const allCampaignsWithChanges = new Map();

    // Add budget changes
    updateBudgetCampaigns.forEach((campaign) => {
      allCampaignsWithChanges.set(campaign.id, {
        id: campaign.id,
        status: campaign.status,
        campaignBudget: {
          id: campaign.campaignBudget.id,
          amountMicros: campaign.dailyBudget,
        },
      });
    });

    // Add bidding changes to existing campaigns or create new ones
    updateBiddingCampaigns.forEach((campaign) => {
      const existingCampaign = allCampaignsWithChanges.get(campaign.id);
      if (existingCampaign) {
        // Add target_cpa_micros to existing campaign
        existingCampaign.target_cpa_micros = campaign.targetCpa;
      } else {
        // Create new campaign entry with only bidding change
        allCampaignsWithChanges.set(campaign.id, {
          id: campaign.id,
          status: campaign.status,
          target_cpa_micros: campaign.targetCpa,
        });
      }
    });

    // Convert map to array and call handleUpdateBulkEdit once
    const payload = Array.from(allCampaignsWithChanges.values());
    if (payload.length > 0) {
      handleUpdateBulkEdit("change_budget", payload);
    }
  };

  const handleChangeTab = (section: string) => {
    setOpenBulkSection(section);
  }

  return (
    <div className="relative h-full w-full">
      <Dialog open={openBulkSection != ""} onOpenChange={(open) => setOpenBulkSection(open ? openBulkSection : "")}>
        <DialogContent className="mx-auto min-h-[70vh] w-[95vw] p-0 sm:max-w-[95vw] xl:w-[75vw]">
          <div className="flex gap-4">
            <div className="w-full space-y-6 py-4">
              {/* Text Section */}
              <div className={cn(openBulkSection === "name" ? "block" : "hidden")}>
                <DialogTitle className="ms-4">Name for {selectedCampaignIds.length} campaigns</DialogTitle>
                <DialogDescription className="ms-4 mb-4 text-sm text-gray-500">

                </DialogDescription>
                <div className="max-h-[55vh] min-h-[55vh] overflow-auto p-4 mb-4">
                  <div className="mb-6 max-w-[600px]">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-medium">Campaigns
                        </span>
                      </div>
                    </div>

                    {campaigns.map((campaign) => {
                      const nameObj = formatNameCampaign(campaign.name.split("|"));
                      return (
                        <div className="mb-2 flex items-center" key={`name-${campaign.id}`}>
                          {joinNameCampaign(nameObj, 3)}|{" "}
                          <Input
                            defaultValue={nameObj.note}
                            onChange={(e) => handleUpdateName(nameObj, e.target.value, campaign.id)}
                            placeholder=""
                            className="flex-1"
                          />
                        </div>
                      )
                    })}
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
                          <TableHead className="w-full font-medium">Campaign bidding</TableHead>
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
                                <SelectTrigger className="w-35">
                                  <SelectValue placeholder="Select adjustment" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="increase">Increase by</SelectItem>
                                  <SelectItem value="decrease">Decrease by</SelectItem>
                                  <SelectItem value="set">Set to</SelectItem>
                                </SelectContent>
                              </Select>
                              <Input
                                disabled={!isHaveCampaignsDailyBudget}
                                type="number"
                                inputMode="decimal"
                                pattern="[0-9]*"
                                min={0}
                                // step="0.01"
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
                          <TableCell className="py-4">
                            <div className="flex items-center gap-2">
                              <Select disabled={!isHaveCampaignsTargetCpa} value={biddingAdjustmentType}
                                onValueChange={(val) => {
                                  setBiddingAdjustmentType(val);
                                  if (val == 'set') {
                                    setBiddingAdjustmentUnit("$");
                                  }
                                  handleAdjustBidding(val, biddingAdjustmentValue, biddingAdjustmentUnit);
                                }}>
                                <SelectTrigger className="w-35">
                                  <SelectValue placeholder="Select adjustment" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="increase">Increase by</SelectItem>
                                  <SelectItem value="decrease">Decrease by</SelectItem>
                                  <SelectItem value="set">Set to</SelectItem>
                                </SelectContent>
                              </Select>
                              <Input
                                disabled={!isHaveCampaignsTargetCpa}
                                type="number"
                                inputMode="decimal"
                                pattern="[0-9]*"
                                min={0}
                                step="0.01"
                                value={biddingAdjustmentValue}
                                onChange={(e) => {
                                  // Only allow numbers and decimals
                                  let val = parseFloat(e.target.value.replace(/[^0-9.]/g, ""));
                                  if (biddingAdjustmentType == 'set' && val > limitBudgetCampaignInput) {
                                    val = limitBudgetCampaignInput;
                                  } else if ((biddingAdjustmentType == 'increase' || biddingAdjustmentType == 'decrease') && val > 100) {
                                    if (biddingAdjustmentUnit == '$') {
                                      val = limitBudgetCampaignInput;
                                    } else {
                                      val = 100;
                                    }
                                  }

                                  setBiddingAdjustmentValue(val);
                                  handleAdjustBidding(biddingAdjustmentType, val, biddingAdjustmentUnit);
                                }}
                                className="w-18"
                              />
                              <Select disabled={!isHaveCampaignsTargetCpa} value={biddingAdjustmentUnit} onValueChange={(val) => {
                                setBiddingAdjustmentUnit(val);
                                handleAdjustBidding(biddingAdjustmentType, biddingAdjustmentValue, val);
                              }}>
                                <SelectTrigger className="w-20">
                                  <SelectValue placeholder="Unit" />
                                </SelectTrigger>
                                <SelectContent >
                                  <SelectItem key={"bidding-type-%"} value="%" disabled={biddingAdjustmentType == 'set'}>%</SelectItem>
                                  <SelectItem key={"bidding-type-$"} value="$">$</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                        </TableRow>

                        {campaigns.map((campaign) => {
                          const campUpdate = updateBudgetCampaigns.find((c) => c.id === campaign.id);
                          const dailyBudget = (campUpdate ? campUpdate.dailyBudget : campaign.campaignBudget.amountMicros) / 1000000;

                          const biddingUpdate = updateBiddingCampaigns.find((c) => c.id === campaign.id);
                          const targetCpa = (biddingUpdate ? biddingUpdate.targetCpa : campaign.targetCpaMicros) / 1000000;

                          // console.log(campUpdate);
                          return (
                            <TableRow key={`budget-${campaign.id}`} className="border-t border-gray-200">
                              <TableCell className="text-sm py-4">{campaign.name}</TableCell>
                              <TableCell className="text-sm py-4">$0</TableCell>
                              <TableCell className="py-4">
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="w-[180px] flex items-center border rounded-md">
                                      <Input min={1} className="border-0" placeholder="0.00" value={formatNumber(dailyBudget, true)}
                                        onChange={(e) => handleUpdateBudget(e.target.value, campaign.id, campaign.campaignBudget.amountMicros.toString())} />
                                      <span className="px-3 text-sm text-gray-500">{currencyCode}</span>
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="py-4">
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="w-[180px] flex items-center border rounded-md">
                                      <Input min={1} className="border-0" placeholder="0.00" value={formatNumber(targetCpa, true)}
                                        onChange={(e) => handleUpdateBidding(e.target.value, campaign.id, campaign.targetCpaMicros.toString())} />
                                      <span className="px-3 text-sm text-gray-500">{currencyCode}</span>
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })}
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
                  <Button className="w-[120px]" variant="default" disabled={isLoadingCampaign || isLoadingQueue || (!allowSaveBudget && !allowSaveBidding)}
                    onClick={() => handleConfirmUpdate()}
                  >
                    {isLoadingQueue || isLoadingCampaign ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Update</span>}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>

        {/* Confirmation Dialog */}
        <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <AlertDialogContent className="min-w-[50vw] max-w-none">
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm bulk update campaigns</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to update {selectedCampaignIds.length} campaign(s)? Review the changes below before confirming.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              <div className="mt-3">
                <div className="font-medium mb-2">Changes to be applied:</div>
                <div className="bg-gray-50 p-3 rounded-md max-h-100 overflow-y-auto">
                  {generateUpdateDescription().length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-300">
                            <th className="text-left py-2 px-3 font-medium">Campaign Name</th>
                            <th className="text-left py-2 px-3 font-medium">From Budget</th>
                            <th className="text-left py-2 px-3 font-medium">To Budget</th>
                            <th className="text-left py-2 px-3 font-medium">From Bidding</th>
                            <th className="text-left py-2 px-3 font-medium">To Bidding</th>
                            <th className="text-left py-2 px-3 font-medium">Last updated</th>
                          </tr>
                        </thead>
                        <tbody>
                          {generateUpdateDescription().map((change, index) => (
                            <tr key={index} className="border-b border-gray-200">
                              <td className="py-2 px-3 text-gray-700">{change.campaignName}</td>
                              <td className="py-2 px-3 text-gray-600">
                                {change.fromBudget && change.fromBudget !== change.toBudget ? (
                                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                    {change.fromBudget}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-gray-600">
                                {change.toBudget && change.toBudget !== change.fromBudget ? (
                                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                    {change.toBudget}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-gray-600">
                                {change.fromBidding && change.fromBidding !== change.toBidding ? (
                                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                                    {change.fromBidding}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-gray-600">
                                {change.toBidding && change.toBidding !== change.fromBidding ? (
                                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                                    {change.toBidding}
                                  </span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-gray-600 text-xs">
                                <div className="flex items-center gap-1">
                                  <span>{change.lastUpdated || "-"}</span>
                                  {change.campaignHistory && change.campaignHistory.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setOpenHistoryDialogId(change.campaignId);
                                      }}
                                      className="inline-flex items-center justify-center rounded-full hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    >
                                      <InfoIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-gray-500 text-center py-4">No changes detected</div>
                  )}
                </div>
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoadingCampaign || isLoadingQueue}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmUpdateBoth} disabled={isLoadingCampaign || isLoadingQueue}>
                {isLoadingQueue || isLoadingCampaign ? "Updating..." : "Update Campaigns"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* History Dialog */}
        {openHistoryDialogId && (() => {
          const selectedChange = generateUpdateDescription().find(c => c.campaignId === openHistoryDialogId);
          const history = selectedChange?.campaignHistory || [];
          return (
            <AlertDialog open={!!openHistoryDialogId} onOpenChange={(open) => !open && setOpenHistoryDialogId(null)}>
              <AlertDialogContent className="max-w-[90vw] w-[1200px] max-h-[80vh]">
                <AlertDialogHeader>
                  <AlertDialogTitle>Budget & Bidding History</AlertDialogTitle>
                  <AlertDialogDescription>
                    {selectedChange?.campaignName}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 sticky top-0">
                        <th className="px-3 py-2 text-left font-medium text-gray-700">From Budget</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700">To Budget</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700">From Bidding</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700">To Bidding</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-700">Created At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.length > 0 ? (
                        history.map((item, idx) => {
                          const fromBudget = Number(item.fromBudget);
                          const toBudget = Number(item.toBudget);
                          const fromBidding = Number(item.fromBidding);
                          const toBidding = Number(item.toBidding);

                          return (
                            <tr key={item.id} className={cn("border-b border-gray-100", idx % 2 === 0 && "bg-gray-50")}>
                              <td className="px-3 py-2 text-gray-700">
                                {fromBudget === toBudget ? "-" : formatCurrencyUSD(fromBudget, true, "en-US", currencyCode)}
                              </td>
                              <td className="px-3 py-2 text-gray-700">
                                {fromBudget === toBudget ? "-" : formatCurrencyUSD(toBudget, true, "en-US", currencyCode)}
                              </td>
                              <td className="px-3 py-2 text-gray-700">
                                {fromBidding === toBidding ? "-" : formatCurrencyUSD(fromBidding, true, "en-US", currencyCode)}
                              </td>
                              <td className="px-3 py-2 text-gray-700">
                                {fromBidding === toBidding ? "-" : formatCurrencyUSD(toBidding, true, "en-US", currencyCode)}
                              </td>
                              <td className="px-3 py-2 text-gray-600 w-[140px]">
                                {/* {formatTimeAgo(item.createdAt)} */}
                                {item.createdAt}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5} className="px-3 py-4 text-center text-gray-500">
                            No history found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setOpenHistoryDialogId(null)}>Close</AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          );
        })()}
      </Dialog>
    </div>
  );
};
