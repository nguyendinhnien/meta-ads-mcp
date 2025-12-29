"use client";
import { useState, useEffect, Dispatch, SetStateAction } from "react";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { BrainstormNode, CreativeNode, GalleryImage } from "./types";
import { cn } from "@/lib/utils";
import { EyeIcon, Loader2Icon, SaveIcon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileAssetConfig } from "@/lib/types";
import { useApiAsset } from "@/lib/hooks/use-api-asset";

export const PreviewModal = ({
  open,
  setOpen,
  selectedImages,
  workspaceCode,
  adAccountId,
  setPromptGallery,
  creativeTrees,
  brainstorms,
  onNodeUpdate,
  handleShowBrowserMedia,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedImages: GalleryImage[];
  workspaceCode: string;
  adAccountId: string;
  setPromptGallery: Dispatch<SetStateAction<GalleryImage[]>>;
  creativeTrees: CreativeNode[][];
  brainstorms: BrainstormNode[][];
  onNodeUpdate: (nodeId: string, newData: Partial<CreativeNode>) => void;
  handleShowBrowserMedia: (assetCodes: string[]) => void;
}) => {

  const { isLoading, createAsset } = useApiAsset();
  const [selectedTemplateImage, setSelectedTemplateImage] = useState<GalleryImage | null>(null);

  // Initialize Fancybox when modal opens
  useEffect(() => {
    if (open && selectedImages.length > 0) {
      // Destroy any existing Fancybox instance
      Fancybox.destroy();

      setTimeout(() => {
        Fancybox.bind('[data-fancybox="preview-gallery"]', {
          Toolbar: {
            display: {
              left: ["infobar"],
              middle: [],
              right: ["slideshow", "zoom", "close"]
            }
          },
          Hash: false,
          Images: {
            zoom: true,
          },
          l10n: {
            CLOSE: "Close",
            NEXT: "Next",
            PREV: "Previous",
            MODAL: "You can close this modal by pressing the Escape key"
          }
        });
      }, 100);
    }

    const totalImagesNoAsset = selectedImages.filter(image => !image.assetCode);



    if (open && selectedImages.length > 0 && totalImagesNoAsset.length === 0) {
      handleShowBrowserMedia(selectedImages.filter(img => img.assetCode).map(img => img.assetCode!));
    }

    /* return () => {
      Fancybox.destroy();
    }; */
  }, [open, selectedImages]);

  const handleCreateAsset = async () => {
    // FileAssetConfig
    const files = selectedImages.filter(image => !image.assetCode).map((image) => ({
      fileCode: image.fileCode,
      fileType: "image",
      originalName: image.fileCode,
    })) as FileAssetConfig[];

    if (files.length === 0) {
      return;
    }

    const responses = await Promise.all(
      files.map(async (file) => {
        return await createAsset(workspaceCode, file, adAccountId);
      })
    );
    const assets = responses.filter((res) => res.result === "success").map((res) => res.asset);



    const selectedImagesAssets = selectedImages.map((image) => {
      const asset = assets.find((a) => a && a.fileCode === image.fileCode);
      if (asset && asset) {
        return {
          ...image,
          assetCode: asset.assetCode,
          status: asset.status,
        };
      }
      return image;
    });

    // handleShowBrowserMedia(selectedImagesAssets.filter(img => img.assetCode).map(img => img.assetCode!));


    // Prompt Gallery mode
    setPromptGallery((prev) =>
      prev.map((image) => {
        const updatedImage = selectedImagesAssets.find((img) => img.fileCode === image.fileCode);
        return updatedImage || image;
      })
    );
    // Creative mode
    const updateLeafNodes = (nodes: CreativeNode[] | BrainstormNode[]) => {
      nodes.forEach((node) => {
        console.log(node);

        if (node.type === "leaf" && node.fileCode) {
          const updatedImage = selectedImagesAssets.find((img) => img.fileCode === node.fileCode);
          if (updatedImage?.assetCode) {
            onNodeUpdate(node.id, {
              assetCode: updatedImage.assetCode,
            });
          }
        }
        if (node.children) {
          updateLeafNodes(node.children);
        }
      });
    };
    creativeTrees.forEach((tree) => {
      updateLeafNodes(tree);
    });
    brainstorms.forEach((tree) => {
      updateLeafNodes(tree);
    });
  };

  const handleDeployAdCreator = async () => {
    const url = `/fb/ad-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&assets=${selectedImages.map(img => img.assetCode).join(',')}&open=selectAdsets`;
    window.open(url, '_blank');
  }
  const handleDeployAdsetCreator = async () => {
    const url = `/fb/adset-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&assets=${selectedImages.map(img => img.assetCode).join(',')}&open=selectCampaigns`;
    window.open(url, '_blank');
  }

  const totalImagesNoAsset = selectedImages.filter(image => !image.assetCode);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="items-between flex h-full flex-col justify-between sm:h-[98%] sm:max-w-[98%] overflow-auto"
        onInteractOutside={(e) => {
          e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Preview selection</DialogTitle>
        </DialogHeader>
        <div className="grow">
          <div className="grid grid-cols-1 gap-6 h-full">
            {/* Column one - Selected Images */}
            <div className="flex flex-col space-y-4">
              {/* <h3 className="text-lg font-semibold text-gray-900">Selected Images</h3> */}
              <div className="flex flex-wrap gap-3 justify-start">
                {selectedImages.map((image) => (
                  <div
                    key={image.id}
                    className={cn(
                      "relative group cursor-pointer border-2 rounded-lg overflow-hidden transition-all",
                      "border-gray-200 hover:border-gray-300"
                    )}
                  >
                    <a
                      href={image.filePathFull || image.url}
                      data-fancybox="preview-gallery"
                      data-caption={image.name || 'Image preview'}
                    >
                      <div className="relative w-[320px] h-[320px]">
                        {selectedTemplateImage && (<img
                          src={selectedTemplateImage.url}
                          alt={selectedTemplateImage.name}
                          className="w-full h-full object-cover absolute"
                        />)}
                        {image.assetCode && <div className="absolute top-2 right-2 text-white bg-black bg-opacity-50 px-2 py-1 rounded">Media</div>}
                        <img
                          src={image.url}
                          alt={image.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            console.warn(`Failed to load gallery image: ${image.url}`);
                            // Fallback styling for failed images
                            e.currentTarget.style.backgroundColor = '#f3f4f6';
                            e.currentTarget.style.border = '2px dashed #d1d5db';
                          }}
                        />

                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center">
                          <EyeIcon className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                        </div>
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            disabled={isLoading || totalImagesNoAsset.length === 0}
            onClick={handleCreateAsset}
            className="px-4 py-2 transition"
          >
            {isLoading ? (
              <Loader2Icon className="w-3 h-3 animate-spin" />
            ) : (
              <SaveIcon className="w-3 h-3" />
            )}
            Create Media
          </Button>
          {totalImagesNoAsset.length === 0 && (<>
            <Button
              disabled={isLoading || totalImagesNoAsset.length > 0}
              onClick={handleDeployAdCreator}
              className="px-4 py-2 transition"
            >
              {isLoading ? (
                <Loader2Icon className="w-3 h-3 animate-spin" />
              ) : (
                <SendIcon className="w-3 h-3" />
              )}
              Ad Creator
            </Button>
            <Button
              disabled={isLoading || totalImagesNoAsset.length > 0}
              onClick={handleDeployAdsetCreator}
              className="px-4 py-2 transition"
            >
              {isLoading ? (
                <Loader2Icon className="w-3 h-3 animate-spin" />
              ) : (
                <SendIcon className="w-3 h-3" />
              )}
              Adset Creator
            </Button>
          </>)}
        </DialogFooter>
      </DialogContent>

    </Dialog>
  );
};
