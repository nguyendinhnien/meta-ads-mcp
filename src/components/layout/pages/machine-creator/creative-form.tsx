import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface GameInfo {
  introduction: string;
  interest: string;
  location: string;
}

interface CreativeFormProps {
  gameInfo: GameInfo;
  handleChange: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

export function CreativeForm({ gameInfo, handleChange }: CreativeFormProps) {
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
            <Label htmlFor="creative-introduction">Introduction</Label>
            <Textarea
              id="creative-introduction"
              name="introduction"
              defaultValue={gameInfo.introduction}
              onKeyUp={handleChange}
              placeholder="Enter your detailed instructions here..."
              className="h-[100px]"
            />
          </div>
        </div>
        {/* add 2 columns here */}
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label htmlFor="creative-interest">Interest</Label>
            <Input
              id="creative-interest"
              name="interest"
              defaultValue={gameInfo.interest}
              onKeyUp={handleChange}
              placeholder="Casino, Poker, Football..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="creative-location">Location</Label>
            <Input
              id="creative-location"
              name="location"
              defaultValue={gameInfo.location}
              onKeyUp={handleChange}
              placeholder="Vietnam, Thailand, Global..."
              className="mt-1"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
