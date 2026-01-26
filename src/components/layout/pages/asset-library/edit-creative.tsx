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
import { CaseSensitiveIcon, ImageIcon, Loader2Icon, SparkleIcon, WandSparklesIcon } from "lucide-react";
import { useApiUpload } from "@/lib/hooks/use-api-upload";
import { Card, CardContent } from "@/components/ui/card";
import { PlusCircleIcon, XIcon, InfoIcon, ReplaceIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdvantageCreativeConfig, AssetConfig } from "@/lib/types";
import { useState, useRef } from "react";
import { cn } from "@/lib/utils";
import { callToActionTypes } from "@/lib/data";
import { Textarea } from "@/components/ui/textarea";
import { FeaturesConst } from "@/constants/build-config";
import { Switch } from "@/components/ui/switch";
import { useApiAI } from "@/lib/hooks/use-api-ai";
import { toast } from "sonner";
import ConfirmAlert from "@/components/custom/confirm-alert";
// import { EnhancesConst } from "@/constants/booster-constants";

interface EditCreativeProps {
  openEditCreative: boolean;
  setOpenEditCreative: (open: boolean) => void;
  assetsEdit: AssetConfig[];
  handleSave: (assets: AssetConfig[]) => void;
  advantageCreatives?: AdvantageCreativeConfig[];
  workspaceCode: string;
  adAccountId: string;
}

export const EditCreative = ({
  openEditCreative,
  setOpenEditCreative,
  assetsEdit,
  handleSave,
  advantageCreatives,
  workspaceCode,
  adAccountId,
}: EditCreativeProps) => {
  const { isError, isLoading, doUploadFile } = useApiUpload();
  const { isLoadingGenerate, doAIMachineGenerate, doAIMachineGenerateText } = useApiAI();

  // get creativeTitles from first asset
  const defaultArray = [""];
  const titles = assetsEdit[0]?.creativeTitles || defaultArray;
  const bodies = assetsEdit[0]?.creativeBodies || defaultArray;
  const creativeTitles = titles.length > 0 ? titles : defaultArray;
  const creativeBodies = bodies.length > 0 ? bodies : defaultArray;
  const enhancesAsset = assetsEdit[0]?.advancedCreative || [];

  const creativeActionDefault = assetsEdit[0]?.creativeAction || "INSTALL_MOBILE_APP";
  const [creativeAction, setCreativeAction] = useState(creativeActionDefault);
  const [assetName, setAssetName] = useState(assetsEdit[0]?.assetName || "");

  const [primaryTexts, setPrimaryTexts] = useState(creativeBodies);
  const [headlines, setHeadlines] = useState(creativeTitles);
  const [openSection, setOpenSection] = useState(1);
  const [assets, setAssets] = useState(assetsEdit);

  const [assetEditing, setAssetEditing] = useState<AssetConfig | null>(null);
  const [placement, setPlacement] = useState<string>("");
  const [checkedAll, setCheckedAll] = useState(enhancesAsset.length == advantageCreatives?.filter(enhance => (enhance.type === assetEditing?.assetType || enhance.type === 'all')).length);

  // Call to action
  const handleChangeCallToAction = (value: string) => {
    setCreativeAction(value);
    saveAssets({
      creativeTitles: headlines,
      creativeBodies: primaryTexts,
      creativeAction: value,
      assetName,
    });
  };
  // Change Advanced Creative
  const handleChangeAdvancedCreative = (code: string, asset: AssetConfig, isEnabled: boolean) => {
    const newAssets = assets.map((a) => {
      if (a.assetCode === asset.assetCode) {
        let advancedCreative: AdvantageCreativeConfig[];
        if (isEnabled) {
          // Add the enhance if not present
          advancedCreative = [
            ...a.advancedCreative.filter((ac) => ac.code !== code),
            { code: code, customize: {} } as AdvantageCreativeConfig,
          ];
        } else {
          // Remove the enhance if present
          advancedCreative = a.advancedCreative.filter((ac) => ac.code !== code);
        }
        return { ...a, advancedCreative };
      }
      return a;
    });
    setAssets(newAssets);
    setCheckedAll(false);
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

      saveAssets({
        creativeTitles: headlines,
        creativeBodies: newPrimaryTexts,
        creativeAction,
        assetName,
      });
    }
  };

  const removeHeadline = (index: number): void => {
    if (headlines.length > 1) {
      const newHeadlines = [...headlines];
      newHeadlines.splice(index, 1);
      setHeadlines(newHeadlines);

      saveAssets({
        creativeTitles: newHeadlines,
        creativeBodies: primaryTexts,
        creativeAction,
        assetName,
      });
    }
  };

  interface TextUpdateParams {
    index: number;
    value: string;
  }

  const updateName = (value: string): void => {
    const assetName = value;
    setAssetName(assetName);
    const newAssets = assets.map((asset) => {
      return {
        ...asset,
        assetName,
      };
    });
    setAssets(newAssets);

    saveAssets({
      creativeTitles: headlines,
      creativeBodies: primaryTexts,
      creativeAction,
      assetName,
    });
  };

  const updatePrimaryText = ({ index, value }: TextUpdateParams): void => {
    const newPrimaryTexts = [...primaryTexts];
    newPrimaryTexts[index] = value;
    setPrimaryTexts(newPrimaryTexts);

    saveAssets({
      creativeTitles: headlines,
      creativeBodies: newPrimaryTexts,
      creativeAction,
      assetName,
    });
  };

  const updateHeadline = ({ index, value }: TextUpdateParams): void => {
    const newHeadlines = [...headlines];
    newHeadlines[index] = value;
    setHeadlines(newHeadlines);

    saveAssets({
      creativeTitles: newHeadlines,
      creativeBodies: primaryTexts,
      creativeAction,
      assetName,
    });
  };
  const handleSaveAsset = (): void => {

    const newAssets = assets.map((asset) => {
      return {
        ...asset,
        creativeTitles: headlines,
        creativeBodies: primaryTexts,
        creativeAction,
        assetName,
      };
    }) as AssetConfig[];

    saveAssets({
      creativeTitles: headlines,
      creativeBodies: primaryTexts,
      creativeAction,
      assetName,
    });

    handleSave(newAssets);

  };

  const saveAssets = ({
    creativeTitles,
    creativeBodies,
    creativeAction,
    assetName,
  }: {
    creativeTitles: string[];
    creativeBodies: string[];
    creativeAction: string;
    assetName: string;
  }) => {
    // change field creativeTitles in all items of assets
    const newAssets = assets.map((asset) => {
      return {
        ...asset,
        creativeTitles: creativeTitles,
        creativeBodies: creativeBodies,
        creativeAction,
        assetName,
      };
    });
    setAssets(newAssets);
  };

  const inputRefImage = useRef<HTMLInputElement | null>(null);
  const inputRefVideo = useRef<HTMLInputElement | null>(null);
  const customPromptRef = useRef<HTMLTextAreaElement | null>(null);

  const handleUpload = (
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>,
    asset: AssetConfig,
    placement: string,
  ) => {
    e.preventDefault();

    setAssetEditing(asset);
    setPlacement(placement);

    if (asset.assetType === "video") {
      inputRefVideo.current?.click();
    } else {
      inputRefImage.current?.click();
    }
  };
  const handleResize = async (
    e: React.MouseEvent<HTMLButtonElement, MouseEvent>,
    asset: AssetConfig,
    placement: string,
  ) => {
    e.preventDefault();

    setPlacement(placement);

    const responseData = await doAIMachineGenerate({
      action: 'generate',
      workspaceCode,
      adAccountId,
      imagesIdentity: [asset.fileCode],
      instruction: 'I need resize this image to fit the placement ' + placement,
      options: [],
      ratio: placement || '9:16',
      expanded: true,
    });
    if (responseData?.error) {
      console.warn(`Generation failed:`, responseData.error);
      return { success: false };
    }

    const chartRandom = Math.random();
    const files = responseData?.files ?? [];
    const generatedFiles = files.map((f: any) => ({
      id: `${chartRandom}`,
      url: f.thumb_path_full,
      filePath: f.file_path,
      filePathFull: f.file_path_full,
      thumbPath: f.thumb_path,
      thumbPathFull: f.thumb_path_full,
      fileCode: f.file_code,
      imageSize: f.image_size || '',
      selected: false
    }));

    const file = generatedFiles[0];

    const newAssets = assets.map((a) => {
      if (a.assetCode === asset?.assetCode) {
        const creativePlacements = a.creativePlacements.map((placementEditing) => {
          if (placementEditing.placement === placement) {
            return {
              ...placementEditing,
              ...file,
            };
          }
          return placementEditing;
        });

        return {
          ...a,
          creativePlacements,
          status: "pending",
        };
      }
      return a;
    });

    console.log(file);
    console.log(newAssets);

    setAssets(newAssets);

    // setAssetEditing(asset);
    // setPlacement(placement);

  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const res = await doUploadFile({ files: Array.from(files) });
      if (res.result == "success") {
        // Change assets
        if (res.files && res.files.length > 0) {
          const file = res.files[0];

          const newAssets = assets.map((asset) => {
            if (asset.assetCode === assetEditing?.assetCode) {
              const creativePlacements = asset.creativePlacements.map((placementEditing) => {
                if (placementEditing.placement === placement) {
                  return {
                    ...placementEditing,
                    ...file,
                  };
                }
                return placementEditing;
              });

              return {
                ...asset,
                creativePlacements,
                status: "pending",
              };
            }
            return asset;
          });

          setAssets(newAssets);
        }
      }

      // Change assets
    }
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

    /* if (prompts.length === 0 && customPrompt.trim() === "") {
      toast.error("Please enter a custom prompt to guide AI.");
      customPromptRef.current?.focus();
      return;
    } */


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

    setAssetName(responseData.name || "");
    setPrimaryTexts(responseData.primaryTexts || []);
    setHeadlines(responseData.headlines || []);
    /* const name = responseData.name;
    const primaryTexts = responseData.primaryTexts;
    const headlines = responseData.headlines; */
  }

  const defaultAssetsSelected = assetsEdit;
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

  if (!advantageCreatives) {
    return <div className="p-4 text-red-500">Advantage Creatives data is not available.</div>;
  }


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
                    {FeaturesConst.advantageCreative && <SidebarMenuItem>
                      <SidebarMenuButton asChild isActive={openSection === 3}>
                        <a href="#" onClick={() => setOpenSection(3)}>
                          <WandSparklesIcon />
                          <span>Advantage+ Creative</span>
                        </a>
                      </SidebarMenuButton>
                    </SidebarMenuItem>}
                  </SidebarMenu>
                </div>
              </div>
              <div className="w-full space-y-6 py-4">
                {/* Text Section */}
                <div className={cn(openSection === 1 ? "block" : "hidden")}>
                  <DialogTitle className="ms-4">Text</DialogTitle>
                  <DialogDescription className="ms-4 mb-4 text-sm text-gray-500">
                    Add multiple text options and we&apos;ll show the one we predict will perform
                    best when your ad is delivered.
                  </DialogDescription>
                  <div className="flex gap-4 justify-between">
                    <div className="max-h-[65vh] overflow-auto p-4 min-w-[450px]">
                      {/* Asset Name Section */}
                      <div className="mb-6 max-w-[400px]">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center">
                            <span className="font-medium">Asset Name</span>
                          </div>
                        </div>

                        <div className="mb-2 flex items-center">
                          <Input
                            value={assetName}
                            onChange={(e) => updateName(e.target.value)}
                            placeholder={"Asset Name"}
                            className="flex-1"
                          />
                        </div>
                      </div>
                      {/* Primary Text Section */}
                      <div className="mb-6 max-w-[400px]">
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
                          defaultValue={creativeAction}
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
                    <div className="w-full pr-4">
                      <Card>
                        <CardContent className="p-4">
                          <div className=" mt-3 flex items-start justify-between">
                            <h4 className="text-lg font-semibold">AI generated</h4>
                          </div>

                          {/* {prompts.length > 0 && <div className="rounded-md bg-gray-50 p-2 overflow-auto max-h-64 mt-4">
                            {prompts.map((para: string, i: number) => (
                              <p key={`prompt-${i}`} className="mb-2 text-sm leading-6 text-gray-700">
                                {para}
                              </p>
                            ))}
                          </div>} */}
                          <div className="mt-4">
                            <Textarea
                              ref={customPromptRef}
                              rows={3}
                              // required={prompts.length > 0 ? false : true}
                              required={true}
                              name="customPrompt"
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
                  <div className="flex justify-end gap-2 pr-4">
                    <Button onClick={() => setOpenEditCreative(false)} variant="outline">
                      Cancel
                    </Button>
                    {/* <Button variant="default" onClick={() => setOpenSection(2)}>
                      Next
                    </Button> */}
                    <Button variant="default" onClick={handleSaveAsset}>
                      Save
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
                    <input
                      type="file"
                      ref={inputRefImage}
                      className="hidden"
                      // accept only png and jpg
                      accept="image/jpeg, image/png"
                      onChange={handleFileChange}
                    />
                    <input
                      type="file"
                      ref={inputRefVideo}
                      className="hidden"
                      accept="video/*"
                      onChange={handleFileChange}
                    />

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
                                <h3 className="text-md font-semibold">
                                  Square
                                  <span className="ml-2 text-sm text-gray-500">1:1</span>
                                </h3>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex items-center gap-1"
                                  onClick={(e) => handleUpload(e, asset, "1:1")}
                                  disabled={isLoading}
                                >
                                  <ReplaceIcon className="h-4 w-4" />
                                  <span>Replace</span>
                                </Button>
                              </div>

                              <div className="relative aspect-square overflow-hidden rounded bg-gray-200">
                                {square?.fileType === "video" ? (
                                  <div className="flex h-full w-full items-center justify-center bg-gray-200">
                                    <video
                                      controls
                                      className="h-full w-full object-contain"
                                      src={square?.filePathFull}
                                    ></video>
                                  </div>
                                ) : (
                                  <img
                                    src={square?.filePathFull || "/assets/images/placeholder.png"}
                                    alt="Square format preview"
                                    className="h-full w-full object-contain"
                                  />

                                )}
                              </div>

                              <div className="text-s2 mt-1 text-center">{square?.imageSize}</div>
                              {/* // if imageSize (example: 1536x2024, split x) not ratio 1:1 then show warning */}
                              {square?.imageSize &&
                                square.imageSize.split("x")[0] !==
                                square.imageSize.split("x")[1] && (
                                  <div className="text-center text-xs text-red-500">
                                    Image ratio is not 1:1
                                  </div>
                                )}
                            </CardContent>
                          </Card>

                          {/* Vertical Format Section */}
                          <Card className="w-full lg:w-1/3">
                            <CardContent className="p-4">
                              <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-md font-semibold">
                                  Vertical<span className="ml-2 text-sm text-gray-500">9:16</span>
                                </h3>
                                <div className="flex gap-2">
                                  {asset.assetType == "image" && <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex items-center gap-1"
                                    onClick={(e) => handleResize(e, asset, "9:16")}
                                    disabled={isLoading || isLoadingGenerate}
                                  >
                                    {isLoadingGenerate ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SparkleIcon className="h-4 w-4" />}
                                    <span>AI</span>
                                  </Button>}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex items-center gap-1"
                                    onClick={(e) => handleUpload(e, asset, "9:16")}
                                    disabled={isLoading}
                                  >
                                    <ReplaceIcon className="h-4 w-4" />
                                    <span>Replace</span>
                                  </Button>
                                </div>
                              </div>
                              <div className={cn(
                                "relative aspect-[9/16] overflow-hidden rounded",
                                isLoadingGenerate && placement === "9:16"
                                  ? "p-[3px] bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 bg-[length:200%_200%] animate-rainbow-border"
                                  : "bg-gray-200"
                              )}>
                                <div className={cn(
                                  "h-full w-full overflow-hidden rounded",
                                  isLoadingGenerate && placement === "9:16" && "bg-gray-200"
                                )}>
                                  {vertical?.fileType === "video" ? (
                                    <div className="flex h-full w-full items-center justify-center bg-gray-200">
                                      <video
                                        controls
                                        className="h-full w-full object-contain"
                                        src={vertical?.filePathFull}
                                      ></video>
                                    </div>
                                  ) : (
                                    <img
                                      src={vertical?.filePathFull || "/assets/images/placeholder.png"}
                                      alt="Vertical format preview"
                                      className="h-full w-full object-contain"
                                    />
                                  )}
                                </div>
                              </div>
                              <div className="text-s2 mt-1 text-center">{vertical?.imageSize}</div>
                              {/* // if imageSize (example: 1536x2024, split x) not ratio 9:16 then show warning */}
                              {/* {vertical?.imageSize &&
                                parseInt(vertical.imageSize.split("x")[0]) / 9 !==
                                parseInt(vertical.imageSize.split("x")[1]) / 16 && (
                                  <div className="text-center text-xs text-red-500">
                                    Image ratio is not 9:16 /
                                  </div>
                                )} */}
                            </CardContent>
                          </Card>

                          {/* Horizontal Format Section */}
                          <Card className="w-full lg:w-1/3">
                            <CardContent className="p-4">
                              <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-md mr-2 font-semibold">
                                  Horizontal
                                  <span className="ml-2 text-sm text-gray-500">1.91:1</span>
                                </h3>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex items-center gap-1"
                                  onClick={(e) => handleUpload(e, asset, "1.91:1")}
                                  disabled={isLoading}
                                >
                                  <ReplaceIcon className="h-4 w-4" />
                                  <span>Replace</span>
                                </Button>
                              </div>

                              <div className="relative aspect-[9/16] h-[150px] w-full overflow-hidden rounded bg-gray-200">
                                {horizontal?.fileType === "video" ? (
                                  <div className="flex h-full w-full items-center justify-center bg-gray-200">
                                    <video
                                      controls
                                      className="h-full w-full object-contain"
                                      src={horizontal?.filePathFull}
                                    ></video>
                                  </div>
                                ) : (
                                  <img
                                    src={
                                      horizontal?.filePathFull || "/assets/images/placeholder.png"
                                    }
                                    alt="Horizontal format preview"
                                    className="h-full w-full object-contain"
                                  />
                                )}
                              </div>
                              <div className="text-s2 mt-1 text-center">
                                {horizontal?.imageSize}
                              </div>

                              {/* // if imageSize (example: 1536x2024, split x) not ratio 1.91/1 then show warning */}
                              {horizontal?.imageSize &&
                                parseInt(horizontal.imageSize.split("x")[0]) / 1.91 !==
                                parseInt(horizontal.imageSize.split("x")[1]) && (
                                  <div className="text-center text-xs text-red-500">
                                    Image ratio is not 1.91:1
                                  </div>
                                )}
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
                <div className={cn(openSection === 3 ? "block" : "hidden")}>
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
                            const newAssets = assets.map((asset) => {
                              const advancedCreative = checked
                                ? advantageCreatives?.filter(enhance => (enhance.type === asset.assetType || enhance.type === 'all')).map((enhance) => ({
                                  code: enhance.code,
                                  customize: {},
                                } as AdvantageCreativeConfig))
                                : [];
                              return { ...asset, advancedCreative };
                            });
                            setAssets(newAssets);
                          }}
                        />
                        All optimizations
                      </div>
                    </div>
                    {assets.map((asset) => <div
                      key={asset.assetCode}
                      className="flex w-full justify-center flex-wrap"
                    >
                      {advantageCreatives?.filter(enhance => (enhance.type === asset.assetType || enhance.type === 'all')).map((enhance) => {
                        const isEnabled = asset.advancedCreative?.some(
                          (ac) => ac.code === enhance.code,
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
                                    <Switch checked={isEnabled} onCheckedChange={(checked) => handleChangeAdvancedCreative(enhance.code, asset, checked)} />
                                  </div>
                                  <span className="text-xs text-gray-500">{enhance.description}</span>
                                </div>
                              </CardContent>
                            </Card>
                          </div>
                        );
                      })}

                    </div>)}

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
