import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CrosshairIcon } from "lucide-react";

export const ButtonTargetingAdset = ({ adset }: { adset: any }) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <CrosshairIcon />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-[425px] sm:max-w-[525px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Targeting</DialogTitle>
          <DialogDescription>
            {/* Make changes to your adset here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        {/* Show json of adset targeting here */}
        <div className="max-h-[400px] overflow-auto">
          <pre>{JSON.stringify(adset.targeting, null, 2)}</pre>
        </div>
      </DialogContent>
    </Dialog>
  );
};
