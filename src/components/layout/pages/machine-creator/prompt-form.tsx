import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { XIcon, InfoIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { SparklesIcon } from "@/components/animate-ui/icons/sparkles"
import { InspectIdeaDialog } from "./inspect-idea-dialog";
import { GameConfig } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PromptFormProps {
  promptInstruction: string;
  setPromptInstruction: (value: string) => void;
  selectedTags: string[];
  availableTags: string[];
  handleTagToggle: (tag: string) => void;
  handleClearAllTags: () => void;
  setHasUnsavedChanges: (value: boolean) => void;
  gameDetail?: GameConfig;
}

export function PromptForm({
  promptInstruction,
  setPromptInstruction,
  selectedTags,
  availableTags,
  handleTagToggle,
  handleClearAllTags,
  setHasUnsavedChanges,
  gameDetail,
}: PromptFormProps) {

  const handleAppendIdea = (idea: string) => {
    const newInstruction = promptInstruction ? `${promptInstruction}\n${idea}` : idea;
    setPromptInstruction(newInstruction);
    setHasUnsavedChanges(true);
  };
  return (
    <div className="w-full border rounded-lg bg-white dark:bg-white/10 shadow-sm">
      <div className="p-4 pt-3 flex flex-col ">
        <div className="flex-1 flex flex-col">
          <div className="flex-1">
            <div className="mb-2 flex items-center justify-between">
              <Label htmlFor="instruction-prompt">Instruction Prompt</Label>

              <InspectIdeaDialog handleAppendIdea={handleAppendIdea} />
            </div>

            <Textarea
              id="instruction-prompt"
              value={promptInstruction}
              onChange={(e) => {
                setPromptInstruction(e.target.value);
                setHasUnsavedChanges(true);
              }}
              placeholder="Enter your detailed instructions here..."
              className="h-22.5"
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

          {/* Tags Section */}
          <div className="mt-2 space-y-3">
            <div className="flex items-center justify-between">
              {/* Placeholder for future options */}
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
              {/* <Button
                variant="outline"
                size="sm"
                onClick={handleClearAllTags}
                disabled={selectedTags.length === 0}
                className="h-7 px-2 text-xs text-red-600 hover:text-red-700 dark:text-primary"
              >
                <XIcon className="w-3 h-3 mr-1" />
                Clear
              </Button> */}
              {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <Badge
                    key={tag}
                    variant={isSelected ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer text-xs px-2 py-1 transition-colors",
                      isSelected
                        ? "bg-blue-500 text-white hover:bg-blue-600 dark:bg-blue-500/20"
                        : "hover:bg-gray-100"
                    )}
                    onClick={() => {
                      handleTagToggle(tag);
                      setHasUnsavedChanges(true);
                    }}
                  >
                    {tag}
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
