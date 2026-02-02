"use client";

import { PopoverProps } from "@radix-ui/react-popover";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import * as React from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { GameConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

interface GameSelectorProps extends PopoverProps {
  games?: GameConfig[];
  handleChangeGame: (gameId: string) => void;
  handleChangeGameName?: (gameName: string) => void;
  defaultGameId: string;
  isActive?: boolean;
  allGamesTxt?: string;
}

export function GameSelector({
  games,
  handleChangeGame,
  handleChangeGameName,
  defaultGameId,
  isActive = false,
  allGamesTxt = "All games",
  ...props
}: GameSelectorProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedGame, setSelectedGame] = React.useState<GameConfig | undefined>(
    games?.find((account) => account.appNameID === defaultGameId),
  );

  React.useEffect(() => {
    if (!games || games.length === 0) {
      setSelectedGame(undefined);
      return;
    }
    if (defaultGameId) {
      setSelectedGame(games.find((game) => game.appNameID === defaultGameId));
    } else {
      setSelectedGame(undefined);
    }
  }, [defaultGameId, games]);

  const handleChangeGameLocal = (game: GameConfig) => () => {
    handleChangeGame(game.appNameID);
    handleChangeGameName?.(game.appName);
    setSelectedGame(game);
    setOpen(false);
  };
  const handleClear = () => {
    handleChangeGame("");
    handleChangeGameName?.("");
    setSelectedGame(undefined);
    setOpen(false);
  };

  if (!games || games.length === 0) return null;

  return (
    <Popover open={open} onOpenChange={setOpen} {...props}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a account..."
          aria-expanded={open}
          className={cn("flex-1 justify-between md:max-w-25 lg:max-w-75", isActive ? "bg-white dark:bg-slate-800" : "")}
        >
          <span className="max-w-[80%] truncate text-left">
            {selectedGame ? `${selectedGame.appNameID} - ${selectedGame.appName}` : allGamesTxt}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-50 p-0">
        <Command>
          <CommandInput placeholder="Search games..." />
          <CommandList>
            <CommandEmpty>No games found.</CommandEmpty>
            <CommandGroup heading="Games">
              <CommandItem onSelect={handleClear}>
                {allGamesTxt}
                <CheckIcon className={cn("ml-auto", !selectedGame ? "opacity-100" : "opacity-0")} />
              </CommandItem>
              {games.map((game) => (
                <CommandItem key={game.appNameID} onSelect={handleChangeGameLocal(game)}>
                  {game.appNameID} - {game.appName}
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedGame?.appNameID === game.appNameID ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
            {/* <CommandGroup className="pt-0">
              <CommandItem onSelect={() => router.push("/examples")}>More examples</CommandItem>
            </CommandGroup> */}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}