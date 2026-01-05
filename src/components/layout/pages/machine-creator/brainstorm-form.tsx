import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GameConfig } from "@/lib/types";

interface GameInfo {
  introduction: string;
  interest: string;
  location: string;
}

interface BrainstormFormProps {
  gameInfo: GameInfo;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  gameDetail?: GameConfig;
}

export function BrainstormForm({ gameInfo, handleChange, gameDetail }: BrainstormFormProps) {
  return (
    <div className="w-full border rounded-lg bg-white dark:bg-white/10 shadow-sm">
      <div className="p-4 pt-3 flex flex-col ">
        <div className="flex-1 flex flex-col">
          <div className="flex-1">
            <Label htmlFor="brainstorm-introduction">Idea</Label>
            <Textarea
              id="brainstorm-introduction"
              name="introduction"
              value={gameInfo.introduction}
              onChange={handleChange}
              placeholder="Enter your main idea here..."
              className="h-25"
            />
            {gameDetail && gameDetail.introduction ? <div className="text-sm mb-1">Included game introduction</div> : ""}
          </div>
        </div>
        {/* add 2 columns here */}
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label htmlFor="brainstorm-interest">Interest</Label>
            <Input
              id="brainstorm-interest"
              name="interest"
              value={gameInfo.interest}
              onChange={handleChange}
              placeholder="Casino, Poker, Football..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="brainstorm-location">Location</Label>
            <Input
              id="brainstorm-location"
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
