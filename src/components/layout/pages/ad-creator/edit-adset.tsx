"use client";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Label } from "@/components/ui/label";

interface EditAdsetProps {
  adsetIndex: number;
  setAdsetIndex: (index: number) => void;
  adset: any;
  handleUpdateAdset: (data: any) => void;
}

export const EditAdset = ({
  adsetIndex,
  setAdsetIndex,
  adset,
  handleUpdateAdset,
}: EditAdsetProps) => {


  const [note, setNote] = useState(adset?.name ?? "");

  const handleUpdate = () => {
    handleUpdateAdset({
      name: note,
    });
    setAdsetIndex(-1);
  };

  return (
    <Dialog open={adsetIndex > -1} onOpenChange={(open) => {
      setAdsetIndex(open ? adsetIndex : -1);
    }}>
      <DialogContent className="max-w-[425px] sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>Edit Adset</DialogTitle>
          <DialogDescription>
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="note" className="text-right">
              Name
            </Label>
            <Input
              id="note"
              defaultValue={note}
              className="col-span-2"
              onChange={(e) => setNote(e.target.value)}
            />

          </div>

        </div>
        <DialogFooter>
          <Button onClick={handleUpdate}>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
