import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TaskConfig } from "@/lib/types";
import { useSortable } from "@dnd-kit/sortable";
import { useState } from "react";

import { EditIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const UpdateCampaign = ({
  campaign,
  handleUpdateCampaign,
}: {
  campaign: any;
  handleUpdateCampaign: (campaign: any) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(campaign.name);

  const handleUpdate = () => {
    const newCampaign = {
      ...campaign,
      name,
    };
    handleUpdateCampaign(newCampaign);
    setOpen(false);
  };
  const handleUpdateApp = (appId: string) => {
    const example = {
      id: appId,
      name: "Cacheta - Pife - Jogo online",
      url: "http://play.google.com/store/apps/details?id=gsn.game.cacheta",
    };

    const newCampaign = {
      ...campaign,
      storeAppInfo: appId != "none" ? example : null,
    };
    handleUpdateCampaign(newCampaign);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <EditIcon />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[625px] max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Campaign</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input
              id="name"
              defaultValue={name}
              className="col-span-3"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="username" className="text-right">
              App - ???
            </Label>
            <Select
              defaultValue={campaign?.storeAppInfo?.id}
              onValueChange={handleUpdateApp}
            >
              <SelectTrigger className="w-[280px]">
                <SelectValue placeholder="Select new app or no change" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No change</SelectItem>
                <SelectGroup>
                  <SelectLabel>Android</SelectLabel>
                  <SelectItem value="1455621764764715">
                    Cacheta - Pife - Jogo online
                  </SelectItem>
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>iOS</SelectLabel>
                  <SelectItem value="1071441853929321">
                    La Viuda Poker Juegos ZingPlay
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleUpdate}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
