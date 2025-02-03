"use client";
import { useState } from "react";
import { useKeys } from "@/providers/keys-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CopyIcon, ExternalLinkIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation"; // For Client

export const ListCampaigns = ({ id }: { id: string }) => {
  const { keys, setKeys } = useKeys();
  const router = useRouter();


  const avatarUrls = [
    "https://avatars.githubusercontent.com/u/16860528",
    "https://avatars.githubusercontent.com/u/20110627",
    "https://avatars.githubusercontent.com/u/106103625",
    "https://avatars.githubusercontent.com/u/59228569",
  ];

  const [items, setItems] = useState([1, 2, 3]);

  const [activeId, setActiveId] = useState<number | null>(null);

  const campaigns = [
    {
      campaign_platform_id: "120213495339140705",
      campaign: "A|116|XXX|AND|IN|450||2023-09-24||BR|AAA mdi",
      delivery: "Completed",
      bidStrategy: "Highest volume",
      budget: "₫200,000",
      reach: "345,252",
    },
    {
      campaign_platform_id: "234234234234",
      campaign: "A|116|XXX|AND|IN|450||2024-11-18||BR|Small Business",
      delivery: "Completed",
      bidStrategy: "Highest volume",
      budget: "₫200,000",
      reach: "345,252",
    },
    {
      campaign_platform_id: "234234234234",
      campaign: "A|116|XXX|AND|IN|450||2024-11-06||BR|Sport excl. Football",
      delivery: "Completed",
      bidStrategy: "Highest volume",
      budget: "₫200,000",
      reach: "345,252",
    },
    {
      campaign_platform_id: "",
      campaign:
        "A|116|XXX|AND|IN|450||2024-09-10||BR|LAL Most active (ingame trigger) - Copy",
      delivery: "Completed",
      bidStrategy: "Highest volume",
      budget: "₫200,000",
      reach: "345,252",
    },
    {
      campaign_platform_id: "234234234234",
      campaign:
        "A|116|XXX|AND|IN|450||2023-03-28||BR|Card core (ingame trigger)",
      delivery: "Completed",
      bidStrategy: "Highest volume",
      budget: "₫200,000",
      reach: "345,252",
    },
  ];

  const handleClone = (campaign_platform_id:string) => {
    console.log("Clone");
    router.push(`/fb/campaign-clone/?id=${campaign_platform_id}`);
  }
  const handleViewFacebook = (campaign_platform_id:string) => {
    // https://adsmanager.facebook.com/adsmanager/manage/adsets?act=301031781327416&business_id=1067440066604697&global_scope_id=1067440066604697&nav_entry_point=lep_237&selected_campaign_ids=120213495339140705&treenav=false&breakdown_regrouping=true&nav_source=no_referrer
    // Open URL
    window.open(`https://adsmanager.facebook.com/adsmanager/manage/adsets?act=301031781327416&business_id=1067440066604697&global_scope_id=1067440066604697&nav_entry_point=lep_237&selected_campaign_ids=${campaign_platform_id}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`, "_blank");
  }

  return (
    <div className="flex flex-1 flex-row gap-4 mx-4 mb-4 p-2 min-h-[100vh] rounded-xl bg-muted/30 md:min-h-min">
      <div className="p-4 bg-white rounded-xl shadow-md w-full">
        <Table>
          <TableHeader>
            <TableRow>
              {/* <TableHead>
                <Checkbox aria-label="Select All" />
              </TableHead> */}
              <TableHead>Campaign</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Delivery</TableHead>
              <TableHead>Bid strategy</TableHead>
              <TableHead>Budget</TableHead>
              <TableHead>Reach</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((campaign, index) => (
              <TableRow key={index}>
                {/* <TableCell>
                  <Checkbox aria-label={`Select ${campaign.campaign}`} />
                </TableCell> */}
                <TableCell className="text-base font-bold">{campaign.campaign}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    {campaign.campaign_platform_id &&<Button onClick={() => handleClone(campaign.campaign_platform_id)} variant="outline" size="sm">
                      <CopyIcon/>
                    </Button>}
                    {campaign.campaign_platform_id &&<Button onClick={() => handleViewFacebook(campaign.campaign_platform_id)} variant="outline" size="sm">
                      <ExternalLinkIcon/>
                    </Button>}
                  </div>
                </TableCell>
                <TableCell>{campaign.delivery}</TableCell>
                <TableCell>{campaign.bidStrategy}</TableCell>
                <TableCell>{campaign.budget}</TableCell>
                <TableCell>{campaign.reach}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
