"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useApiGame } from "@/lib/hooks/use-api-game";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon, XIcon, UploadIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { GameConfig, UploadedImage } from "@/lib/types";
import { toast } from "sonner";
import { z } from "zod";
import { cn, imageUrlToBase64, resizeImageToBase64, validateBlobUrl } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { UploadedElement } from "../machine-creator/types";
import { useApiUpload } from "@/lib/hooks/use-api-upload";
import { use } from "chai";

interface CreateGameProps {
  openCreateGame: boolean;
  setOpenCreateGame: (open: boolean) => void;
  triggerRefresh: () => void;
  gameSelect?: GameConfig;
  setGameSelect?: (game: GameConfig | undefined) => void;
}

const formSchema = z.object({
  introduction: z.string(),
});

export const CreateUpdateGame = ({
  openCreateGame,
  setOpenCreateGame,
  gameSelect,
  setGameSelect,
  triggerRefresh,
}: CreateGameProps) => {
  const { isLoading, isError, updateGame } = useApiGame();
  const { isError: isErrorUpload, isLoading: isLoadingUpload, doUploadFile } = useApiUpload();

  // Upload state - Reference style images
  const [uploadedElements, setUploadedElements] = useState<UploadedElement[]>([]);
  console.log("uploaded elements:", uploadedElements);

  useEffect(() => {
    // When gameSelect changes, update uploadedElements accordingly
    if (gameSelect) {
      const updatedElements: UploadedElement[] = (gameSelect.files || []).map((f, idx) => {
        const asAny = f as any;
        const fileCode = asAny.fileCode ?? asAny.file_code ?? "";
        const url = asAny.thumb_path_full ?? asAny.url ?? asAny.path ?? "";
        const name = asAny.origin_name ?? asAny.filename ?? `file-${idx}`;
        return {
          id: `existing-${fileCode || idx}`,
          url,
          name,
          isUploading: false,
          fileCode,
        } as UploadedElement;
      });
      setUploadedElements(updatedElements);
    } else {
      setUploadedElements([]);
    }
  }, [gameSelect]);


  const [isDragging, setIsDragging] = useState(false);
  const [isLoadingGenerateAll, setIsLoadingGenerateAll] = useState(false);
  const blobUrlsRef = useRef<Map<string, number>>(new Map()); // Track blob URLs with reference count

  const handleRemoveElement = (id: string) => {
    const element = uploadedElements.find(el => el.id === id);
    if (element) {
      removeBlobUrlRef(element.url);
    }
    setUploadedElements(prev => prev.filter(el => el.id !== id));
  };

  // Helper function to resize image to JPG format with max 1024x1024 dimensions
  const resizeImageToJPG = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        try {
          // Calculate new dimensions while maintaining aspect ratio
          const maxSize = 1024;
          let { width, height } = img;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          // Set canvas dimensions
          canvas.width = width;
          canvas.height = height;

          // Draw and resize the image
          ctx?.drawImage(img, 0, 0, width, height);

          // Convert to JPG format with 0.9 quality
          canvas.toBlob((blob) => {
            if (blob) {
              const resizedImageUrl = URL.createObjectURL(blob);
              resolve(resizedImageUrl);
            } else {
              reject(new Error('Failed to create blob from canvas'));
            }
          }, 'image/jpeg', 0.7);
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      // Create object URL for the original file to load it
      const originalUrl = URL.createObjectURL(file);
      img.src = originalUrl;

      // Clean up the original URL after the image loads
      img.onload = () => {
        URL.revokeObjectURL(originalUrl);
        // Re-run the original onload logic
        try {
          const maxSize = 1024;
          let { width, height } = img;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            if (blob) {
              const resizedImageUrl = URL.createObjectURL(blob);
              resolve(resizedImageUrl);
            } else {
              reject(new Error('Failed to create blob from canvas'));
            }
          }, 'image/png', 0.9);
        } catch (error) {
          reject(error);
        }
      };
    });
  }, []);

  const convertBlobToBase64 = async (elements: UploadedElement[]): Promise<(UploadedElement & { base64: string | null })[]> => {
    const results = await Promise.all(
      elements.map(async (el, index) => {
        try {
          if (el.url.startsWith('blob:')) {
            const isValid = await validateBlobUrl(el.url);
            if (!isValid) {
              toast.error(`Image ${index + 1} is no longer accessible`);
              return null;
            }
          }

          const base64 = await imageUrlToBase64(el.url);
          return {
            ...el,
            base64: base64,
            url: el.url.startsWith('blob:') ? '' : el.url
          };
        } catch (error) {
          console.error(`Failed to convert image ${el.id} to base64:`, error);
          if (el.url.startsWith('blob:')) {
            return null;
          }
          return {
            ...el,
            base64: null,
            url: el.url
          };
        }
      })
    );
    return results.filter((result): result is UploadedElement & { base64: string | null } => result !== null);
  };

  // Function to remove blob URL reference and cleanup if no more references
  const removeBlobUrlRef = useCallback((url: string) => {
    if (url.startsWith('blob:') && blobUrlsRef.current.has(url)) {
      const currentCount = blobUrlsRef.current.get(url) || 0;
      if (currentCount <= 1) {
        URL.revokeObjectURL(url);
        blobUrlsRef.current.delete(url);
      } else {
        blobUrlsRef.current.set(url, currentCount - 1);
      }
    }
  }, []);


  // Function to add blob URL reference
  const addBlobUrlRef = useCallback((url: string) => {
    if (url.startsWith('blob:')) {
      const currentCount = blobUrlsRef.current.get(url) || 0;
      blobUrlsRef.current.set(url, currentCount + 1);
    }
  }, []);


  const MAX_IMAGES = 12;

  // Process files helper
  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (uploadedElements.length + fileArray.length > MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed`);
      return;
    }

    // Generate unique IDs upfront before any async operations
    const batchTimestamp = Date.now();
    const filesWithIds = fileArray.map((file, index) => ({
      file,
      uniqueId: `upload-${batchTimestamp}-${index}-${Math.random().toString(36).substring(2, 9)}`,
    }));

    // Use Promise.all with map instead of forEach for proper async handling
    await Promise.all(filesWithIds.map(async ({ file, uniqueId }) => {
      try {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not a valid image file`);
          return;
        }

        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
          toast.error(`${file.name} is too large. Please use files under 10MB.`);
          return;
        }

        const resizedImageUrl = await resizeImageToJPG(file);

        if (!resizedImageUrl || !resizedImageUrl.startsWith('blob:')) {
          toast.error(`Failed to process ${file.name}`);
          return;
        }

        addBlobUrlRef(resizedImageUrl);

        const newElement: UploadedElement = {
          id: uniqueId,
          url: resizedImageUrl,
          name: file.name,
          isUploading: true,
        };

        setUploadedElements(prev => [...prev, newElement]);

        const uploadedElementsWithBase64 = await convertBlobToBase64([newElement]);
        const base64Strings = uploadedElementsWithBase64.map(el => el ? el.base64 : null);

        // Upload API call
        const res = await doUploadFile({ files: base64Strings });
        if (res.result === "success") {
          if (res.files && res.files.length > 0) {
            const uploadedFile = res.files[0];

            setUploadedElements(prev => prev.map(el => {
              if (el.id === uniqueId) { // Use uniqueId from closure, not newElement.id
                removeBlobUrlRef(el.url);
                return {
                  ...el,
                  url: uploadedFile.thumbPathFull,
                  path: uploadedFile.thumbPath,
                  isUploading: false,
                  fileCode: uploadedFile.fileCode,
                };
              }
              return el;
            }));
          }
        } else {
          // Handle upload failure - remove the element or mark as failed
          setUploadedElements(prev => prev.filter(el => el.id !== uniqueId));
          removeBlobUrlRef(resizedImageUrl);
          toast.error(`Failed to upload ${file.name}`);
        }

      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        toast.error(`Failed to process ${file.name}`);
        // Clean up on error
        setUploadedElements(prev => prev.filter(el => el.id !== uniqueId));
      }
    }));
  }, [uploadedElements, resizeImageToJPG, addBlobUrlRef, removeBlobUrlRef, doUploadFile]);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      introduction: "",
    },
  });
  useEffect(() => {
    if (gameSelect) {
      form.reset({
        introduction: gameSelect.introduction,
      });
    }
  }, [gameSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (uploadedElements.length > MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed`);
      return;
    }

    const payload = {
      introduction: values.introduction,
      files: uploadedElements.map((el) => (el.fileCode ? el.fileCode : "")),
    }

    let response;
    if (gameSelect) {
      // Update workspace name
      response = await updateGame({
        ...payload,
        appNameID: gameSelect.appNameID,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to update game");
        }
      } else {
        toast.success("Updated game successfully");
        setOpenCreateGame(false);
        triggerRefresh();
        form.reset();
      }
    }
  }

  const handleClose = (v: boolean) => {
    setOpenCreateGame(v);
    if (v === false) {
      form.reset();
      if (setGameSelect) {
        setGameSelect(undefined);
      }
    }
  };


  // Drag and drop handlers for style images
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processFiles(files);
    }
  }, [processFiles]);

  // Upload handlers for style images
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await processFiles(files);
    }
    // Reset input
    e.target.value = '';
  }, [processFiles]);

  console.log(uploadedElements);

  return (
    <Dialog open={openCreateGame} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-106.25 sm:max-w-156.25"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{`${gameSelect ? "Update" : "Create"} `}Game</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 ">
              <Tabs defaultValue="introduction" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="introduction">Introduction</TabsTrigger>
                  <TabsTrigger value="files">Images</TabsTrigger>
                </TabsList>
                <TabsContent value="introduction" className="space-y-4"><FormField
                  control={form.control}
                  name="introduction"
                  render={({ field }) => (
                    <FormItem className="">
                      <FormControl>
                        <Textarea {...field} rows={7} />
                      </FormControl>
                      <FormMessage className="" />
                    </FormItem>
                  )}
                /></TabsContent>
                <TabsContent value="files" className="space-y-4">
                  <div
                    onDragOver={uploadedElements.length < MAX_IMAGES ? handleDragOver : undefined}
                    onDragLeave={uploadedElements.length < MAX_IMAGES ? handleDragLeave : undefined}
                    onDrop={uploadedElements.length < MAX_IMAGES ? handleDrop : undefined}
                  >
                    <Label className="col-span-5">Reference style images (max 12)</Label>
                    <div className="grid grid-cols-5 gap-4 w-full">
                      {uploadedElements.length < MAX_IMAGES && <div className={cn(isDragging ? "col-span-5" : "col-span-1 aspect-square")}>
                        <label
                          htmlFor="element-upload"
                          className={cn(
                            "flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-lg cursor-pointer transition-all duration-200 ease-in-out",
                            "border-primary/50 hover:bg-primary/5 hover:border-primary bg-muted/30"
                          )}
                        >
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            {!isDragging && <PlusIcon className="w-8 h-8 text-primary" />}
                            <span className="text-xs text-muted-foreground">
                              {isDragging ? "Drop images here" : ""}
                            </span>
                          </div>
                          <input
                            id="element-upload"
                            type="file"
                            className="hidden"
                            accept="image/*"
                            multiple
                            onChange={handleFileUpload}
                          />
                        </label>
                      </div>}

                      {/* Uploaded Elements */}
                      {!isDragging && uploadedElements.map((element) => (
                        <div key={element.id} className="group relative aspect-square bg-background rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition-all">
                          <img
                            src={element.url}
                            // src={element.path ? generateBaseApiUrl() + "/v1/file?path=" + element.path : element.url}
                            alt={element.name}
                            className="w-full h-full object-cover"
                          />

                          {element.isUploading && (
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                              <Loader2Icon className="w-6 h-6 text-white animate-spin" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Button
                              variant="destructive"
                              size="icon"
                              className="h-8 w-8 rounded-full"
                              onClick={() => handleRemoveElement(element.id)}
                            >
                              <Trash2Icon className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>


              <div className="flex justify-center items-center gap-4">
                <Button type="submit" disabled={isLoading || isLoadingUpload}>
                  <SaveIcon className="mr-2 h-4 w-4" />{" "}
                  {isLoading || isLoadingUpload ? (
                    <Loader2Icon className="h-5 w-5 animate-spin" />
                  ) : (
                    <span>Save</span>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};


