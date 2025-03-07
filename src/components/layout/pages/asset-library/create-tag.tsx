"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CaseSensitiveIcon, ImageIcon } from "lucide-react";
import { useApiUpload } from "@/lib/hooks/use-api-upload";
import { AssetConfig, TagConfig } from "@/lib/types";
import { useState, useEffect, useRef } from "react";
import { PlusCircle, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Crop, Replace } from "lucide-react";
import { uploadFileApi } from "@/lib/api";
import { cn } from "@/lib/utils";

import { SaveIcon } from "lucide-react";

interface CreateTagProps {
  openCreateTag: boolean;
  assetSelect: AssetConfig | null;
  setOpenCreateTag: (open: boolean) => void;
  handleSave: (asset: AssetConfig | null, tag: TagConfig) => void;
}

export const CreateTag = ({
  openCreateTag,
  setOpenCreateTag,
  handleSave,
  assetSelect,
}: CreateTagProps) => {
  if (!openCreateTag) return null;

  const [value, setValue] = useState<string>("");

  const handleCreateTag = () => {
    const tag = {
      tag: value,
    } as TagConfig;
    setOpenCreateTag(false);
    handleSave(assetSelect, tag);
  };

  return (
    <Dialog open={openCreateTag} onOpenChange={setOpenCreateTag}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create tag</DialogTitle>
          <DialogDescription>Enter your tag to apply this Asset</DialogDescription>
        </DialogHeader>
        <div className="flex items-center space-x-2">
          <div className="grid flex-1 gap-2">
            <Label htmlFor="tag" className="sr-only">
              Tag
            </Label>
            <Input
              onChange={(e) => setValue(e.target.value)}
              id="tag"
              value={value}
              placeholder="..."
            />
          </div>
          <Button type="button" size="sm" className="px-3" onClick={handleCreateTag}>
            <span className="sr-only">Apply</span>
            <SaveIcon />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
