"use client";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useKeys } from "@/providers/keys-provider";
import AvatarCircles from "@/components/ui/avatar-circles";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Item } from "@/components/layout/pages/workspace/Item";
import { TaskConfig } from "@/lib/types";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronDown,
  ChevronUp,
  Edit,
  Grid,
  LayoutGridIcon,
  ImageIcon,
} from "lucide-react";
import Image from "next/image";

export const Clone = ({ id }: { id: string }) => {
  const { keys, setKeys } = useKeys();

  const avatarUrls = [
    "https://avatars.githubusercontent.com/u/16860528",
    "https://avatars.githubusercontent.com/u/20110627",
    "https://avatars.githubusercontent.com/u/106103625",
    "https://avatars.githubusercontent.com/u/59228569",
  ];

  const [items, setItems] = useState([1, 2, 3]);

  const [activeId, setActiveId] = useState<number | null>(null);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header Navigation */}
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <span>Campaigns</span>
        <span>/</span>
        <span>Clone Campaign</span>
      </div>

      {/* Original Campaign Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold mb-2">Original Campaign</h2>
            <div className="text-blue-600">
              A|116|XXX|AND|IN|450||2024-11-18||BR| Small Business
            </div>
            <div className="flex gap-2 mt-4">
              <Button variant="outline" size="sm">
                Truco
              </Button>
              <Button variant="outline" size="sm">
                Clone #22
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit Campaign
            </Button>
          </CardContent>
        </Card>

        {/* Campaign Details */}
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold mb-4">Campaign Details</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>Completed</span>
              </div>
              <div className="flex justify-between">
                <span>Bid strategy</span>
                <span>Highest volume</span>
              </div>
              <div className="flex justify-between">
                <span>Budget</span>
                <span>d2,000,000</span>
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
                <span>34,434</span>
              </div>
              <div className="flex justify-between">
                <span>Impression</span>
                <span>23,432</span>
              </div>
              <div className="flex justify-between">
                <span>Cost per result</span>
                <span>d10,000</span>
              </div>
              <div className="flex justify-between">
                <span>Amount spend</span>
                <span>d200,000</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clone Configuration */}
      <div className="flex items-center gap-4 mt-8">
        <div className="flex-1">
          <h2 className="text-lg font-semibold mb-2">Clone Campaign</h2>
          <p className="text-sm text-gray-500">Configuration to clone</p>
        </div>
        <div className="flex items-center gap-4">
          <Select defaultValue="default">
            <SelectTrigger className="w-[300px]">
              <SelectValue placeholder="Ad account #17858828858252" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">
                Ad account #17858828858252
              </SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <span>Quantity</span>
            <Input type="number" className="w-20" defaultValue="3" />
          </div>
          <Button>Update</Button>
        </div>
      </div>

      {/* Clones Section */}
      <div className="space-y-6">
        {/* Clone Cards */}
        {[1, 2, 3].map((index) => (
          <Card key={index} className="mb-4">
            <CardHeader className="pb-2 ">
              <h3 className="font-bold flex flex-row items-center gap-2">
                A|116|XXX|AND|IN|450||2024-11-18||BR| Small Business - {index}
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
                      Set Budget: 35$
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
        <div className="flex justify-between items-center mt-8">
          <div className="grid grid-cols-3 gap-8">
            <div className="text-center">
              <div className="font-medium">Campaigns</div>
              <div className="text-2xl">3</div>
            </div>
            <div className="text-center">
              <div className="font-medium">Ad group</div>
              <div className="text-2xl">4</div>
            </div>
            <div className="text-center">
              <div className="font-medium">Ad</div>
              <div className="text-2xl">18</div>
            </div>
          </div>
          <Button className="bg-blue-700 text-white">Clone now</Button>
        </div>
      </div>
    </div>
  );
};
