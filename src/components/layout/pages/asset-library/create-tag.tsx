"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AssetConfig, TagConfig } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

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
  const [value, setValue] = useState<string>("");

  const handleCreateTag = () => {
    const tag = {
      tag: value,
    } as TagConfig;
    setOpenCreateTag(false);
    handleSave(assetSelect, tag);
  };

  if (!openCreateTag) return null;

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
              onChange={(e) => {
                const filteredValue = e.target.value.replace(/[^a-zA-Z0-9_-]/g, "");
                setValue(filteredValue);
              }}
              id="tag"
              value={value}
              placeholder="..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateTag();
                }
              }}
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
