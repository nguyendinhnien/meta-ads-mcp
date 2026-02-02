import { memo, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Edit2Icon, ChevronDownIcon, Trash2Icon } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { SessionConfig } from "@/lib/types";

interface SessionItemProps {
  session: SessionConfig;
  workspaceCode: string;
  adAccountId: string;
  isAdmin: boolean;
  onSelect: (action: string, session: SessionConfig) => void;
}

export const SessionItem = memo(({
  session,
  workspaceCode,
  adAccountId,
  isAdmin,
  onSelect
}: SessionItemProps) => {
  const handleSelectAction = useCallback((e: React.MouseEvent, action: string) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect(action, session);
  }, [onSelect, session]);

  return (
    <div className="bg-muted/50 flex flex-col gap-2 rounded-xl p-4 shadow-sm">
      <Link href={`/machine/creator?sessionCode=${session.sessionCode}&workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}>
        <div className="flex cursor-pointer flex-row items-center gap-4">
          <div className="w-[180px] text-right">{formatDateTime(session.createdTime)}</div>
          <Separator orientation="vertical" />
          <div className="flex justify-between items-center gap-2 grow">
            <div>
              {session.sessionTitle}
              <div className="text-sm text-muted-foreground">
                {session.username}
              </div>
            </div>
            {isAdmin ? (
              <div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      <Edit2Icon /> Action <ChevronDownIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                    <DropdownMenuLabel>Action</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={(e) => handleSelectAction(e, "remove")}>
                        <Trash2Icon />
                        <span>Remove</span>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : null}
          </div>
        </div>
      </Link>
    </div>
  );
});

SessionItem.displayName = "SessionItem";
