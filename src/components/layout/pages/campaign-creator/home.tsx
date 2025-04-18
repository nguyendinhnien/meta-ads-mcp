"use client";
import { useEffect, useState, Suspense } from "react";

import { useSearchParams } from "next/navigation";
import { ConfigurationForm } from "./form";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { Eye, Settings, Database, ChevronDown, ChevronUp, Lightbulb, Edit, PlusIcon, XIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ButtonUpdateCampaign } from "./update-campaign";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useKeys } from "@/providers/keys-provider";

export const CampaignCreatorSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  // const searchParams = useSearchParams();
  // const params = new URLSearchParams(searchParams.toString());
  // const workspaceCode = params.get("workspaceCode") ?? "";

  /* useEffect(() => {
    if (workspaceCode == "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("workspaceCode", workspaceCode);
    window.history.pushState({}, "", url.toString());
  }, [workspaceCode]); */

  const [openEditDefineCampaigns, setOpenEditDefineCampaigns] = useState(false);
  const [dataConfig, setDataConfig] = useState<any>({});

  const searchParams = useSearchParams();

  const params = new URLSearchParams(searchParams.toString());

  const campaignCode = params.get("campaignCode") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const { keys } = useKeys();

  const workspace = keys.workspace;
  const userInfo = keys.userInfo;
  const games = keys?.games ?? [];
  const apps = keys?.apps ?? [];
  const pages = keys?.pages ?? [];
  const countries = keys?.countries ?? [];

  // const adAccounts = userInfo?.manageAdAccounts;

  // const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  // const adAccountId = params.get("adAccountId") ?? "";

  /* useEffect(() => {
    if (adAccountId != "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", defaultId);
    window.history.pushState({}, "", url.toString());
  }, [adAccountId, defaultId]); */


  const [adSets, setAdSets] = useState(5)
  const [ads, setAds] = useState(20)
  const [isExpanded, setIsExpanded] = useState(true)
  const [tempChangeAccountId, setTempChangeAccountId] = useState(adAccountId);

  const [viewCampaignId, setViewCampaignId] = useState(-1)


  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!workspace) return;

  const handleSelectAccount = (value: string) => {
    setTempChangeAccountId(value);

    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", value);
    window.history.pushState({}, "", url.toString());
  };

  const isLoading = false;
  // const defaultView = "list";

  /* if (adAccounts?.length == 0) {
    return (
      <div className="text-center mt-10">
        <h1 className="text-2xl font-bold">No ad account found</h1>
        <p className="text-gray-500 mt-2">Please add an ad account to continue</p>
      </div>
    );
  } */

  return (
    <>
      {isLoading ? (
        <></>
      ) : (
        <>
          <Header />

          <div className="p-3 bg-gray-50">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
              {/* Left sidebar */}
              <div className="bg-white rounded-lg shadow">
                <h2 className="text-lg font-medium mb-4 px-4 pt-4">New Campaign</h2>
                <div className="">
                  <div onClick={() => setViewCampaignId(-1)} className={cn("px-4 py-1 mb-2 flex items-center justify-between cursor-pointer", viewCampaignId == -1 && "bg-blue-50")}>
                    <div className="flex items-center gap-2">
                      {/* <Database className="h-4 w-4 text-gray-500" /> */}
                      <span className="text-sm">Define All Campaigns</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-2"
                      onClick={() => setOpenEditDefineCampaigns(true)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <ButtonUpdateCampaign
                      open={openEditDefineCampaigns}
                      setOpen={setOpenEditDefineCampaigns}
                      countries={countries}
                      games={games}
                      apps={apps}
                      pages={pages}
                      dataConfig={dataConfig}
                      setDataConfig={setDataConfig}
                    />
                  </div>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div onClick={() => setViewCampaignId(i)} key={`campaign-bid-${i}`} className={cn("cursor-pointer px-4 py-1 mb-2 flex items-center justify-between", i == viewCampaignId ? "bg-blue-50" : "bg-white")}>
                      <div className="flex items-center gap-2">
                        {/* <Database className="h-4 w-4 text-gray-500" /> */}
                        <span className="text-sm">A|116||AND|IN|479|xxx|2025-04-04||BR||Default Name # {i + 1}</span>
                      </div>
                      <Switch checked={i < 2} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Main content */}
              <div className="col-span-3 space-y-3">
                <div className="flex items-top flex-row gap-4">
                  {/* Campaign section */}
                  <Card>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center gap-2">
                        <Eye className="h-8 w-8 bg-blue-600 text-white p-1 rounded" />
                        <CardTitle>Campaign Variations</CardTitle>
                        <Select value={tempChangeAccountId} onValueChange={handleSelectAccount}>
                          <SelectTrigger className="w-[300px]">
                            <SelectValue placeholder="" />
                          </SelectTrigger>
                          <SelectContent>
                            {workspace.manageAdAccounts?.map((adAccount) => (
                              <SelectItem key={adAccount.id} value={adAccount.id}>
                                {adAccount.name} ({adAccount.id})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      {/* <h3 className="font-medium mb-2">New CampaignBid Cap</h3> */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">

                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Countries:</span>
                            <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">BR</Badge><Badge variant="secondary">BR</Badge><Badge variant="secondary">TH</Badge></span>
                          </div>
                          <div className="flex  items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Budgets:</span>
                            <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">$10</Badge><Badge variant="secondary">$20</Badge><Badge variant="secondary">$100</Badge><Badge variant="secondary">$10</Badge><Badge variant="secondary">$20</Badge><Badge variant="secondary">Adset</Badge></span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Platform:</span>
                            <span className="text-sm text-gray-600 flex gap-2"><AppleIcon size={18} />
                              <GoogleIcon size={16} /> Android</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Game:</span>
                            <span className="text-sm text-gray-600">pusoydn_ph</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">App:</span>
                            <span className="text-sm text-gray-600">Cacheta - Pife - Jogo online</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Page:</span>
                            <span className="text-sm text-gray-600">Cacheta ZingPlay - Jogo de cartas</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Configuration section */}
                  <Card>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-full flex items-center gap-2">
                          <Settings className="h-8 w-8 bg-blue-600 text-white p-1 rounded" />
                          <CardTitle>Configuration</CardTitle>
                        </div>
                        <Checkbox id="restructure" />

                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <label htmlFor="restructure" className="text-sm">Restructure created campaign</label>
                        </div>

                        <div className="mb-0">
                          <span className="text-sm">Create campaigns with:</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            id="name"
                            defaultValue="0"
                            className="w-10 text-center text-sm"
                          />
                          <span className="text-sm">AdSets and</span>
                          <Input
                            id="name"
                            defaultValue="0"
                            className="w-10 text-center text-sm"
                          />
                          <span className="text-sm">Ads for each AdSet</span>
                        </div>

                        <div className="text-sm">
                          A total of <span className="font-medium">{adSets}</span> Campaigns, <span className="font-medium">{adSets}</span> AdSets and <span className="font-medium">{ads}</span> Ads will be created
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <div>
                  {/* AdSets and Ads section */}
                  <Card>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center gap-2">
                        <Database className="h-8 w-8 bg-blue-600 text-white p-1 rounded" />
                        <CardTitle>AdSets And Ads - Variations</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <div className="space-y-4">
                        {viewCampaignId > -1 && <>
                          <div className="flex items-start gap-2 bg-blue-50 p-4 rounded-lg">
                            <Lightbulb className="h-5 w-5 text-blue-600 mt-1 flex-shrink-0" />
                            <p className="text-sm">
                              Here, you can toggle through different combinations of AdSets and Ads to customize your campaign. Turn off combinations you don&apos;t like and tailor your advertising strategy to perfection.
                            </p>
                          </div>
                        </>}

                        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 bg-gray-50 rounded-md">
                            <div className="flex items-center gap-2">
                              <Database className="h-4 w-4 text-blue-600" />
                              <span className="font-medium">New AdSet</span>
                              {/* <span className="text-gray-500 text-sm">(AdSet Variations: 1)</span> */}
                            </div>
                            {/* {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />} */}
                          </CollapsibleTrigger>

                          <CollapsibleContent>

                            <div className="flex gap-3 pl-2  bg-gray-50">
                              <div className="w-2/3 ">
                                {viewCampaignId == -1 &&
                                  <div className="border bg-white rounded-lg p-3 mb-3">
                                    <div className="w-full flex items-center justify-between mb-2">
                                      <span className="text-sm font-medium">New AdSet Variations (9)</span>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                      >
                                        <Edit className="w-4 h-4" />
                                      </Button>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2">
                                      <div className="">
                                        <div className="flex items-start gap-1">
                                          <span className="text-sm">Budgets:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">$10</Badge><Badge variant="secondary">$20</Badge><Badge variant="secondary">$100</Badge></span>
                                        </div>
                                      </div>
                                      <div className="">
                                        <div className="flex items-start gap-1">
                                          <span className="text-sm text-nowrap">Saved audiences:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">MPTE - ZPS - FRESHER | Pokdeng</Badge><Badge variant="secondary">Chinchón | card game segment</Badge><Badge variant="secondary">Chinchón ver 1</Badge></span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>}

                                {viewCampaignId > -1 && <>
                                  <div className="pt-3 pl-2 bg-gray-50 pb-2">
                                    <h3 className="text-sm font-medium mb-0">Variations (3)</h3>
                                  </div>
                                  {Array.from({ length: 3 }).map((_, i) => (
                                    <div key={`adset-${i}`} className="border bg-white rounded-lg p-3 mb-3">
                                      <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                          <Switch checked />
                                          <span className="text-sm font-medium">New AdSet</span>
                                        </div>

                                      </div>

                                      <div className="flex gap-4">
                                        <div className="flex w-[100px] items-start gap-1">
                                          <span className="text-sm">Budget:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">$10</Badge></span>
                                        </div>
                                        <div className="flex flex-warp items-start gap-1">
                                          <span className="text-sm">Saved audiences:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">Chinchón | card game segment</Badge></span>
                                        </div>

                                      </div>
                                    </div>
                                  ))}</>}
                              </div>

                              <div className="w-1/3 ">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-sm font-medium">
                                    Ad Group - <span className="text-gray-500">Variations (2)</span>
                                  </h4>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                  >
                                    <PlusIcon className="w-4 h-4" />
                                  </Button>
                                </div>

                                {viewCampaignId == -1 && <>
                                  {Array.from({ length: 2 }).map((_, i) => (
                                    <div key={`ad-${i}`} className="border bg-white rounded-lg p-3 mb-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          {/* <Switch checked /> */}
                                          <span className="text-sm font-medium">New Ad Group #{i + 1}</span>
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                        >
                                          <XIcon className="w-4 h-4" />
                                        </Button>
                                        {/* <button className="text-sm text-blue-600 flex items-center gap-1">
                                        Show More <ChevronDown className="h-3 w-3" />
                                      </button> */}
                                      </div>

                                      <div className="flex mt-2">
                                        {/* <div className="flex-1">
                                        <div className="space-y-2">
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Name:</span>
                                            <span className="text-sm text-gray-600">New Ad</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Link URL:</span>
                                            <span className="text-sm text-gray-600 truncate">http://theopt...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Pixel:</span>
                                            <span className="text-sm text-gray-600 truncate">630572961445...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Facebook Page:</span>
                                            <span className="text-sm text-gray-600">3089...</span>
                                          </div>
                                        </div>
                                      </div> */}
                                        <div className="flex gap-2">
                                          <div className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-11.fna.fbcdn.net/v/t45.1600-4/476278784_120213975390280705_923284810709447616_n.png?_nc_cat=105&ccb=1-7&_nc_ohc=pcMRScYw2mUQ7kNvwFwnPiw&_nc_oc=AdlLy2SEl63ONJ7cuBB_aaRKmZudOQuGmQbdtzGHCyLNsgdeF_lJ-JesMg3KBW5kyqs&_nc_zt=1&_nc_ht=scontent.fsgn2-11.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=4c02d7&_nc_sid=58080a&oh=00_AfG5UjtLCFbE0OQxsUVPPgNi7kHOnt7SWK4T_0AFLyroHg&oe=68028355" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                          <div className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-4.fna.fbcdn.net/v/t15.13418-10/485039517_1177219850472226_5576381057960095426_n.jpg?_nc_cat=101&ccb=1-7&_nc_ohc=s_BMXghOjh0Q7kNvwFKCdBk&_nc_oc=AdnIXU6C8MBjNyjVgz6LtQ4ISKqtKmI8x7l3B3XyXRIE0NxWx7fD2UQnCqRdCN5P3YM&_nc_zt=23&_nc_ht=scontent.fsgn2-4.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=1727f7&_nc_sid=58080a&oh=00_AfFTwplU6CU-lBTxo-j0uFUxXms8U2NrjiBTK979GXynWw&oe=68028732" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                          <div className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-8.fna.fbcdn.net/v/t15.13418-10/481666295_508455222088565_3620879563336137060_n.jpg?_nc_cat=102&ccb=1-7&_nc_ohc=b7S5Sau6yPgQ7kNvwGqweqY&_nc_oc=Adln6F6SNw5hlo0-xCyrlWJJy_XsdTpK2eyt4plWFDKy8ieNEOSbuTIA8Gq04kUqs3c&_nc_zt=23&_nc_ht=scontent.fsgn2-8.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=1727f7&_nc_sid=58080a&oh=00_AfHMyWOsHqciN_iG7pRM5r-KCxqCxjuP4GBF3OnFvIqnvQ&oe=680270EB" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </>}
                                {viewCampaignId > -1 && <>
                                  {Array.from({ length: 2 }).map((_, i) => (
                                    <div key={`ad-${i}`} className="border bg-white rounded-lg p-3 mb-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <Switch checked />
                                          <span className="text-sm font-medium">New Ad Group #{i + 1}</span>
                                        </div>
                                        {/* <Button
                                          variant="ghost"
                                          size="sm"
                                        >
                                          <XIcon className="w-4 h-4" />
                                        </Button> */}
                                        {/* <button className="text-sm text-blue-600 flex items-center gap-1">
                                        Show More <ChevronDown className="h-3 w-3" />
                                      </button> */}
                                      </div>

                                      <div className="flex mt-2">
                                        {/* <div className="flex-1">
                                        <div className="space-y-2">
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Name:</span>
                                            <span className="text-sm text-gray-600">New Ad</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Link URL:</span>
                                            <span className="text-sm text-gray-600 truncate">http://theopt...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Pixel:</span>
                                            <span className="text-sm text-gray-600 truncate">630572961445...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Facebook Page:</span>
                                            <span className="text-sm text-gray-600">3089...</span>
                                          </div>
                                        </div>
                                      </div> */}
                                        <div className="flex gap-2">
                                          <div className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-11.fna.fbcdn.net/v/t45.1600-4/476278784_120213975390280705_923284810709447616_n.png?_nc_cat=105&ccb=1-7&_nc_ohc=pcMRScYw2mUQ7kNvwFwnPiw&_nc_oc=AdlLy2SEl63ONJ7cuBB_aaRKmZudOQuGmQbdtzGHCyLNsgdeF_lJ-JesMg3KBW5kyqs&_nc_zt=1&_nc_ht=scontent.fsgn2-11.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=4c02d7&_nc_sid=58080a&oh=00_AfG5UjtLCFbE0OQxsUVPPgNi7kHOnt7SWK4T_0AFLyroHg&oe=68028355" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                          <div className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-4.fna.fbcdn.net/v/t15.13418-10/485039517_1177219850472226_5576381057960095426_n.jpg?_nc_cat=101&ccb=1-7&_nc_ohc=s_BMXghOjh0Q7kNvwFKCdBk&_nc_oc=AdnIXU6C8MBjNyjVgz6LtQ4ISKqtKmI8x7l3B3XyXRIE0NxWx7fD2UQnCqRdCN5P3YM&_nc_zt=23&_nc_ht=scontent.fsgn2-4.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=1727f7&_nc_sid=58080a&oh=00_AfFTwplU6CU-lBTxo-j0uFUxXms8U2NrjiBTK979GXynWw&oe=68028732" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                          <div className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-8.fna.fbcdn.net/v/t15.13418-10/481666295_508455222088565_3620879563336137060_n.jpg?_nc_cat=102&ccb=1-7&_nc_ohc=b7S5Sau6yPgQ7kNvwGqweqY&_nc_oc=Adln6F6SNw5hlo0-xCyrlWJJy_XsdTpK2eyt4plWFDKy8ieNEOSbuTIA8Gq04kUqs3c&_nc_zt=23&_nc_ht=scontent.fsgn2-8.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=1727f7&_nc_sid=58080a&oh=00_AfHMyWOsHqciN_iG7pRM5r-KCxqCxjuP4GBF3OnFvIqnvQ&oe=680270EB" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </>}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
