"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CaseSensitiveIcon, ImageIcon } from "lucide-react";
import { PlusCircle, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Crop, Replace } from "lucide-react";
import { useState, useEffect } from "react";
import { AssetConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

interface EditCreativeProps {
  openEditCreative: boolean;
  setOpenEditCreative: (open: boolean) => void;
  assetsEdit: AssetConfig[];
  handleSave: (assets: AssetConfig[]) => void;
}

export const EditCreative = ({
  openEditCreative,
  setOpenEditCreative,
  assetsEdit,
  handleSave,
}: EditCreativeProps) => {
  if (!openEditCreative) return null;

  const callToActionTypes = [
    { value: "INSTALL_MOBILE_APP", label: "Install now" },
    { value: "LEARN_MORE", label: "Learn more" },
    { value: "SIGN_UP", label: "Sign up" },
    { value: "SHOP_NOW", label: "Shop now" },
  ];

  // get creativeTitles from first asset
  const defaultArray = [""];
  const titles = assetsEdit[0]?.creativeTitles || defaultArray;
  const bodies = assetsEdit[0]?.creativeBodies || defaultArray;
  const creativeTitles = titles.length > 0 ? titles : defaultArray;
  const creativeBodies = bodies.length > 0 ? bodies : defaultArray;

  const creativeAction = assetsEdit[0]?.creativeAction || "INSTALL_MOBILE_APP";

  const [primaryTexts, setPrimaryTexts] = useState(creativeBodies);
  const [headlines, setHeadlines] = useState(creativeTitles);
  const [openSection, setOpenSection] = useState(1);
  const [assets, setAssets] = useState(assetsEdit);

  const addPrimaryText = () => {
    if (primaryTexts.length < 5) {
      setPrimaryTexts([...primaryTexts, ""]);
    }
  };

  const addHeadline = () => {
    if (headlines.length < 5) {
      setHeadlines([...headlines, ""]);
    }
  };

  const removePrimaryText = (index: number): void => {
    if (primaryTexts.length > 1) {
      const newTexts = [...primaryTexts];
      newTexts.splice(index, 1);
      setPrimaryTexts(newTexts);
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
    const newTexts = [...primaryTexts];
    newTexts[index] = value;
    setPrimaryTexts(newTexts);
    // change field creativeBodies in all items of assets
    const newAssets = assets.map((asset) => {
      return { ...asset, creativeBodies: newTexts };
    });
    setAssets(newAssets);
  };

  const updateHeadline = ({ index, value }: TextUpdateParams): void => {
    const newHeadlines = [...headlines];
    newHeadlines[index] = value;
    setHeadlines(newHeadlines);

    // change field creativeTitles in all items of assets
    const newAssets = assets.map((asset) => {
      return { ...asset, creativeTitles: newHeadlines };
    });
    setAssets(newAssets);
  };

  return (
    <div className="relative h-full w-full">
      <Dialog open={openEditCreative} onOpenChange={setOpenEditCreative}>
        <DialogContent className="mx-auto min-h-[70vh] w-[90vw] p-0 sm:max-w-9/10">
          {assetsEdit && (
            <div className="flex gap-4">
              <div className="w-[230px] border-r border-gray-300 bg-gray-100/60 p-4 shadow-lg">
                <h5 className="font-bold">Set up your creative</h5>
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
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild isActive={openSection === 2}>
                        <a href="#" onClick={() => setOpenSection(2)}>
                          <ImageIcon />
                          <span>Placements</span>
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
                    Add multiple text options and we'll show the one we predict will perform best
                    when your ad is delivered.
                  </DialogDescription>
                  <div className="max-h-[65vh] overflow-auto p-4">
                    {/* Primary Text Section */}
                    <div className="mb-6 max-w-[400px]">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center">
                          <span className="font-medium">Primary text</span>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="ml-1 h-4 w-4 text-gray-400" />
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
                          <Input
                            value={text}
                            onChange={(e) => updatePrimaryText({ index, value: e.target.value })}
                            placeholder={"Enter another option for primary text"}
                            className="flex-1"
                          />
                          {index >= 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removePrimaryText(index)}
                              className="ml-2"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}

                      {primaryTexts.length < 5 && (
                        <Button variant="outline" className="mt-2" onClick={addPrimaryText}>
                          <PlusCircle className="mr-2 h-4 w-4" />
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
                                <Info className="ml-1 h-4 w-4 text-gray-400" />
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
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}

                      {headlines.length < 5 && (
                        <Button variant="outline" className="mt-2" onClick={addHeadline}>
                          <PlusCircle className="mr-2 h-4 w-4" />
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
                              <Info className="ml-1 h-4 w-4 text-gray-400" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="w-64">Select a call to action for your ad</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>

                      <Select defaultValue={creativeAction}>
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
                    <Button onClick={() => setOpenEditCreative(false)} variant="outline">
                      Cancel
                    </Button>
                    <Button variant="default" onClick={() => setOpenSection(2)}>
                      Next
                    </Button>
                  </div>
                </div>
                <div className={cn(openSection === 2 ? "block" : "hidden")}>
                  <DialogTitle className="ms-4">Select media for placements</DialogTitle>
                  <div className="max-h-[65vh] overflow-auto p-4">
                    <div className="mb-4 text-sm text-gray-500">
                      We evaluated your image to fill the placement when we think it may perform
                      better. You can upload new media for each placement.
                    </div>

                    {assets.map((asset) => {
                      const { creativePlacements } = asset;
                      const square = creativePlacements.find(
                        (placement) => placement.placement === "1:1",
                      );
                      const vertical = creativePlacements.find(
                        (placement) => placement.placement === "9:16",
                      );
                      const horizontal = creativePlacements.find(
                        (placement) => placement.placement === "1.91:1",
                      );
                      return (
                        <div
                          className="mx-auto flex w-full flex-col items-start gap-8 lg:flex-row"
                          key={asset.assetCode}
                        >
                          {/* Square Format Section */}
                          <Card className="w-full lg:w-1/3">
                            <CardContent className="p-4">
                              <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-md mb-2 font-semibold">
                                  Square
                                  <span className="ml-2 text-sm text-gray-500">1:1</span>
                                </h3>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex items-center gap-1"
                                >
                                  <Replace className="h-4 w-4" />
                                  <span>Replace</span>
                                </Button>
                              </div>

                              <div className="relative aspect-square overflow-hidden rounded bg-gray-200">
                                <img
                                  src={square?.filePath || "/api/placeholder/480/480"}
                                  alt="Square format preview"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            </CardContent>
                          </Card>

                          {/* Vertical Format Section */}
                          <Card className="w-full lg:w-1/3">
                            <CardContent className="p-4">
                              <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-md mb-2 font-semibold">
                                  Vertical<span className="ml-2 text-sm text-gray-500">9:16</span>
                                </h3>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex items-center gap-1"
                                >
                                  <Replace className="h-4 w-4" />
                                  <span>Replace</span>
                                </Button>
                              </div>

                              <div className="relative aspect-[9/16] overflow-hidden rounded bg-gray-200">
                                <img
                                  src="/api/placeholder/270/480"
                                  alt="Vertical format preview"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            </CardContent>
                          </Card>

                          {/* Horizontal Format Section */}
                          <Card className="w-full lg:w-1/3">
                            <CardContent className="p-4">
                              <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-md mr-2 mb-2 font-semibold">
                                  Horizontal
                                  <span className="ml-2 text-sm text-gray-500">1.91:1</span>
                                </h3>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex items-center gap-1"
                                >
                                  <Replace className="h-4 w-4" />
                                  <span>Replace</span>
                                </Button>
                              </div>

                              <div className="relative aspect-[1.91/1] overflow-hidden rounded bg-gray-200">
                                <img
                                  src="/api/placeholder/480/250"
                                  alt="Horizontal format preview"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-end gap-2 pr-4">
                    <Button onClick={() => setOpenEditCreative(false)} variant="outline">
                      Cancel
                    </Button>
                    <Button variant="default" onClick={() => handleSave(assets)}>
                      Save
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
