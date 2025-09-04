
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";


interface ButtonClearDraftsProps {
  isLoadingCampaign: boolean;
  handleClearDrafts: () => void;
}

export const ButtonClearDrafts = ({
  isLoadingCampaign,
  handleClearDrafts
}: ButtonClearDraftsProps) => {

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          disabled={isLoadingCampaign}
          variant="ghost"
          size="sm"
          className="flex items-center gap-2"
        >
          <XIcon className="w-4 h-4" /> Discard drafts
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will discard all your drafts.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleClearDrafts}>Discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
