"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusIcon, ImageIcon, XIcon, FileTextIcon, VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useSearchParams } from "next/navigation";
import { DialogImageUploader } from "../../media-library/dialogImageUploader";
import { DialogVideoUploader } from "../../media-library/dialogVideoUploader";
import { ImageLibrary } from "../../media-library/imageLibrary";
import { VideoLibrary } from "../../media-library/videoLibrary";
import { ContentGenerator } from "../../common/content-generator";
import { ImageLibraryData, YoutubeVideoLibraryData } from "@/lib/types-gg";

interface CreativeData {
  id: string;
  adGroupName: string;
  headlines: string[];
  descriptions: string[];
  images: Array<{ resource_name: string; url: string | null }>;
  videos: Array<{ resource_name: string; youtube_video_id: string | null; youtube_video_title: string | null }>;
}

interface StepAdCreativeProps {
  originalAdGroup: CreativeData;
  onCreativeUpdate: (creative: CreativeData) => void;
}

export const StepAdCreative: React.FC<StepAdCreativeProps> = ({
  originalAdGroup,
  onCreativeUpdate
}) => {
  const searchParams = useSearchParams();
  const adAccountId = searchParams.get("adAccountId") ?? "";
  const workspaceCode = searchParams.get("workspaceCode") ?? "";

  const [formData, setFormData] = useState<{
    adGroupName: string;
    headlines: string[];
    descriptions: string[];
    images: string[];
    videos: string[];
  }>({
    adGroupName: originalAdGroup.adGroupName,
    headlines: (() => {
      const headlines = [...originalAdGroup.headlines];
      while (headlines.length < 5) {
        headlines.push("");
      }
      return headlines;
    })(),
    descriptions: (() => {
      const descriptions = [...originalAdGroup.descriptions];
      while (descriptions.length < 5) {
        descriptions.push("");
      }
      return descriptions;
    })(),
    images: originalAdGroup.images.map(img => img.resource_name),
    videos: originalAdGroup.videos.map(video => video.resource_name)
  });

  const [errors, setErrors] = useState<string[]>([]);
  const [libraryImages, setLibraryImages] = useState<ImageLibraryData[]>([]);
  const [libraryVideos, setLibraryVideos] = useState<YoutubeVideoLibraryData[]>([]);

  // Store library data by id for efficient lookup
  const [libraryImagesMap, setLibraryImagesMap] = useState<Map<string, string>>(new Map());
  const [libraryVideosMap, setLibraryVideosMap] = useState<Map<string, { videoId: string, videoTitle: string }>>(new Map());
  
  // Use refs to track fetched items to prevent duplicate fetches
  const fetchedImagesRef = useRef<Set<string>>(new Set());
  const fetchedVideosRef = useRef<Set<string>>(new Set());

  // Use refs to prevent infinite loops
  const isUpdatingRef = useRef(false);
  const lastFormDataRef = useRef<string>("");
  const lastLibraryImagesMapRef = useRef<string>("");
  const lastLibraryVideosMapRef = useRef<string>("");

  const [activeTab, setActiveTab] = useState("content");
  const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);
  const [uploadVideoDrawerOpen, setUploadVideoDrawerOpen] = useState(false);
  const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);

  const { getListGGImageAssets, getListGGYoutubeVideoAssets, generateContent } = useApiGGAsset();

  // Memoize onCreativeUpdate to prevent infinite loops
  const onCreativeUpdateCallback = useCallback((creative: CreativeData) => {
    onCreativeUpdate(creative);
  }, [onCreativeUpdate]);

  // Function to check for duplicates in headlines and descriptions
  const checkForDuplicates = useCallback((field: 'headlines' | 'descriptions', items: string[]) => {
    const nonEmptyItems = items.filter(item => item.trim().length > 0);
    const duplicates = new Set<string>();

    // Check for duplicates (case-insensitive)
    for (let i = 0; i < nonEmptyItems.length; i++) {
      for (let j = i + 1; j < nonEmptyItems.length; j++) {
        if (nonEmptyItems[i].trim().toLowerCase() === nonEmptyItems[j].trim().toLowerCase()) {
          duplicates.add(nonEmptyItems[i].trim());
        }
      }
    }

    if (duplicates.size > 0) {
      setErrors(prev => {
        const newErrors = prev.filter(e => e !== field + "Duplicate");
        return [...newErrors, field + "Duplicate"];
      });
    } else {
      setErrors(prev => prev.filter(e => e !== field + "Duplicate"));
    }
  }, []);

  // Update form data when originalAdGroup changes
  useEffect(() => {
    const newHeadlines = (() => {
      const headlines = [...originalAdGroup.headlines];
      while (headlines.length < 5) {
        headlines.push("");
      }
      return headlines;
    })();

    const newDescriptions = (() => {
      const descriptions = [...originalAdGroup.descriptions];
      while (descriptions.length < 5) {
        descriptions.push("");
      }
      return descriptions;
    })();

    setFormData({
      adGroupName: originalAdGroup.adGroupName,
      headlines: newHeadlines,
      descriptions: newDescriptions,
      images: originalAdGroup.images.map(img => img.resource_name),
      videos: originalAdGroup.videos.map(video => video.resource_name)
    });

    // Check for duplicates in initial data
    checkForDuplicates('headlines', newHeadlines);
    checkForDuplicates('descriptions', newDescriptions);
  }, [originalAdGroup, checkForDuplicates]);

  // Function to fetch missing images
  const fetchMissingImages = useCallback(async (selectedImages: string[]) => {
    console.log("selectedImages", selectedImages);
    if (!selectedImages.length) return;

    // Filter out already fetched images
    const imagesToFetch = selectedImages.filter(resourceName => !fetchedImagesRef.current.has(resourceName));
    console.log("imagesToFetch", imagesToFetch);
    if (imagesToFetch.length === 0) return;

    const missingIds = imagesToFetch.map(resourceName => {
      const parts = resourceName.split('/');
      return parts[parts.length - 1];
    });

    if (missingIds.length === 0) return;
    console.log("missingIds", missingIds);
    try {
      const response = await getListGGImageAssets({
        workspaceCode,
        adAccountId,
        page: 1,
        search: "",
        limit: missingIds.length,
        inIds: missingIds,
      });

      if (response.images && response.images.length > 0) {
        setLibraryImagesMap(prevMap => {
          const newImagesMap = new Map(prevMap);
          response.images.forEach((image: any) => {
            if (image.resource_name) {
              newImagesMap.set(image.resource_name, image.url);
              fetchedImagesRef.current.add(image.resource_name);
            }
          });
          return newImagesMap;
        });
        console.log("newImagesMap", libraryImagesMap);
      }
    } catch (error) {
      console.error("Error fetching missing images:", error);
    }
  }, [workspaceCode, adAccountId, getListGGImageAssets]);

  // Function to fetch missing videos
  const fetchMissingVideos = useCallback(async (selectedVideos: string[]) => {
    if (!selectedVideos.length) return;

    // Filter out already fetched videos
    const videosToFetch = selectedVideos.filter(resourceName => 
      resourceName.trim().length > 0 && !fetchedVideosRef.current.has(resourceName)
    );

    if (videosToFetch.length === 0) return;

    const missingIds = videosToFetch.map(resourceName => {
      const parts = resourceName.split('/');
      return parts[parts.length - 1];
    }).filter(id => id && id.trim().length > 0);

    if (missingIds.length === 0) return;

    try {
      const response = await getListGGYoutubeVideoAssets({
        workspaceCode,
        adAccountId,
        page: 1,
        search: "",
        limit: missingIds.length,
        inIds: missingIds,
      });

      if (response.videos && response.videos.length > 0) {
        setLibraryVideosMap(prevMap => {
          const newVideosMap = new Map(prevMap);
          response.videos.forEach((video: any) => {
            if (video.resource_name) {
              newVideosMap.set(video.resource_name, { videoId: video.youtube_video_id, videoTitle: video.youtube_video_title });
              fetchedVideosRef.current.add(video.resource_name);
            }
          });
          return newVideosMap;
        });
      }
    } catch (error) {
      console.error("Error fetching missing videos:", error);
    }
  }, [workspaceCode, adAccountId, getListGGYoutubeVideoAssets]);

  // Use refs to track previous values to prevent unnecessary re-renders
  const prevImagesRef = useRef<string[]>([]);
  const prevVideosRef = useRef<string[]>([]);

  // Fetch missing images when selected images change
  useEffect(() => {
    const selectedImages = formData.images.filter(item => item && typeof item === 'string' && item.trim().length > 0);
    const prevImages = prevImagesRef.current;

    // Only fetch if images have actually changed
    if (JSON.stringify(selectedImages) !== JSON.stringify(prevImages)) {
      prevImagesRef.current = selectedImages;
      if (selectedImages.length > 0) {
        fetchMissingImages(selectedImages);
      }
    }
  }, [formData.images, fetchMissingImages]);

  // Fetch missing videos when selected videos change
  useEffect(() => {
    const selectedVideos = formData.videos.filter(item => item && typeof item === 'string' && item.trim().length > 0);
    const prevVideos = prevVideosRef.current;

    // Only fetch if videos have actually changed
    if (JSON.stringify(selectedVideos) !== JSON.stringify(prevVideos)) {
      prevVideosRef.current = selectedVideos;
      if (selectedVideos.length > 0) {
        fetchMissingVideos(selectedVideos);
      }
    }
  }, [formData.videos, fetchMissingVideos]);

  // Update parent component when form data changes
  useEffect(() => {
    // Prevent infinite loops
    if (isUpdatingRef.current) return;

    const currentFormDataStr = JSON.stringify(formData);
    const currentLibraryImagesMapStr = JSON.stringify(Array.from(libraryImagesMap.entries()));
    const currentLibraryVideosMapStr = JSON.stringify(Array.from(libraryVideosMap.entries()));

    // Check if data has actually changed
    if (
      currentFormDataStr === lastFormDataRef.current &&
      currentLibraryImagesMapStr === lastLibraryImagesMapRef.current &&
      currentLibraryVideosMapStr === lastLibraryVideosMapRef.current
    ) {
      return;
    }

    // Update refs
    lastFormDataRef.current = currentFormDataStr;
    lastLibraryImagesMapRef.current = currentLibraryImagesMapStr;
    lastLibraryVideosMapRef.current = currentLibraryVideosMapStr;

    isUpdatingRef.current = true;

    const transformedImages = formData.images.map(resourceName => {
      const imageAsset = libraryImagesMap.get(resourceName);
      return {
        resource_name: resourceName,
        url: imageAsset || null
      };
    });

    const transformedVideos = formData.videos.map(resourceName => {
      const videoAsset = libraryVideosMap.get(resourceName);
      return {
        resource_name: resourceName,
        youtube_video_id: videoAsset?.videoId || null,
        youtube_video_title: videoAsset?.videoTitle || null
      };
    });

    const updatedCreative: CreativeData = {
      id: originalAdGroup.id,
      adGroupName: formData.adGroupName.trim(),
      headlines: formData.headlines.filter(h => h && typeof h === 'string' && h.trim().length > 0),
      descriptions: formData.descriptions.filter(d => d && typeof d === 'string' && d.trim().length > 0),
      images: transformedImages,
      videos: transformedVideos
    };

    onCreativeUpdateCallback(updatedCreative);

    // Reset the flag after a short delay to allow for state updates
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 0);
  }, [formData, libraryImagesMap, libraryVideosMap, originalAdGroup.id, onCreativeUpdateCallback]);

  const handleFieldChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors.includes(field) || errors.includes(field + "Duplicate")) {
      setErrors(prev => prev.filter(e => e !== field && e !== field + "Duplicate"));
    }
  };

  const handleChange = (field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>, index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field] as string[]).map((item: string, i: number) =>
        i === index ? value : item
      )
    }));

    // Clear existing errors for this field
    if (errors.includes(field) || errors.includes(field + "Length") || errors.includes(field + "Duplicate")) {
      setErrors(prev => prev.filter(e => e !== field && e !== field + "Length" && e !== field + "Duplicate"));
    }

    // Check for duplicates after update
    if (field === 'headlines' || field === 'descriptions') {
      const updatedItems = (formData[field] as string[]).map((item: string, i: number) =>
        i === index ? value : item
      );
      checkForDuplicates(field, updatedItems);
    }
  };

  const addItem = (field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>) => {
    const maxItems = {
      headlines: 5,
      descriptions: 5,
      images: 20,
      videos: 20
    };

    if ((formData[field] as string[]).length < maxItems[field]) {
      setFormData(prev => ({
        ...prev,
        [field]: [...(prev[field] as string[]), ""]
      }));
    }
  };

  const removeItem = (field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>, index: number) => {
    const minItems = {
      headlines: 5, // Always maintain 5 headlines
      descriptions: 5, // Always maintain 5 descriptions
      images: 0,
      videos: 0
    };

    if ((formData[field] as string[]).length > minItems[field]) {
      setFormData(prev => ({
        ...prev,
        [field]: (prev[field] as string[]).filter((_: string, i: number) => i !== index)
      }));
    }
  };

  const handleImageSelect = (image: any) => {
    const matchingAccount = image.accounts?.find((account: any) => account.accountId === adAccountId);

    if (!matchingAccount) {
      toast.error("Image not available for current account");
      return;
    }

    const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

    if (formData.images.includes(resourceName)) {
      setFormData(prev => ({
        ...prev,
        images: prev.images.filter(img => img !== resourceName)
      }));
      return;
    }

    if (formData.images.filter(img => img && typeof img === 'string' && img.trim().length > 0).length >= 20) {
      toast.error("Maximum 20 images allowed");
      return;
    }

    if (!libraryImagesMap.has(resourceName)) {
      setLibraryImagesMap(prevMap => {
        const newMap = new Map(prevMap);
        newMap.set(resourceName, matchingAccount.url);
        return newMap;
      });
    }

    setFormData(prev => ({
      ...prev,
      images: [...prev.images, resourceName]
    }));
  };

  const handleRemoveImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const isImageSelected = (resourceName: string) => {
    return formData.images.includes(resourceName);
  };

  const handleApplyContent = (content: string, field: 'headlines' | 'descriptions') => {
    const currentItems = formData[field];

    const isDuplicate = currentItems.some(item =>
      item.trim().toLowerCase() === content.trim().toLowerCase()
    );

    if (isDuplicate) {
      toast.error(`This ${field.slice(0, -1)} already exists in the ${field} section`);
      return;
    }

    const firstEmptyIndex = currentItems.findIndex(item => item.trim() === '');

    let updatedItems: string[];
    if (firstEmptyIndex !== -1) {
      updatedItems = currentItems.map((item: string, index: number) =>
        index === firstEmptyIndex ? content : item
      );
    } else {
      // If no empty field, replace the last empty one or add to the end
      // Since we always maintain 5 items, we can safely replace the last one
      updatedItems = currentItems.map((item: string, index: number) =>
        index === 4 ? content : item
      );
    }

    setFormData(prev => ({
      ...prev,
      [field]: updatedItems
    }));

    // Check for duplicates after update
    checkForDuplicates(field, updatedItems);

    if (errors.includes(field) || errors.includes(field + "Length")) {
      setErrors(prev => prev.filter(e => e !== field && e !== field + "Length"));
    }
  };

  const handleVideoSelect = (video: YoutubeVideoLibraryData) => {
    const matchingAccount = video.accounts?.find((account: any) => account.accountId === adAccountId);

    if (!matchingAccount) {
      toast.error("Video not available for current account");
      return;
    }

    const resourceName = `customers/${matchingAccount.accountId}/assets/${matchingAccount.assetId}`;

    if (formData.videos.includes(resourceName)) {
      setFormData(prev => ({
        ...prev,
        videos: prev.videos.filter(v => v !== resourceName)
      }));
      return;
    }

    if (formData.videos.filter(v => v && typeof v === 'string' && v.trim().length > 0).length >= 20) {
      toast.error("Maximum 20 videos allowed");
      return;
    }

    setFormData(prev => ({
      ...prev,
      videos: [...prev.videos, resourceName]
    }));
  };

  const isVideoSelected = (resourceName: string) => {
    return formData.videos.includes(resourceName);
  };

  const renderSection = (
    field: keyof Pick<typeof formData, 'headlines' | 'descriptions' | 'images' | 'videos'>,
    title: string,
    placeholder: string,
    minItems: number,
    maxItems: number,
    maxChars: number,
    isTextarea: boolean = false,
    isUrl: boolean = false
  ) => {
    const items = formData[field] as string[];
    const hasError = errors.includes(field) || errors.includes(field + "Length") || errors.includes(field + "Duplicate");

    if (field === "videos") {
      const selectedVideos = items.filter(item => item && typeof item === 'string' && item.trim().length > 0);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className={hasError ? "text-red-500" : ""}>
              {title}
            </Label>
            <div className="text-sm text-muted-foreground">
              {selectedVideos.length}/{maxItems}
            </div>
          </div>

          {selectedVideos.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-4">
              {selectedVideos.map((resourceName, index) => {
                const videoAsset = libraryVideosMap.get(resourceName);
                const thumbnailUrl = videoAsset ? `https://img.youtube.com/vi/${videoAsset.videoId}/mqdefault.jpg` : '';

                return (
                  <div key={index} className="relative group">
                    <div className="aspect-video bg-gray-100 rounded border overflow-hidden">
                      {thumbnailUrl ? (
                        <img
                          src={thumbnailUrl}
                          alt={videoAsset?.videoTitle || `Video ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : null}
                      <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${thumbnailUrl ? 'hidden' : ''}`}>
                        <div>
                          <VideoIcon className="w-4 h-4 mx-auto mb-1" />
                          <p>No Preview</p>
                        </div>
                      </div>
                    </div>

                    {videoAsset && (
                      <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white p-2 text-xs">
                        <p className="truncate">{videoAsset.videoTitle}</p>
                      </div>
                    )}

                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeItem(field, index)}
                    >
                      <XIcon className="w-3 h-3" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          <Button
            type="button"
            variant="link"
            onClick={() => {
              setActiveTab("videos");
            }}
            disabled={selectedVideos.length >= maxItems}
            className="text-left"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Go to video library
          </Button>

          {hasError && (
            <p className="text-sm text-red-500">
              {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
              {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
              {errors.includes(field + "Duplicate") && `Each ${title.slice(0, -1).toLowerCase()} must be unique`}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className={hasError ? "text-red-500" : ""}>
            {title} {hasError && <span className="text-red-500">*</span>}
          </Label>
        </div>

        {items.map((item, index) => (
          <div key={index} className="flex gap-2">
            {isTextarea ? (
              <div className="w-full relative">
                <Textarea
                  placeholder={placeholder}
                  value={item}
                  onChange={(e) => handleChange(field, index, e.target.value)}
                  className={`flex-1 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  maxLength={maxChars}
                />
                <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                  {item.length}/{maxChars}
                </div>
              </div>
            ) : (
              <div className="w-full relative">
                <Input
                  type={isUrl ? "url" : "text"}
                  placeholder={placeholder}
                  value={item}
                  onChange={(e) => handleChange(field, index, e.target.value)}
                  className={`flex-1 ${hasError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  maxLength={maxChars}
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs text-muted-foreground">
                  {item.length}/{maxChars}
                </div>
              </div>
            )}
            {/* Only show remove button for images and videos, not for headlines and descriptions */}
            {((field as string) === 'images' || (field as string) === 'videos') && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => removeItem(field, index)}
                className="flex-shrink-0"
              >
                <XIcon className="w-4 h-4" />
              </Button>
            )}
          </div>
        ))}

        {hasError && (
          <p className="text-sm text-red-500">
            {errors.includes(field) && `At least ${minItems} ${title.toLowerCase()} required`}
            {errors.includes(field + "Length") && `Maximum ${maxChars} characters per ${title.slice(0, -1).toLowerCase()}`}
            {errors.includes(field + "Duplicate") && `Each ${title.slice(0, -1).toLowerCase()} must be unique`}
          </p>
        )}
      </div>
    );
  };

  const renderImagesSection = () => {
    const items = formData.images as string[];
    const hasError = errors.includes("images");
    const selectedImages = items.filter(item => item && typeof item === 'string' && item.trim().length > 0);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className={hasError ? "text-red-500" : ""}>
            Images
          </Label>
          <div className="text-sm text-muted-foreground">
            {selectedImages.length}/20
          </div>
        </div>

        {selectedImages.length > 0 && (
          <div className="grid grid-cols-5 gap-2 mb-4">
            {selectedImages.map((resourceName, index) => {
              const imageAsset = libraryImagesMap.get(resourceName);
              const imageUrl = imageAsset || '';

              return (
                <div key={index} className="relative group">
                  <div className="aspect-square bg-gray-100 rounded border overflow-hidden">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={imageUrl}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                      <div>
                        <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                        <p>Loading...</p>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleRemoveImage(index)}
                  >
                    <XIcon className="w-3 h-3" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <Button
          type="button"
          variant="link"
          onClick={() => {
            setActiveTab("images");
          }}
          disabled={selectedImages.length >= 20}
          className="text-left"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Go to image library
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* <Card> */}
      {/* <CardHeader>
          <CardTitle>Adjust Ad Creative</CardTitle>
        </CardHeader>
        <CardContent> */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Column - Form */}
        <div className="space-y-6 col-span-1">
              <div>
                <Label htmlFor="ad-group-name" className={errors.includes("adGroupName") || errors.includes("adGroupNameDuplicate") ? "text-red-500" : ""}>
                  Ad Group Name <span className="text-red-500">*</span>
                </Label>
                <div className="w-full relative">
                  <Textarea
                    id="ad-group-name"
                    placeholder="Enter ad group name"
                    value={formData.adGroupName}
                    onChange={e => handleFieldChange("adGroupName", e.target.value)}
                    className={errors.includes("adGroupName") || errors.includes("adGroupNameDuplicate") ? "border-red-500 focus-visible:ring-red-500" : ""}
                    maxLength={255}
                  />
                  <div className="absolute inset-y-0 right-0 flex items-end pr-3 pointer-events-none text-xs text-muted-foreground">
                    {formData.adGroupName.length}/{255}
                  </div>
                  {errors.includes("adGroupName") && (
                    <p className="text-sm text-red-500 mt-1">Ad Group Name is required</p>
                  )}
                  {errors.includes("adGroupNameDuplicate") && (
                <p className="text-sm text-red-500 mt-1">This ad group name already exists</p>
                  )}
                </div>
              </div>

              {renderSection("headlines", "Headlines", "Enter headline", 2, 5, 30)}
              {renderSection("descriptions", "Descriptions", "Enter description", 1, 5, 90, true)}
              {renderImagesSection()}
              {renderSection("videos", "Videos", "Select from library", 0, 20, 500, false, false)}
            </div>

            {/* Right Column - Tools */}
        <div className="space-y-4 col-span-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="content" className="flex items-center gap-2">
                <FileTextIcon className="w-4 h-4" />
                    Content Generator
              </TabsTrigger>
              <TabsTrigger value="images" className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                    Image Library
              </TabsTrigger>
              <TabsTrigger value="videos" className="flex items-center gap-2">
                <VideoIcon className="w-4 h-4" />
                    Video Library
              </TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="mt-4">
              <div className="border rounded-lg p-4 min-h-[400px]">
                <ContentGenerator
                  workspaceCode={workspaceCode}
                  adAccountId={adAccountId}
                  formData={{
                    headlines: formData.headlines,
                    descriptions: formData.descriptions
                  }}
                  onApplyContent={handleApplyContent}
                />
              </div>
            </TabsContent>

            <TabsContent value="images" className="mt-4">
              <div className="border rounded-lg p-4 min-h-[400px]">
                <ImageLibrary
                  workspaceCode={workspaceCode}
                  adAccountId={adAccountId}
                  selectedImages={formData.images}
                  onImageSelect={handleImageSelect}
                  onUploadClick={() => setUploadDrawerOpen(true)}
                  maxImages={20}
                  onImageDataUpdate={setLibraryImages}
                  isSelectionMode={true}
                />
              </div>
            </TabsContent>

            <TabsContent value="videos" className="mt-4">
              <div className="border rounded-lg p-4 min-h-[400px]">
                <VideoLibrary
                  workspaceCode={workspaceCode}
                  adAccountId={adAccountId}
                  selectedVideos={formData.videos}
                  onVideoSelect={handleVideoSelect}
                  onUploadClick={() => setUploadVideoDrawerOpen(true)}
                  maxVideos={20}
                  onVideoDataUpdate={setLibraryVideos}
                  isSelectionMode={true}
                />
              </div>
            </TabsContent>
          </Tabs>
            </div>
          </div>
      {/* </CardContent>
      </Card> */}

      {/* Upload Dialogs */}
      <DialogImageUploader
        open={uploadDrawerOpen}
        onOpenChange={setUploadDrawerOpen}
        onUpload={(uploadedData: any) => {
          console.log("Uploaded data:", uploadedData);
          setUploadDrawerOpen(false);
        }}
      />

      <DialogVideoUploader
        open={uploadVideoDrawerOpen}
        onOpenChange={setUploadVideoDrawerOpen}
        onUpload={(uploadedData: any) => {
          console.log("Uploaded data:", uploadedData);
          setUploadVideoDrawerOpen(false);
        }}
      />
    </div>
  );
};
