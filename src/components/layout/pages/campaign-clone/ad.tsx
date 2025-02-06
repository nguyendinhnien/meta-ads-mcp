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
import Image from "next/image";

export const Ad = ({ ad }: { ad: any }) => {
  console.log(ad);
  return (
    <div className="flex items-center gap-2">
      <Image
        className="rounded-md"
        src={ad.creative.thumbnail_url}
        alt="ZPS logo"
        width={30}
        height={30}
        priority
      />
      <span>{ad.name}</span>
    </div>
  );
};
