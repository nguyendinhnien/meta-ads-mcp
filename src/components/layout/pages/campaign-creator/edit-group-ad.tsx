"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { CaseSensitiveIcon } from "lucide-react";
import { PlusCircleIcon, XIcon, InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { callToActionTypes } from "@/lib/data";
import { Textarea } from "@/components/ui/textarea";

interface EditGroupAdProps {
  openEditGroupAd: boolean;
  setOpenEditGroupAd: (open: boolean) => void;
  groupAd: any;
  handleEditGroupAd: (updatedGroupAd: any) => void;
}

export const EditGroupAd = ({
  openEditGroupAd,
  setOpenEditGroupAd,
  groupAd,
  handleEditGroupAd,
}: EditGroupAdProps) => {


  // get creativeTitles from first asset
  const defaultArray = [""];
  const titles = groupAd?.titles || defaultArray;
  const bodies = groupAd?.bodies || defaultArray;
  const creativeTitles = titles.length > 0 ? titles : defaultArray;
  const creativeBodies = bodies.length > 0 ? bodies : defaultArray;

  const callToActionDefault = groupAd?.callToAction || "INSTALL_MOBILE_APP";
  const [callToAction, setCreativeAction] = useState(callToActionDefault);

  const [primaryTexts, setPrimaryTexts] = useState<string[]>(creativeBodies);
  const [headlines, setHeadlines] = useState<string[]>(creativeTitles);
  const [openSection, setOpenSection] = useState<number>(1);
  const [name, setName] = useState(groupAd?.name || "");

  // Call to action
  const handleChangeCallToAction = (value: string) => {
    setCreativeAction(value);
  };

  // Bodies
  const addPrimaryText = () => {
    if (primaryTexts.length < 5) {
      setPrimaryTexts([...primaryTexts, ""]);
    }
  };

  // Headlines
  const addHeadline = () => {
    if (headlines.length < 5) {
      setHeadlines([...headlines, ""]);
    }
  };

  const removePrimaryText = (index: number): void => {
    if (primaryTexts.length > 1) {
      const newPrimaryTexts = [...primaryTexts];
      newPrimaryTexts.splice(index, 1);
      setPrimaryTexts(newPrimaryTexts);
    }
  };

  const removeHeadline = (index: number): void => {
    if (headlines.length > 1) {
      const newHeadlines = [...headlines];
      newHeadlines.splice(index, 1);
      setHeadlines(newHeadlines);
    }
  };

  interface TextUpdateParams {
    index: number;
    value: string;
  }

  const updatePrimaryText = ({ index, value }: TextUpdateParams): void => {
    const newPrimaryTexts = [...primaryTexts];
    newPrimaryTexts[index] = value;
    setPrimaryTexts(newPrimaryTexts);
  };

  const updateHeadline = ({ index, value }: TextUpdateParams): void => {
    const newHeadlines = [...headlines];
    newHeadlines[index] = value;
    setHeadlines(newHeadlines);
  };

  const handleSave = () => {
    handleEditGroupAd({
      ...groupAd,
      titles: headlines,
      bodies: primaryTexts,
      callToAction,
      name
    });
    setOpenEditGroupAd(false);
  };

  return (
    <div className="relative h-full w-full">
      <Dialog open={openEditGroupAd} onOpenChange={setOpenEditGroupAd}>
        <DialogContent className="mx-auto min-h-[70vh] w-[90vw] p-0 sm:max-w-9/10">
          <div className="flex gap-4">
            <div className="w-[230px] border-r border-gray-300 bg-gray-100/60 p-4 shadow-lg">
              <h5 className="font-bold">Group ad</h5>
              <div className="mt-2">
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={openSection === 1}>
                      <a href="#" onClick={() => setOpenSection(1)}>
                        <CaseSensitiveIcon />
                        <span>Text</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </div>
            </div>
            <div className="w-full space-y-6 py-4">
              {/* Text Section */}
              <div className={cn(openSection === 1 ? "block" : "hidden")}>
                <DialogTitle className="ms-4">Text</DialogTitle>
                <DialogDescription className="ms-4 mb-4 text-sm text-gray-500">
                  Add multiple text options and we&apos;ll show the one we predict will perform
                  best when your ad is delivered.<br />
                  Default text of each asset will be used if no options are provided.

                </DialogDescription>
                <div className="max-h-[65vh] overflow-auto p-4">
                  {/* Primary Text Section */}
                  <div className="mb-6 max-w-[400px]">



                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-medium">Name Ad Group</span>
                      </div>
                      <span className="text-xs text-gray-500">This name is temporary</span>
                    </div>
                    <div className="mb-2 flex items-center">
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Name your ad group"
                        className="flex-1"
                      />
                    </div>



                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-medium">Primary text</span>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <InfoIcon className="ml-1 h-4 w-4 text-gray-400" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="w-64">Add up to 5 primary text options for your ad</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <span className="text-xs text-gray-500">{primaryTexts.length} of 5</span>
                    </div>



                    {primaryTexts.map((text, index) => (
                      <div key={`primary-${index}`} className="mb-2 flex items-center">
                        <Textarea rows={1} value={text} onChange={(e) => updatePrimaryText({ index, value: e.target.value })}
                          placeholder={"Enter another option for primary text"}
                          className="flex-1" />
                        {/* <Input
                          value={text}
                          onChange={(e) => updatePrimaryText({ index, value: e.target.value })}
                          placeholder={"Enter another option for primary text"}
                          className="flex-1"
                        /> */}
                        {index >= 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removePrimaryText(index)}
                            className="ml-2"
                          >
                            <XIcon className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}

                    {primaryTexts.length < 5 && (
                      <Button variant="outline" className="mt-2" onClick={addPrimaryText}>
                        <PlusCircleIcon className="mr-2 h-4 w-4" />
                        Add text option
                      </Button>
                    )}
                  </div>

                  {/* Headline Section */}
                  <div className="mb-6 max-w-[400px]">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-medium">Headline</span>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <InfoIcon className="ml-1 h-4 w-4 text-gray-400" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="w-64">Add up to 5 headline options for your ad</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <span className="text-xs text-gray-500">{headlines.length} of 5</span>
                    </div>

                    {headlines.map((headline, index) => (
                      <div key={`headline-${index}`} className="mb-2 flex items-center">
                        <Input
                          value={headline}
                          onChange={(e) => updateHeadline({ index, value: e.target.value })}
                          placeholder="Enter another option for headline"
                          className="flex-1"
                        />
                        {index >= 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeHeadline(index)}
                            className="ml-2"
                          >
                            <XIcon className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}

                    {headlines.length < 5 && (
                      <Button variant="outline" className="mt-2" onClick={addHeadline}>
                        <PlusCircleIcon className="mr-2 h-4 w-4" />
                        Add headline option
                      </Button>
                    )}
                  </div>

                  {/* Call to Action Section */}
                  <div>
                    <div className="mb-2 flex items-center">
                      <span className="font-medium">Call to action</span>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <InfoIcon className="ml-1 h-4 w-4 text-gray-400" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="w-64">Select a call to action for your ad</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>

                    <Select
                      defaultValue={callToAction}
                      onValueChange={handleChangeCallToAction}
                    >
                      <SelectTrigger className="w-full md:w-64">
                        <SelectValue placeholder="Select a call to action" />
                      </SelectTrigger>
                      <SelectContent>
                        {callToActionTypes.map((cta) => (
                          <SelectItem key={cta.value} value={cta.value}>
                            {cta.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenEditGroupAd(false)} variant="outline">
                    Cancel
                  </Button>
                  <Button variant="default" onClick={handleSave}>
                    Save changes
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
