import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GameConfig } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InfoIcon } from "lucide-react";
interface GameInfo {
  introduction: string;
  interest: string;
  location: string;
}

interface CreativeFormProps {
  gameInfo: GameInfo;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  gameDetail?: GameConfig;
}

export function CreativeForm({ gameInfo, handleChange, gameDetail }: CreativeFormProps) {
  return (
    <div className="w-full border rounded-lg bg-white dark:bg-white/10 shadow-sm">
      <div className="p-4 pt-3 flex flex-col ">
        {/* <div className="flex-1 flex flex-col">
          <div className="flex-1">
            <Label htmlFor="creative-name">Name</Label>
            <Input
              name="name"
              defaultValue={gameInfo.name}
              onKeyUp={handleChange}
              id="creative-name"
              placeholder="Enter the creative name"
              className="mt-1"
            />
          </div>
        </div> */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1">
            <Label htmlFor="creative-introduction">Idea</Label>
            <Textarea
              id="creative-introduction"
              name="introduction"
              value={gameInfo.introduction}
              onChange={handleChange}
              placeholder="Enter your main idea here..."
              className="h-25"
            />
            {gameDetail && gameDetail.introduction ? (
              <div className="text-xs mt-1 mb-1 flex items-center gap-1.5">
                <span>Included game introduction</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <InfoIcon className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-md">
                      <p className="text-sm">{gameDetail.introduction}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            ) : ""}
          </div>
        </div>
        {/* add 2 columns here */}
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label htmlFor="creative-interest">Interest</Label>
            <Input
              id="creative-interest"
              name="interest"
              value={gameInfo.interest}
              onChange={handleChange}
              placeholder="Casino, Poker, Football..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="creative-location">Location</Label>
            <Input
              id="creative-location"
              name="location"
              value={gameInfo.location}
              onChange={handleChange}
              placeholder="Vietnam, Thailand, Global..."
              className="mt-1"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
