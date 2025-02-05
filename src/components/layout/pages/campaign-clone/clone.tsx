"use client";
import { useState } from "react";
import { useKeys } from "@/providers/keys-provider";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, Edit, LayoutGridIcon } from "lucide-react";
import Image from "next/image";
import { CampaignConfig, UserConfig } from "@/lib/types";
import { formatDateTime, formatCurrency, formatNumberWithThousandSeparator } from "@/lib/utils";

export const Clone = ({
  campaign,
  userInfo,
  fbCampaign,
}: {
  campaign: CampaignConfig;
  userInfo: UserConfig;
  fbCampaign: any;
}) => {
  const { keys, setKeys } = useKeys();

  // console.log(fbCampaign);
  // console.log(campaign);

  const [adAccountIdClone, setAdAccountIdClone] = useState(campaign.adAccountId);
  const handleAccountChange = (value: string) => {
    setAdAccountIdClone(value);
  };
  const [quantity, setQuantity] = useState(0);
  const handleQuantityChange = (e: any) => {
    e.preventDefault();
    setQuantity(e.target.value);
  };
  const [quantityClone, setQuantityClone] = useState(0);
  const handleUpdateQuantity = () => {
    setQuantityClone(quantity);
  };

  // create array from quantity
  const quantityArray = Array.from({ length: quantityClone }, (_, index) => index + 1);


  const [cloneCampaigns, setCloneCampaigns] = useState<any[]>([]);

  const handleAddCampaign = () => {
    const stt = cloneCampaigns.length + 1;
    const defaultCampaign = {
      name: "S|097||AND|BP|405||2024-04-22||ID|Copy Campaign " + stt,
    };
    setCloneCampaigns((campaigns) => [...campaigns, defaultCampaign]);
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header Navigation */}
      {/* <div className="flex items-center gap-2 text-sm text-gray-600">
        <span>Campaigns</span>
        <span>/</span>
        <span>Clone Campaign</span>
      </div> */}

      {/* Original Campaign Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold mb-2">Original Campaign</h2>
            <div className="text-blue-600">{fbCampaign.name}</div>
            <div className="flex gap-2 mt-4">
              <Button variant="outline" size="sm">
                Truco ?
              </Button>
              <Button variant="outline" size="sm">
                Clone #22 ?
              </Button>
            </div>
            {/* <Button
              variant="outline"
              size="sm"
              className="mt-4 flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit Campaign
            </Button> */}
          </CardContent>
        </Card>

        {/* Campaign Details */}
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold mb-4">Campaign Details</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Status</span>
                <span>{fbCampaign.status}</span>
              </div>
              <div className="flex justify-between">
                <span>Daily Budget</span>
                <span>
                  {formatCurrency(fbCampaign.stats?.total_daily_budget)}
                </span>
              </div>
              {/* <div className="flex justify-between">
                <span>Spend</span>
                <span>
                  {formatCurrency(fbCampaign.insights?.spend)}
                </span>
              </div> */}
              <div className="flex justify-between">
                <span>Created At</span>
                <span>{formatDateTime(fbCampaign.created_time)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold mb-4">Result</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Reach</span>
                <span>{formatNumberWithThousandSeparator(fbCampaign.insights?.reach)}</span>
              </div>
              <div className="flex justify-between">
                <span>Impression</span>
                <span>{formatNumberWithThousandSeparator(fbCampaign.insights?.impressions)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cost per result</span>
                <span>{formatCurrency(fbCampaign.insights?.cpc)}</span>
              </div>
              <div className="flex justify-between">
                <span>Amount spend</span>
                <span>{formatCurrency(fbCampaign.insights?.spend)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clone Configuration */}
      <div className="flex items-center gap-4 mt-8">
        <div className="flex-1">
          <h2 className="text-lg font-semibold mb-2">Copy Campaign</h2>
          <p className="text-sm text-gray-500">Configuration to copy</p>
        </div>
        <div className="flex items-center gap-4">
          <Select defaultValue={adAccountIdClone} onValueChange={handleAccountChange}>
            <SelectTrigger className="w-[300px]">
              <SelectValue placeholder="" />
            </SelectTrigger>
            <SelectContent>
              {userInfo.manageAdAccounts?.map((adAccount) => (
                <SelectItem disabled={campaign.adAccountId!=adAccount.id} key={adAccount.id} value={adAccount.id}>
                  {adAccount.name} ({adAccount.id})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* <div className="flex items-center gap-2">
            <span>Quantity</span>
            <Input type="number" className="w-20" defaultValue={quantity} onChange={handleQuantityChange} />
          </div> */}
          <Button onClick={handleAddCampaign}>Add campaign</Button>
        </div>
      </div>

      {/* Clones Section */}
      <div className="space-y-6">
        {/* Clone Cards */}
        {cloneCampaigns.map((camp,indx) => (
          <Card key={`camp-${indx}`} className="mb-4">
            <CardHeader className="pb-2 ">
              <h3 className="font-bold flex flex-row items-center gap-2">
                {camp.name}
              </h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-4XXXX">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LayoutGridIcon className="w-6 h-6" />
                    <span>Banner bản chơi ingame remake video</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select defaultValue="brazil">
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Brazil" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="brazil">Brazil</SelectItem>
                        <SelectItem value="singapore">Singapore</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select defaultValue="football">
                      <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="BR - Football" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="football">BR - Football</SelectItem>
                        <SelectItem value="automotive">
                          BR - Automotive
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm">
                      Daily Budget: 35$
                    </Button>
                    <Button variant="ghost" size="sm">
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="ms-3 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    {/* <ImageIcon className="w-6 h-6" /> */}
                    <Image
                      className="rounded-md"
                      src="/assets/images/temp/ad_1.png"
                      alt="ZPS logo"
                      width={30}
                      height={30}
                      priority
                    />
                    <span>Bàn chơi ngang</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* <ImageIcon className="w-6 h-6" /> */}
                    <Image
                      className="rounded-md"
                      src="/assets/images/temp/ad_2.png"
                      alt="ZPS logo"
                      width={30}
                      height={30}
                      priority
                    />
                    <span>Bàn chơi dọc</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* <ImageIcon className="w-6 h-6" /> */}
                    <Image
                      className="rounded-md"
                      src="/assets/images/temp/ad_3.png"
                      alt="ZPS logo"
                      width={30}
                      height={30}
                      priority
                    />
                    <span>Bàn chơi năm mới 1</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* <ImageIcon className="w-6 h-6" /> */}
                    <Image
                      className="rounded-md"
                      src="/assets/images/temp/ad_4.png"
                      alt="ZPS logo"
                      width={30}
                      height={30}
                      priority
                    />
                    <span>Bàn chơi năm mới 2</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Summary */}
        {cloneCampaigns.length>0 && <div className="flex justify-between items-center mt-8">
          <div className="grid grid-cols-3 gap-8">
            <div className="text-center">
              <div className="font-medium">Campaigns</div>
              <div className="text-2xl">{cloneCampaigns.length}</div>
            </div>
            <div className="text-center">
              <div className="font-medium">Ad sets</div>
              <div className="text-2xl">4</div>
            </div>
            <div className="text-center">
              <div className="font-medium">Ads</div>
              <div className="text-2xl">18</div>
            </div>
          </div>
          <Button className="bg-blue-700 text-white">Copy now</Button>
        </div>}
      </div>
    </div>
  );
};
