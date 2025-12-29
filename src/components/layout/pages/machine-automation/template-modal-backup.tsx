"use client";
import { useState, useCallback, useEffect } from "react";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TagConfig, AssetConfig } from "@/lib/types";
import { useSearchParams } from "next/navigation";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

import { GalleryImage } from "./types";
import { cn } from "@/lib/utils";
import { EyeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";


export const TemplateModal = ({
  open,
  setOpen,
  selectedImages,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedImages: GalleryImage[];
}) => {

  const [selectedTemplateImage, setSelectedTemplateImage] = useState<GalleryImage | null>(null);
  const [modalImage, setModalImage] = useState<GalleryImage | null>(null);
  // Gallery state
  const [templateImages, setTemplateImages] = useState<GalleryImage[]>([
    {
      id: `6`,
      url: "http://localhost:3000/assets/images/temp/template-6.png",
      selected: false
    },
    {
      id: `5`,
      url: "http://localhost:3000/assets/images/temp/template-5.png",
      selected: false
    },
    {
      id: `4`,
      url: "http://localhost:3000/assets/images/temp/template-4.png",
      selected: false
    },
    {
      id: `1`,
      url: "http://localhost:3000/assets/images/temp/template-1.png",
      selected: false
    },
    {
      id: `2`,
      url: "http://localhost:3000/assets/images/temp/template-2.png",
      selected: false
    },
    {
      id: `3`,
      url: "http://localhost:3000/assets/images/temp/template-3.png",
      selected: false
    }
  ]);

  const handleTemplateSelect = (id: string) => {
    // Open modal when not in selection mode
    const image = templateImages.find(img => img.id === id);
    if (image) {
      if (selectedTemplateImage && selectedTemplateImage.id === id) {
        // Deselect if already selected
        setSelectedTemplateImage(null);
        return;
      }
      setSelectedTemplateImage(image);
    }
  };

  const handleGalleryImageSelect = (id: string) => {
    // Open modal when not in selection mode
    const image = selectedImages.find(img => img.id === id);
    if (image) {
      setModalImage(image);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="items-between flex h-full max-w-[425px] flex-col justify-between sm:h-9/10 sm:max-w-9/10 overflow-auto"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Select Templates</DialogTitle>
        </DialogHeader>
        <div className="grow">
          <div className="grid grid-cols-2 gap-6 h-full">
            {/* Column one - Selected Images */}
            <div className="flex flex-col space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Selected Images</h3>
              <div className="flex flex-wrap gap-3 justify-start">
                {selectedImages.map((image) => (
                  <div
                    key={image.id}
                    className={cn(
                      "relative group cursor-pointer border-2 rounded-lg overflow-hidden transition-all",
                      "border-gray-200 hover:border-gray-300"
                    )}
                    onClick={() => handleGalleryImageSelect(image.id)}
                  >
                    <div className="relative w-[200px] h-[200px]">
                      {selectedTemplateImage && (<img
                        src={selectedTemplateImage.url}
                        alt={selectedTemplateImage.name}
                        className="w-full h-full object-cover absolute"
                      />)}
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
                  </div>
                ))}
              </div>
            </div>

            {/* Column two - Template Images */}
            <div className="flex flex-col space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Templates</h3>
              <div className="flex flex-wrap gap-3 justify-start">
                {templateImages.map((image) => (
                  <div
                    key={image.id}
                    className={cn(
                      "relative group cursor-pointer border-2 rounded-lg overflow-hidden transition-all",
                      image.id == selectedTemplateImage?.id
                        ? "border-blue-500 ring-2 ring-blue-200"
                        : "border-gray-200 hover:border-gray-300"
                    )}
                    onClick={() => handleTemplateSelect(image.id)}
                  >
                    <div className="relative w-[120px] h-[120px]">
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

                      {/* <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center">
                        <EyeIcon className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                      </div> */}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        {/* Image Modal */}
        {modalImage && (
          <Dialog open={!!modalImage} onOpenChange={() => setModalImage(null)}>
            <DialogContent className="max-w-[90vw] max-h-[90vh] p-0 overflow-hidden">
              <DialogHeader className="absolute top-4 left-4 z-10">
                <DialogTitle className="sr-only">
                  {modalImage.name || "Image preview"}
                </DialogTitle>
              </DialogHeader>
              <div className="relative w-full h-full min-h-[50vh] flex items-center justify-center">
                <div className="relative h-[400px] w-[400px]">
                  {selectedTemplateImage && (
                    <img
                      src={selectedTemplateImage.url}
                      alt={selectedTemplateImage.name}
                      className="absolute inset-0 z-99 w-full h-full object-cover"
                    />
                  )}
                  <img
                    src={modalImage.url}
                    alt={modalImage.name || "Image preview"}
                    className="relative z-10 w-full h-full object-contain"
                  />
                </div>
              </div>
            </DialogContent>

          </Dialog>
        )}
        <DialogFooter>
          <Button
            disabled
            className="px-4 py-2transition"
            onClick={() => setModalImage(null)}
          >
            Generate final ads
          </Button>
        </DialogFooter>
      </DialogContent>

    </Dialog>
  );
};
