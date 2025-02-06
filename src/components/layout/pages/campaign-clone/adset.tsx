import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TaskConfig } from "@/lib/types";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useEffect, useRef } from "react";
import { ChevronDown, Edit, LayoutGridIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {Ad} from "@/components/layout/pages/campaign-clone/ad";
import Image from "next/image";

export const Adset = ({ adset }: { adset: any }) => {
  console.log(adset);

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGridIcon className="w-6 h-6" />
          <span>{adset.name}</span>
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
              <SelectItem value="automotive">BR - Automotive</SelectItem>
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
        {adset.ads.map((ad: any, index: number) => (
          <Ad ad={ad} key={`ad-${index}`}></Ad>
        ))}
      </div>
    </div>
  );
};
