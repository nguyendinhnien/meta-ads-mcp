"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { SearchIcon, FilterXIcon, CircleIcon } from "lucide-react";
import { GoogleCampaignData } from "@/lib/types-gg";
import { CountrySelector } from "@/components/layout/pages/zgg/common/country-selector";
import { GameSelector } from "@/components/custom/game-selector";
import { useKeys } from "@/providers/keys-provider";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { useSearchParams } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SkeletonOverviewLoading } from "@/components/layout/pages/zgg/common/SkeletonOverviewLoading";
import getUnicodeFlagIcon from "country-flag-icons/unicode";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  ChevronsLeftIcon,
  ChevronLeftIcon,
  ChevronsRightIcon,
  ChevronRightIcon,
} from "lucide-react";

interface SelectedCampaign {
  id: string;
  name: string;
  adGroupNames: string[];
}

interface StepTargetCampaignsProps {
  selectedCampaigns: SelectedCampaign[];
  onCampaignToggle: (campaignId: string, selected: boolean, campaignData?: GoogleCampaignData) => void;
  onSelectAll: (selected: boolean) => void;
  onCampaignsUpdate?: (campaigns: GoogleCampaignData[]) => void;
  originalCampaign: GoogleCampaignData | undefined;
}

export const StepTargetCampaigns: React.FC<StepTargetCampaignsProps> = ({
  selectedCampaigns,
  onCampaignToggle,
  onSelectAll,
  onCampaignsUpdate,
  originalCampaign,
}) => {
  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));

  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const [searchTerm, setSearchTerm] = useState(search);
  const [selectedCountry, setSelectedCountry] = useState(originalCampaign?.name.split("|")[9] ?? country);
  const [selectedGame, setSelectedGame] = useState(originalCampaign?.name.split("|")[5] ?? gameId);
  const [selectedStatus, setSelectedStatus] = useState<string>("ENABLED");
  const [currentPage, setCurrentPage] = useState(page);
  const [limit, setLimit] = useState(parseInt(params.get("limit") ?? "10"));

  // Campaign data states
  const [campaigns, setCampaigns] = useState<GoogleCampaignData[]>([]);
  const [campaignIds, setCampaignIds] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const workspace = keys.workspace;
  const games = keys.games;
  const countries = keys.countries;

  // API hooks
  const { getListGGCampaigns } = useApiGGCampaign();

  const userInfo = keys.userInfo;
  const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];

  // Fetch campaigns function
  const fetchCampaigns = async () => {
    if (!adAccountId || !workspaceCode) return;

    setIsLoading(true);
    setIsError(false);

    try {
      const responseData = await getListGGCampaigns({
        workspaceCode,
        adAccountId,
        gameId: selectedGame || "",
        page: currentPage,
        limit: limit,
        search: searchTerm,
        country: selectedCountry || "",
        status: selectedStatus || "",
        from: from,
        to: to,
      });

      const campaigns = responseData?.campaigns ?? [];
      const ids = responseData?.ids ?? [];
      const totalPages = responseData?.totalPages ?? 0;
      const totalRecords = responseData?.totalRecords ?? 0;

      setCampaigns(campaigns);
      setCampaignIds(ids);
      setTotalPages(totalPages);
      setTotalRecords(totalRecords);

      // Notify parent component about campaigns update
      onCampaignsUpdate?.(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch campaigns when component mounts or filters change
  useEffect(() => {
    fetchCampaigns();
  }, [adAccountId, workspaceCode, searchTerm, selectedCountry, selectedGame, selectedStatus, from, to, currentPage, limit]);

  const filteredGames = useMemo(() => {
    if (
      Array.isArray(games) &&
      Array.isArray(workspace?.manageGames) &&
      Array.isArray(userManageGames)
    ) {
      return games.filter(
        (game: any) =>
          workspace.manageGames.includes(game.appNameID) &&
          userManageGames.includes(game.appNameID)
      );
    }
    return [];
  }, [games, workspace?.manageGames, userManageGames]);

  const filteredCountries = useMemo(() => {
    if (
      Array.isArray(countries) &&
      Array.isArray(workspace?.manageCountries)
    ) {
      return countries.filter(
        (country: any) =>
          workspace.manageCountries.includes(country.code)
      );
    }
    return [];
  }, [countries, workspace?.manageCountries]);

  const handleSearch = (search: string) => {
    setCurrentPage(1);
    setSearchTerm(search);
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setSelectedCountry("");
    setSelectedGame("");
    setSelectedStatus("");
    setCurrentPage(1);
  };

  const handlePage = (e: any, newPage: number) => {
    e.preventDefault();
    setCurrentPage(newPage);
  };

  const handleLimit = (newLimit: number) => {
    setCurrentPage(1);
    setLimit(newLimit);
  };

  const handleChangeGame = (gameId: string) => {
    setCurrentPage(1);
    setSelectedGame(gameId);
  };

  const handleChangeCountry = (country: string) => {
    setCurrentPage(1);
    setSelectedCountry(country);
  };

  const handleChangeStatus = (status: string) => {
    setCurrentPage(1);
    setSelectedStatus(status);
  };

  const hasFilters = searchTerm || selectedCountry || selectedGame || selectedStatus;

  // Get selected campaign IDs for filtering
  const selectedCampaignIds = selectedCampaigns.map(campaign => campaign.id);

  // Get available campaigns (filter out selected ones)
  const availableCampaigns = campaigns.filter(campaign =>
    !selectedCampaignIds.includes(campaign.id)
  );

  return (
    <div className="flex flex-col h-full min-h-0 space-y-6">
      {/* Filters and Pagination */}
      <div className="flex flex-wrap gap-2 items-center justify-between flex-shrink-0">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="mb-2 flex justify-between gap-2 px-4">
            <Input
              placeholder="Search campaigns..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-[250px]"
            />
            <CountrySelector
              countries={filteredCountries}
              handleChangeCountry={handleChangeCountry}
              defaultCountry={selectedCountry}
            />
            <GameSelector
              games={filteredGames}
              handleChangeGame={handleChangeGame}
              defaultGameId={selectedGame}
            />
            <Select
              value={selectedStatus}
              onValueChange={handleChangeStatus}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ENABLED">Enabled</SelectItem>
                <SelectItem value="PAUSED">Paused</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {hasFilters && (
            <Button variant="ghost" onClick={handleClearFilters} size="sm">
              <FilterXIcon className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            <Label htmlFor="rows-per-page" className="text-sm font-medium">
              Rows per page
            </Label>
            <Select
              value={limit.toString()}
              onValueChange={(value) => handleLimit(Number(value))}
            >
              <SelectTrigger className="w-20" id="rows-per-page">
                <SelectValue placeholder={10} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex w-fit items-center justify-center text-sm font-medium">
            Page {currentPage} of {totalPages}
          </div>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <Button
              variant="outline"
              className="hidden h-8 w-8 p-0 lg:flex"
              onClick={(e) => handlePage(e, 1)}
              disabled={currentPage == 1}
            >
              <span className="sr-only">Go to first page</span>
              <ChevronsLeftIcon />
            </Button>
            <Button
              variant="outline"
              className="size-8"
              size="icon"
              onClick={(e) => handlePage(e, currentPage - 1)}
              disabled={currentPage == 1}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              className="size-8"
              size="icon"
              onClick={(e) => handlePage(e, currentPage + 1)}
              disabled={totalPages == currentPage}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRightIcon />
            </Button>
            <Button
              variant="outline"
              className="hidden size-8 lg:flex"
              size="icon"
              onClick={(e) => handlePage(e, totalPages)}
              disabled={totalPages == currentPage}
            >
              <span className="sr-only">Go to last page</span>
              <ChevronsRightIcon />
            </Button>
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="flex gap-4 flex-1 min-h-0">
        {/* Left Column - Available Campaigns */}
        <div className="flex-1 flex flex-col min-h-0">
          <h3 className="text-sm font-medium mb-2 flex-shrink-0">Available Campaigns ({availableCampaigns.length})</h3>
          <div className="bg-muted/30 rounded-xl p-3 shadow-md flex-1 min-h-0 overflow-y-auto">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <div className="w-[400px]">
                      Campaign Name
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isError && (
                  <TableRow>
                    <TableCell colSpan={1} className="p-10 text-center">
                      Error fetching data
                    </TableCell>
                  </TableRow>
                )}
                {(isLoading && campaigns.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={1} className="">
                      <SkeletonOverviewLoading />
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading && availableCampaigns.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={1} className="p-10">
                      No campaigns available
                    </TableCell>
                  </TableRow>
                )}

                {availableCampaigns.map((campaign, index) => (
                  <TableRow
                    key={index}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onCampaignToggle(campaign.id, true, campaign)}
                  >
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <CircleIcon
                          className={"text-" + (campaign.status == "PAUSED" ? "yellow" : (campaign.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                          style={{ width: '0.5rem', height: '0.5rem' }}
                        />
                        <span>{campaign.name.split("|")[9] !== "" && getUnicodeFlagIcon(campaign.name.split("|")[9].toUpperCase())}</span>
                        <span className="truncate">{campaign.name}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Right Column - Selected Campaigns */}
        <div className="flex-1 flex flex-col min-h-0">
          <h3 className="text-sm font-medium mb-2 flex-shrink-0">Selected Campaigns ({selectedCampaigns.length})</h3>
          <div className="bg-muted/30 rounded-xl p-3 shadow-md flex-1 min-h-0 overflow-y-auto">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <div className="w-[400px]">
                      Campaign Name
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedCampaigns.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={1} className="p-10 text-center text-muted-foreground">
                      No campaigns selected
                    </TableCell>
                  </TableRow>
                )}

                {selectedCampaigns.map((campaign, index) => (
                  <TableRow
                    key={index}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onCampaignToggle(campaign.id, false)}
                  >
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <span>{campaign.name.split("|")[9] !== "" && getUnicodeFlagIcon(campaign.name.split("|")[9].toUpperCase())}</span>
                        <span className="truncate">{campaign.name}</span>
                      </div>
                      {/* <div className="text-xs text-muted-foreground mt-1">
                        Ad Groups: {campaign.adGroupNames.length > 0 ? campaign.adGroupNames.join(", ") : "None"}
                      </div> */}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
};
