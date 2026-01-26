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
import { CaseSensitiveIcon, WandSparklesIcon, Loader2Icon } from "lucide-react";
import { PlusCircleIcon, XIcon, InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { callToActionTypes } from "@/lib/data";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AdvantageCreativeConfig, AssetConfig } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { useApiAI } from "@/lib/hooks/use-api-ai";
// import { CreativeNode } from "../machine-creator/types";
import ConfirmAlert from "@/components/custom/confirm-alert";
import { toast } from "sonner";


interface EditGroupAdProps {
  openEditGroupAd: boolean;
  setOpenEditGroupAd: (open: boolean) => void;
  groupAd: any;
  handleEditGroupAd: (updatedGroupAd: any, applyAll?: boolean) => void;
  advantageCreatives?: AdvantageCreativeConfig[];
  defaultAssetsSelected?: AssetConfig[];
  workspaceCode: string;
}

export const EditGroupAd = ({
  openEditGroupAd,
  setOpenEditGroupAd,
  groupAd,
  handleEditGroupAd,
  advantageCreatives,
  defaultAssetsSelected,
  workspaceCode,
}: EditGroupAdProps) => {

  const customPromptRef = useRef<HTMLTextAreaElement | null>(null);
  const { isLoadingGenerate, doAIMachineGenerateText } = useApiAI();


  // get creativeTitles from first asset
  const defaultArray = [""];
  const titles = groupAd?.titles || defaultArray;
  const bodies = groupAd?.bodies || defaultArray;
  const creativeTitles = titles.length > 0 ? titles : defaultArray;
  const creativeBodies = bodies.length > 0 ? bodies : defaultArray;
  const [advantageCreative, setAdvantageCreative] = useState<AdvantageCreativeConfig[]>(groupAd?.advantageCreative || []);

  const callToActionDefault = groupAd?.callToAction || "INSTALL_MOBILE_APP";
  const [callToAction, setCreativeAction] = useState(callToActionDefault);

  const [primaryTexts, setPrimaryTexts] = useState<string[]>(creativeBodies);
  const [headlines, setHeadlines] = useState<string[]>(creativeTitles);
  const [openSection, setOpenSection] = useState<number>(1);
  const [name, setName] = useState(groupAd?.name || "");
  const [checkedAll, setCheckedAll] = useState(advantageCreative.length == advantageCreatives?.length);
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
      name,
      advantageCreative: advantageCreative
    });
    setOpenEditGroupAd(false);
  };
  const handleSaveAll = () => {

    handleEditGroupAd({
      name,
      titles: headlines,
      bodies: primaryTexts,
      callToAction,
      advantageCreative: advantageCreative
    }, true);
    setOpenEditGroupAd(false);
  };

  const handleChangeAdvantageCreative = (code: string, isEnabled: boolean) => {
    let newAdvantageCreative: AdvantageCreativeConfig[];
    if (isEnabled) {
      // Add the enhance if not present
      newAdvantageCreative = [
        ...advantageCreative.filter((ac: any) => ac.code !== code),
        { code: code, customize: {} } as AdvantageCreativeConfig,
      ];
    } else {
      // Remove the enhance if present
      newAdvantageCreative = advantageCreative.filter((ac: any) => ac.code !== code);
    }
    setAdvantageCreative(newAdvantageCreative);
    setCheckedAll(newAdvantageCreative.length === advantageCreatives?.length);
  };

  // Generate AI Text
  const [openConfirm, setOpenConfirm] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");

  const handleAiGenerateText = () => {

    if (!customPrompt || customPrompt.trim() === "") {
      toast.error("Please enter a custom prompt to guide AI.");
      customPromptRef.current?.focus();
      return;
    }

    if (primaryTexts.length > 0 || headlines.length > 0) {
      if (primaryTexts[0] !== "" || headlines[0] !== "") {
        setOpenConfirm(true);
        return;
      }
    }
    processGenerateText();
  }

  const processGenerateText = async () => {

    const assetCode = defaultAssetsSelected && defaultAssetsSelected.length > 0 ? defaultAssetsSelected[0].assetCode : "";
    if (!assetCode) {
      return;
    }

    const options = {};
    // Call API to create prompts based on creative inputs
    const responseData = await doAIMachineGenerateText({
      action: "generate_ad_text",
      customPrompt,
      workspaceCode,
      assetCode,
      options,
    });
    if (responseData?.error) {
      return;
    }

    // setName(responseData.name || "");
    setPrimaryTexts(responseData.primaryTexts || []);
    setHeadlines(responseData.headlines || []);
    /* const name = responseData.name;
    const primaryTexts = responseData.primaryTexts;
    const headlines = responseData.headlines; */
  }

  // Get Prompt from defaultAssetsSelected
  const getPromptFromAssets = () => {
    if (!defaultAssetsSelected || defaultAssetsSelected.length === 0) {
      return [];
    }
    const imageAsset = defaultAssetsSelected[0];
    if (imageAsset && imageAsset.metaData && imageAsset.metaData.prompt) {
      return imageAsset.metaData.prompt;
    }
    return [];
  };
  const prompts = getPromptFromAssets();

  if (!advantageCreatives || advantageCreatives.length === 0) {
    return (
      <div className="p-4">
        <p className="text-gray-500">No advantage creatives available.</p>
      </div>
    );
  }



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
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={openSection === 2}>
                      <a href="#" onClick={() => setOpenSection(2)}>
                        <WandSparklesIcon />
                        <span>Advantage+ Creative</span>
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
                <div className="max-h-[70vh] overflow-auto p-4">
                  <div className="flex gap-4 justify-between">
                    <div className="min-w-[450px]">
                      {/* Primary Text Section */}
                      <div className="mb-6 ">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center">
                            <span className="font-medium">Name Ad Group</span>
                          </div>
                          {
                            // check name contain "Ad Group #" pattern then show
                            /Ad Group #/.test(name) && (
                              <span className="text-xs text-gray-500">This name is temporary</span>
                            )
                          }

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
                      <div className="mb-6">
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
                    <div className="w-full">
                      <Card>
                        <CardContent className="p-4">
                          <div className=" mt-3 flex items-start justify-between">
                            <h4 className="text-lg font-semibold">AI generated</h4>
                          </div>

                          {/* <div className="rounded-md bg-gray-50 p-2 overflow-auto max-h-64 mt-4">
                            {prompts.map((para: string, i: number) => (
                              <p key={`prompt-${i}`} className="mb-2 text-sm leading-6 text-gray-700">
                                {para}
                              </p>
                            ))}
                          </div> */}
                          <div className="mt-4">
                            <Textarea
                              rows={3}
                              ref={customPromptRef}
                              name="customPrompt"
                              required={true}
                              placeholder="Enter a custom prompt to guide AI *"
                              className="w-full"
                              value={customPrompt}
                              onChange={(e) => setCustomPrompt(e.target.value)}
                            />
                          </div>

                          <div className="mt-4 flex items-center justify-center">
                            <div className="relative">
                              {isLoadingGenerate && (
                                <div
                                  className="absolute inset-0 rounded-md animate-rainbow-border"
                                  style={{
                                    background: 'linear-gradient(90deg, #FFB3BA, #FFDFBA, #FFFFBA, #BAFFC9, #BAE1FF, #E0BBE4, #FEC8D8, #FFB3BA)',
                                    backgroundSize: '400% 400%',
                                    animation: 'rainbow-move 2s linear infinite',
                                  }}
                                />
                              )}
                              <Button
                                disabled={isLoadingGenerate}
                                className={cn("ml-2", isLoadingGenerate && "m-[2px]")}
                                variant="outline"
                                size="sm"
                                onClick={handleAiGenerateText}
                              >
                                {isLoadingGenerate ? (
                                  <Loader2Icon className="w-4 h-4 animate-spin mr-2" />
                                ) : null}
                                AI generate Primaries / Headlines
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                </div>
                <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenEditGroupAd(false)} variant="outline">
                    Cancel
                  </Button>
                  <Button variant="default" onClick={handleSave}>
                    Save
                  </Button>
                  <Button variant="default" onClick={handleSaveAll}>
                    Apply All
                  </Button>
                </div>
              </div>
              <div className={cn(openSection === 2 ? "block" : "hidden")}>
                <DialogTitle className="ms-4">Advantage+ Creative</DialogTitle>
                <div className="max-h-[65vh] overflow-auto p-4">
                  <div className="flex flex-col justify-between items-start mb-4">
                    <div className="text-sm text-gray-500">
                      We’ll automatically enhance your ad creative and show different variations based on what’s likely to perform best.
                    </div>
                    <div className=" mt-2 flex items-center gap-2">
                      <Switch
                        checked={checkedAll}
                        onCheckedChange={(checked) => {
                          setCheckedAll(checked);

                          const newAdvantageCreative = checked
                            ? advantageCreatives.map((enhance) => ({
                              code: enhance.code,
                              customize: {},
                            } as AdvantageCreativeConfig))
                            : [];

                          setAdvantageCreative(newAdvantageCreative);

                        }}
                      />
                      All optimizations
                    </div>
                  </div>
                  <div
                    className="flex w-full justify-start flex-wrap"
                  >
                    <div className="text-md w-full">All</div>

                    {advantageCreatives?.filter(enhance => (enhance.type === 'all')).map((enhance) => {
                      const isEnabled = advantageCreative?.some(
                        (ac: any) => ac.code === enhance.code,
                      );
                      return (
                        <div key={enhance.code} className="w-1/2 lg:w-1/3 pt-4 pr-4 pb-4" >
                          <Card className="h-full">
                            <CardContent className="p-4">
                              <div className="mb-4 flex flex-col items-start justify-between">
                                <div className="flex items-center justify-between w-full mb-1">
                                  <h3 className="text-md font-semibold">
                                    {enhance.name}
                                  </h3>
                                  <Switch checked={isEnabled} onCheckedChange={(checked) => handleChangeAdvantageCreative(enhance.code, checked)} />
                                </div>
                                <span className="text-xs text-gray-500">{enhance.description}</span>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      );
                    })}
                    <div className="text-md w-full">Video</div>
                    {advantageCreatives?.filter(enhance => (enhance.type === 'video')).map((enhance) => {
                      const isEnabled = advantageCreative?.some(
                        (ac: any) => ac.code === enhance.code,
                      );
                      return (
                        <div key={enhance.code} className="w-1/2 lg:w-1/3 pt-4 pr-4 pb-4" >
                          <Card className="h-full">
                            <CardContent className="p-4">
                              <div className="mb-4 flex flex-col items-start justify-between">
                                <div className="flex items-center justify-between w-full mb-1">
                                  <h3 className="text-md font-semibold">
                                    {enhance.name}
                                  </h3>
                                  <Switch checked={isEnabled} onCheckedChange={(checked) => handleChangeAdvantageCreative(enhance.code, checked)} />
                                </div>
                                <span className="text-xs text-gray-500">{enhance.description}</span>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      );
                    })}
                    <div className="text-md w-full">Image</div>
                    {advantageCreatives?.filter(enhance => (enhance.type === 'image')).map((enhance) => {
                      const isEnabled = advantageCreative?.some(
                        (ac: any) => ac.code === enhance.code,
                      );
                      return (
                        <div key={enhance.code} className="w-1/2 lg:w-1/3 pt-4 pr-4 pb-4" >
                          <Card className="h-full">
                            <CardContent className="p-4">
                              <div className="mb-4 flex flex-col items-start justify-between">
                                <div className="flex items-center justify-between w-full mb-1">
                                  <h3 className="text-md font-semibold">
                                    {enhance.name}
                                  </h3>
                                  <Switch checked={isEnabled} onCheckedChange={(checked) => handleChangeAdvantageCreative(enhance.code, checked)} />
                                </div>
                                <span className="text-xs text-gray-500">{enhance.description}</span>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      );
                    })}

                  </div>

                </div>
                {/* <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenEditCreative(false)} variant="outline">
                    Cancel
                  </Button>
                  <Button variant="default" onClick={() => handleSave(assets)}>
                    Save
                  </Button>
                </div> */}
                <div className="flex justify-end gap-2 pr-4">
                  <Button onClick={() => setOpenEditGroupAd(false)} variant="outline">
                    Cancel
                  </Button>
                  <Button variant="default" onClick={handleSave}>
                    Save
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmAlert
        title="Existing texts?"
        description={`Generate AI will clear your existing texts. Are you sure ?`}
        open={openConfirm}
        setOpen={setOpenConfirm}
        onConfirm={() => {
          processGenerateText();
        }}
        isLoading={false}
      />
    </div>
  );
};
