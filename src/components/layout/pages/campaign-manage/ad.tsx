import { EllipsisIcon, PencilIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Ad = ({
  ad,
  indx3,
  handleRemoveAd,
}: {
  ad: any;
  indx3: number;
  handleRemoveAd: (id: number) => void;
}) => {
  const handleRemove = () => {
    handleRemoveAd(indx3);
  };

  return (
    <div className="group relative">
      <div className="flex items-center gap-2">
        <Image
          className="rounded-md"
          src={ad.creative.thumbnail_url}
          alt="ZPS logo"
          width={30}
          height={30}
          priority
        />
        <small>{ad.name}</small>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="invisible absolute top-0 right-0 z-999 bg-white group-hover:visible"
          >
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-36">
          <DropdownMenuGroup>
            {/* <DropdownMenuItem>
              <PencilIcon />
              <span>Edit</span>
            </DropdownMenuItem> */}
            <DropdownMenuItem className="text-red-700" onClick={handleRemove}>
              <TrashIcon />
              <span>Remove</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
