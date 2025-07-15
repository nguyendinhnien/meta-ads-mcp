import { CopyIcon, } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from 'sonner';

export default function CopyId({id}: { id: any }) {
  if (!id) {
    return null; // or handle the case where id is not provided
  }
  return <Button variant={"ghost"} className="size-5" size="icon" onClick={(e) => {
    e.stopPropagation();
    e.preventDefault();
    navigator.clipboard.writeText(id);
    toast.success("ID copied to clipboard");
  }}>
    <CopyIcon className="h-4 w-4 text-primary" />
  </Button>
}