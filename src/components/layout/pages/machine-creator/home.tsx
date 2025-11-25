"use client";
import { useEffect, useState, Suspense, useRef, useCallback } from "react";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { EyeIcon, PlusIcon, XIcon, Loader2Icon, CheckCircle2Icon, SlashIcon, EditIcon, LightbulbIcon, SettingsIcon, DatabaseIcon, Trash2Icon, ImageIcon, SparklesIcon, SaveIcon, DownloadIcon, UploadIcon, SendIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign, truncateName } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import StrategyTree from './StrategyTree';
import { UploadedElement, GalleryImage, ProjectOptions, CreativeNode, GameInfo, ProjectSaveData } from "./types";
import { AssetBrowser } from "../campaign-manage/asset-browser";
import { CreateQueue } from "@/components/layout/pages/campaign-manage/create-queue";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import HoverZoomImage from "@/components/custom/hover-zoom-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TemplateModal } from "./template-modal";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

import { useKeys } from "@/providers/keys-provider";
import { AssetConfig, CampaignConfig, DataConfigCreatorAdset, QueueGroupConfig } from "@/lib/types";
import { useApiAI } from "@/lib/hooks/use-api-ai";
import { createHash } from 'crypto';
import { data } from "node_modules/cypress/types/jquery";
import { set } from "node_modules/cypress/types/lodash";


// Utility function to validate if a blob URL is still accessible
const validateBlobUrl = async (url: string): Promise<boolean> => {
  try {
    // For blob URLs, we can't use HEAD method - use GET with a small range or just try to fetch
    const response = await fetch(url);
    return response.ok;
  } catch (error) {
    return false;
  }
};

// Utility function to convert image URL to base64
const imageUrlToBase64 = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!url || url.trim().length === 0) {
      reject(new Error('Empty or invalid URL provided'));
      return;
    }

    // For blob URLs, we can directly convert them
    if (url.startsWith('blob:')) {
      console.log(`Converting blob URL: ${url}`);
      fetch(url)
        .then(response => {
          console.log(`Fetch response status: ${response.status}`);
          if (!response.ok) {
            throw new Error(`Failed to fetch blob: ${response.status} ${response.statusText}`);
          }
          return response.blob();
        })
        .then(blob => {
          console.log(`Blob received: type=${blob.type}, size=${blob.size}`);
          if (!blob.type.startsWith('image/')) {
            throw new Error(`Invalid image type: ${blob.type}`);
          }

          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            console.log(`FileReader result: ${result ? result.substring(0, 50) + '...' : 'null'}`);
            if (result && result.startsWith('data:image/')) {
              resolve(result);
            } else {
              reject(new Error('Failed to convert blob to base64'));
            }
          };
          reader.onerror = (error) => {
            console.error('FileReader error:', error);
            reject(new Error('FileReader error'));
          };
          reader.readAsDataURL(blob);
        })
        .catch(error => {
          console.error('Blob conversion error:', error);
          reject(error);
        });
    } else {
      // For external URLs, create a canvas to convert to base64
      const img = new Image();
      img.crossOrigin = 'anonymous';

      const timeout = setTimeout(() => {
        reject(new Error('Image load timeout'));
      }, 10000); // 10 second timeout

      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          // Set canvas size to image size
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;

          // Draw image to canvas
          ctx.drawImage(img, 0, 0);

          // Convert to base64
          const base64 = canvas.toDataURL('image/png', 0.9);
          if (base64 && base64.startsWith('data:image/')) {
            resolve(base64);
          } else {
            reject(new Error('Failed to convert canvas to base64'));
          }
        } catch (error) {
          reject(new Error(`Canvas conversion error: ${error}`));
        }
      };

      img.onerror = () => {
        clearTimeout(timeout);
        // Try again without CORS for localhost development if the first attempt fails
        if (img.crossOrigin === 'anonymous') {
          console.warn(`CORS failed for ${url}, retrying without CORS...`);
          const imgFallback = new Image();
          imgFallback.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                reject(new Error('Failed to get canvas context'));
                return;
              }

              // Set canvas size to image size
              canvas.width = imgFallback.naturalWidth || imgFallback.width;
              canvas.height = imgFallback.naturalHeight || imgFallback.height;

              // Draw image to canvas
              ctx.drawImage(imgFallback, 0, 0);

              // Convert to base64
              const base64 = canvas.toDataURL('image/png', 0.9);
              if (base64 && base64.startsWith('data:image/')) {
                resolve(base64);
              } else {
                reject(new Error('Failed to convert canvas to base64 (fallback)'));
              }
            } catch (error) {
              reject(new Error(`Canvas conversion error (fallback): ${error}`));
            }
          };
          imgFallback.onerror = () => {
            reject(new Error('Failed to load image - both CORS and non-CORS attempts failed'));
          };
          imgFallback.src = url;
        } else {
          reject(new Error('Failed to load image - check URL and CORS settings'));
        }
      };

      img.src = url;
    }
  });
};

export const MachineCreatorSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const { isLoading, isLoadingIdeaTree, doAIMachineGenerate, doAIMachineGenerateIdeaTree } = useApiAI();

  // Upload state
  const [uploadedElements, setUploadedElements] = useState<UploadedElement[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [openTemplateModal, setOpenTemplateModal] = useState(false);
  const blobUrlsRef = useRef<Map<string, number>>(new Map()); // Track blob URLs with reference count
  const savingRef = useRef<boolean>(false); // Track if save operation is in progress

  // Creative
  // Lifted state to preserve inputs
  const [gameInfo, setGameInfo] = useState<GameInfo>({
    name: '',
    introduction: '',
    interest: '',
    location: '',
  });
  const [creativeTree, setCreativeTree] = useState<CreativeNode[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [creativeTrees, setCreativeTrees] = useState<CreativeNode[][]>([]);

  // Track mounted state to handle long async operations safely
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // Function to add blob URL reference
  const addBlobUrlRef = useCallback((url: string) => {
    if (url.startsWith('blob:')) {
      const currentCount = blobUrlsRef.current.get(url) || 0;
      blobUrlsRef.current.set(url, currentCount + 1);
    }
  }, []);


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

  // Function to safely cleanup all blob URLs
  const cleanupAllBlobUrls = useCallback(() => {
    blobUrlsRef.current.forEach((count, url) => {
      URL.revokeObjectURL(url);
    });
    blobUrlsRef.current.clear();
  }, []);

  // Wait for save operations to complete before cleanup
  const waitForSaveCompletion = useCallback(async () => {
    let attempts = 0;
    while (savingRef.current && attempts < 50) { // Max 5 seconds wait
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }
  }, []);

  // Instruction state
  const [promptInstruction, setPromptInstruction] = useState<string>('');
  const [creatorMode, setCreatorMode] = useState<'prompt' | 'creative'>('prompt');
  const [imageCount, setImageCount] = useState<number>(3);

  // Gallery state - Prompt mode
  const [promptGallery, setPromptGallery] = useState<GalleryImage[]>([]);
  // Gallery state - Creative mode
  const [creativeGallery, setCreativeGallery] = useState<GalleryImage[]>([]);

  // const [typeStyles, setTypeStyles] = useState<'random' | 'combo'>('combo');
  const typeStyles = 'combo';

  // User text input state
  const [userTextInput, setUserTextInput] = useState<string>('');

  // Aspect ratio state (single select)
  const [aspectRatios, setAspectRatios] = useState<string[]>(['1:1']);

  // Gallery mode state
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Save state tracking
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Tag-related state
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [availableTags] = useState<string[]>([
    "photography",
    "photorealistic",
    "cartoon",
    "abstract",
    "minimalist",
    "vintage",
    "modern",
    "colorful",
    "bright",
    "casual",
    "artistic",
    "commercial",
    "editorial",
    "portrait",
    "landscape",
    "macro",
    "wide-angle",
    "close-up",
    "high-contrast",
    "soft-lighting",
    "natural",
    "studio",
    "outdoor",
    "indoor",
    "vibrant gradient",
    "isometric",
    "flat design",
    "neon glow",
    "watercolor",
    "retro vintage",
    "cyberpunk",
    "collage mixed media",
    "line art illustration",
  ]
  );

  // Options state object
  const [options, setOptions] = useState<ProjectOptions>({
    referenceExtractCanvasLayout: false
  });

  // Helper function to update options
  const updateOptions = useCallback(<K extends keyof ProjectOptions>(
    key: K,
    value: ProjectOptions[K]
  ) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  }, []);

  // Alert dialog state
  const [alertDialog, setAlertDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => { },
  });

  // Helper function to show confirmation dialog
  const showConfirmDialog = (title: string, description: string, onConfirm: () => void) => {
    setAlertDialog({
      isOpen: true,
      title,
      description,
      onConfirm,
    });
  };

  const closeAlertDialog = () => {
    setAlertDialog({
      isOpen: false,
      title: '',
      description: '',
      onConfirm: () => { },
    });
  };

  // Tag handling functions
  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      } else {
        return [...prev, tag];
      }
    });
    setHasUnsavedChanges(true);
  };

  const handleClearAllTags = () => {
    setSelectedTags([]);
    setHasUnsavedChanges(true);
  };

  const insertTagsIntoPrompt = () => {
    if (selectedTags.length === 0) return;

    const tagsString = selectedTags.join(', ');
    setPromptInstruction(prev => {
      const currentPrompt = prev.trim();
      if (currentPrompt === '') {
        return tagsString;
      } else {
        return currentPrompt + ', ' + tagsString;
      }
    });
    setHasUnsavedChanges(true);
  };

  // Sync state with URL on external changes
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  // Track changes for unsaved work indicator
  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [uploadedElements, promptGallery, promptInstruction, creatorMode, gameInfo, userTextInput, selectedTags, options, typeStyles]);

  const { keys, setKeys } = useKeys();
  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (inited) return;
    setInited(true);

  }, [inited]);

  // Initialize and manage Fancybox
  useEffect(() => {
    if (!inited) return;

    // Destroy any existing Fancybox instance
    Fancybox.destroy();

    // Only bind Fancybox if not in selection mode and gallery has images
    if (!isSelectionMode && promptGallery.length > 0) {
      console.log('🎯 Binding Fancybox for gallery with', promptGallery.length, 'images');

      setTimeout(() => {
        const fancyboxElements = document.querySelectorAll('[data-fancybox="gallery"]');
        console.log('🔍 Found', fancyboxElements.length, 'elements with data-fancybox="gallery"');

        Fancybox.bind('[data-fancybox="gallery"]', {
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

        console.log('✅ Fancybox binding completed');
      }, 100); // Small delay to ensure DOM is updated
    } else {
      console.log('⏸️ Skipping Fancybox binding - isSelectionMode:', isSelectionMode, 'promptGallery.length:', promptGallery.length);
    }
  }, [promptGallery, isSelectionMode, inited]);  // Cleanup object URLs on unmount only

  useEffect(() => {
    return () => {
      // Cleanup Fancybox
      Fancybox.destroy();

      // Cleanup all tracked blob URLs
      blobUrlsRef.current.forEach((count, url) => {
        URL.revokeObjectURL(url);
      });
      blobUrlsRef.current.clear();
    };
  }, []); // Only run on unmount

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

  // Process files helper
  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (uploadedElements.length + fileArray.length > 4) {
      toast.error('Maximum 4 images allowed');
      return;
    }

    fileArray.forEach(async (file, index) => {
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

        toast.info(`Processing ${file.name}...`, { duration: 2000 });

        const resizedImageUrl = await resizeImageToJPG(file);

        if (!resizedImageUrl || !resizedImageUrl.startsWith('blob:')) {
          toast.error(`Failed to process ${file.name}`);
          return;
        }

        addBlobUrlRef(resizedImageUrl);

        const newElement: UploadedElement = {
          id: `upload-${Date.now()}-${index}`,
          url: resizedImageUrl,
          name: file.name,
          file: file
        };

        setUploadedElements(prev => [...prev, newElement]);
      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        toast.error(`Failed to process ${file.name}`);
      }
    });
  }, [uploadedElements, resizeImageToJPG, addBlobUrlRef]);

  // Drag and drop handlers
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

  // Upload handlers
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await processFiles(files);
    }
    // Reset input
    e.target.value = '';
  }, [processFiles]);

  const handleRemoveElement = (id: string) => {
    const element = uploadedElements.find(el => el.id === id);
    if (element) {
      removeBlobUrlRef(element.url);
    }
    setUploadedElements(prev => prev.filter(el => el.id !== id));
  };

  const handleSelectionMode = (checked: boolean) => {
    setIsSelectionMode(checked);
    if (!checked) {
      // Clear selections when turning off selection mode
      setPromptGallery(prev => prev.map(img => ({ ...img, selected: false })));
    }
  };

  // Gallery handlers
  const handleGalleryImageSelect = (id: string, isSelectionMode: boolean) => {
    if (!isSelectionMode) {
      // Fancybox will handle image preview automatically via data-fancybox attribute
      return;
    }

    // Selection logic when in selection mode
    setPromptGallery(prev =>
      prev.map(img =>
        img.id === id ? { ...img, selected: !img.selected } : img
      )
    );
  }; const handleGalleryImageDragStart = (e: React.DragEvent, imageUrl: string) => {
    e.dataTransfer.setData('text/plain', imageUrl);
  };

  const handleClearSelection = () => {
    setPromptGallery(prev =>
      prev.map(img => ({ ...img, selected: false }))
    );
    setIsSelectionMode(false);
  };

  const handleDeleteSelectedImages = () => {
    const selectedCount = selectedImages.length;

    if (selectedCount === 0) {
      toast.error('No images selected for deletion');
      return;
    }

    showConfirmDialog(
      'Delete Selected Images',
      `Are you sure you want to delete ${selectedCount} selected image${selectedCount > 1 ? 's' : ''}? This action cannot be undone.`,
      () => {
        // Remove selected images from gallery
        setPromptGallery(prev => prev.filter(img => !img.selected));
        toast.success(`${selectedCount} image${selectedCount > 1 ? 's' : ''} deleted successfully`);
      }
    );
  };

  const handleTemplateSelectedImages = () => {
    const selectedCount = selectedImages.length;

    if (selectedCount === 0) {
      toast.error('No images selected for deletion');
      return;
    }
    setOpenTemplateModal(true);

  };


  // Get selected images
  const selectedImages = promptGallery.filter(img => img.selected);

  // Generate handlers
  const handleGeneratePrompt = async () => {

    // validate
    if (promptInstruction.trim().length === 0) {
      toast.error('Please enter an instruction for generation');
      return;
    }

    try {
      // Convert uploaded elements to include base64 data
      const uploadedElementsWithBase64 = await Promise.all(
        uploadedElements.map(async (el) => {
          try {
            const base64 = await imageUrlToBase64(el.url);
            return {
              ...el,
              base64: base64
            };
          } catch (error) {
            console.warn(`Failed to convert image ${el.id} to base64:`, error);
            return {
              ...el,
              base64: null
            };
          }
        })
      );



      let promptInstructionWithOptions = promptInstruction.trim();


      if (options.referenceExtractCanvasLayout) {
        // promptInstructionWithOptions += '. Phân tích bố cục các hình đính kèm, tạo hình mới có các thành phần và style tương tự';
      }

      console.log('User text input:', userTextInput);
      console.log('Selected images:', selectedImages);
      console.log('Uploaded elements:', uploadedElementsWithBase64);
      console.log('Instruction:', promptInstructionWithOptions);

      // toast.success('Generation started!');

      const images = uploadedElementsWithBase64.length > 0
        ? uploadedElementsWithBase64.map(img => img.base64).filter((base64): base64 is string => base64 !== null)
        : [];

      const chartRandom = Math.random();

      // Remove all images have isLoading = true before adding new placeholders
      setPromptGallery((prev) => prev.filter(item => !item.isLoading));

      for (let i = 0; i < imageCount; i++) {
        const placeholderId = `${chartRandom}_${i}`;
        const placeholderFile = {
          id: placeholderId,
          url: '',
          isLoading: true,
        };
        setPromptGallery((prev) => {
          // Remove any existing item with the same id before adding
          const filtered = prev.filter(item => item.id !== placeholderId);
          return [placeholderFile, ...filtered];
        });
      }

      // Create array of promises for parallel API calls
      // Initialize shared state for tag selection based on availability
      const shuffledTags = [...selectedTags].sort(() => Math.random() - 0.5); // Shuffle tags for randomness

      const generatePromises = Array.from({ length: imageCount }, (_, index) => {
        let promptInstructionWithStyle = promptInstructionWithOptions;
        if (selectedTags.length > 0) {
          let tagsString = '';
          /* if (typeStyles === 'random') {
            if (selectedTags.length < imageCount) {
              // If totalTags < imageCount, then random any tags
              tagsString = shuffledTags[Math.floor(Math.random() * shuffledTags.length)];
            } else {
              // Each doAIMachineGenerate uses unique tag (cycle through shuffled tags)
              tagsString = shuffledTags[index % shuffledTags.length];
            }
          } else  */
          if (typeStyles === 'combo') {
            // Combo: use all selected tags
            tagsString = selectedTags.join(', ');
          }
          promptInstructionWithStyle += '. With style: ' + tagsString;
        }
        return doAIMachineGenerate({
          action: 'generate',
          workspaceCode,
          adAccountId,
          images,
          instruction: promptInstructionWithStyle,
          customPrompt: userTextInput,
          options,
          ratio: aspectRatios[0] || '1:1',
        })
      });

      // Execute all API calls and process responses individually as they complete
      generatePromises.forEach(async (promise, batchIndex) => {
        try {
          const responseData = await promise;

          if (responseData?.error) {
            console.warn(`Generation batch ${batchIndex + 1} failed:`, responseData.error);
            // Remove the loading placeholder for failed request
            setPromptGallery((prev) => prev.filter(item => item.id !== `${chartRandom}_${batchIndex}`));
            return;
          }

          const files = responseData?.files ?? [];
          const generatedFiles = files.map((f: any) => ({
            id: `${chartRandom}_${batchIndex}`,
            url: f.thumb_path_full,
            file_path: f.file_path,
            file_path_full: f.file_path_full,
            thumb_path: f.thumb_path,
            thumb_path_full: f.thumb_path_full,
            selected: false
          }));

          // Update gallery with new images for this specific response
          if (generatedFiles.length > 0) {
            setPromptGallery((prev) => {
              // Replace the loading placeholder with actual generated files
              return prev.map(item => {
                const matchingFile = generatedFiles.find((file: any) => file.id === item.id);
                return matchingFile || item;
              });
            });
          } else {
            // Remove loading placeholder if no files were generated
            setPromptGallery((prev) => prev.filter(item => item.id !== `${chartRandom}_${batchIndex}`));
          }

        } catch (error) {
          console.error(`Error processing generation batch ${batchIndex + 1}:`, error);
          // Remove the loading placeholder for failed request
          setPromptGallery((prev) => prev.filter(item => item.id !== `${chartRandom}_${batchIndex}`));
        }
      });


      // setIsFloatPromptVisible(false);
      // setGeneratePrompt('');
    } catch (error) {
      console.error('Error processing canvas images:', error);
      toast.error('Failed to process canvas images');
    }
  };
  // Generate handlers
  const handleGenerateCreative = async () => {

    // validate
    if (gameInfo.introduction.trim().length === 0) {
      toast.error('Please enter an introduction for generation');
      return;
    }

    try {
      // Convert uploaded elements to include base64 data
      const uploadedElementsWithBase64 = await Promise.all(
        uploadedElements.map(async (el) => {
          try {
            const base64 = await imageUrlToBase64(el.url);
            return {
              ...el,
              base64: base64
            };
          } catch (error) {
            console.warn(`Failed to convert image ${el.id} to base64:`, error);
            return {
              ...el,
              base64: null
            };
          }
        })
      );

      const images = uploadedElementsWithBase64.length > 0
        ? uploadedElementsWithBase64.map(img => img.base64).filter((base64): base64 is string => base64 !== null)
        : [];

      let creativeIntroductionWithOptions = gameInfo.introduction.trim();


      console.log('User text input:', userTextInput);
      console.log('Instruction:', creativeIntroductionWithOptions);


      // Remove all images have isLoading = true before adding new placeholders
      setPromptGallery((prev) => prev.filter(item => !item.isLoading));
      setCreativeGallery((prev) => prev.filter(item => !item.isLoading));

      // Call API to create prompts based on creative inputs
      const responseData = await doAIMachineGenerateIdeaTree({
        workspaceCode,
        adAccountId,
        name: gameInfo.name.trim(),
        treeDepth: 3,
        interest: gameInfo.interest,
        location: gameInfo.location.trim(),
        introduction: creativeIntroductionWithOptions,
        customPrompt: userTextInput.trim(),
        images,
        options,
      });
      if (responseData?.error) {
        return;
      }

      const tree = responseData.idea_tree as CreativeNode[];

      const logRecursive = (nodes: CreativeNode[]) => {
        nodes.forEach(node => {
          if (node.type === 'leaf' && node.visualPrompt) {
            console.groupCollapsed(`%cLeaf: ${node.title}`, "color: #fbbf24");
            console.log(`%cPrompt:`, "font-weight: bold;", node.visualPrompt);
            console.log(`%cHeadline:`, "font-weight: bold;", node.recommendedText);
            console.groupEnd();
          }
          if (node.children) {
            logRecursive(node.children);
          }
        });
      };
      logRecursive(tree);

      // 1. Generate Strategy Tree (Root nodes)
      const rootNodes = tree;
      // 2. Set initial status to 'waiting' for all leaves
      const initializedNodes = initializeTreeStatus(rootNodes);

      setCreativeTree(initializedNodes);

      // 3. Add the new tree to creativeTrees array (as an array of trees)
      setCreativeTrees(prev => [initializedNodes, ...prev]);

    } catch (error) {
      console.error('Error processing generate:', error);
      toast.error('Failed to process generate');
    }
  };

  // Queue Processor: Watch for changes in tree or processing state
  // STRICT SERIAL PROCESSING to avoid 429 Resource Exhausted
  useEffect(() => {
    const processQueue = async () => {
      console.log('🚦 Checking creative tree queue...', isProcessingQueue);
      if (isProcessingQueue) return;

      // Find 10 waiting node
      const batch = findWaitingNodes(creativeTree, 10);

      if (batch.length === 0) return; // Nothing to do

      setIsProcessingQueue(true);

      // Convert uploaded elements to include base64 data (once for all nodes)
      const uploadedElementsWithBase64 = await Promise.all(
        uploadedElements.map(async (el) => {
          try {
            const base64 = await imageUrlToBase64(el.url);
            return {
              ...el,
              base64: base64
            };
          } catch (error) {
            console.warn(`Failed to convert image ${el.id} to base64:`, error);
            return {
              ...el,
              base64: null
            };
          }
        })
      );

      const imagesRef = uploadedElementsWithBase64.length > 0
        ? uploadedElementsWithBase64.map(img => img.base64).filter((base64): base64 is string => base64 !== null)
        : [];

      // Process all nodes in batch in parallel
      await Promise.all(
        batch.map(async (node) => {
          // 1. Mark as loading
          if (isMountedRef.current) updateNodeStatus(node.id, 'loading');

          try {
            // 2. Process Node
            if (!node.visualPrompt) {
              throw new Error("Missing visual prompt");
            }

            // Generate
            const images = await doAIMachineGenerate({
              action: 'generate',
              workspaceCode,
              adAccountId,
              images: imagesRef,
              instruction: node.visualPrompt,
            })

            const imagesGenerated = images?.files?.map((f: any) => f.thumb_path_full) || [];

            if (isMountedRef.current) {
              updateNodeData(node.id, {
                generatedImages: imagesGenerated,
                status: 'success'
              });
            }
          } catch (err: any) {
            console.error(`Failed generation for node ${node.id}`, err);
            const errorMsg = typeof err === 'string' ? err : JSON.stringify(err);
            const isRateLimit =
              err.status === 429 ||
              err.status === 'RESOURCE_EXHAUSTED' ||
              errorMsg.includes('429') ||
              errorMsg.includes('RESOURCE_EXHAUSTED');

            if (isMountedRef.current) {
              if (isRateLimit) {
                const currentRetries = node.retryCount || 0;

                if (currentRetries >= 3) {
                  // Stop retrying after 3 attempts
                  console.error(`Node ${node.id} failed after ${currentRetries} retries due to Rate Limit.`);
                  // updateNodeData(node.id, { status: 'failed' });
                } else {
                  // Backoff and retry
                  console.warn(`Rate limit hit (429). Backing off for 60s. Retry ${currentRetries + 1}/3`);
                  updateNodeStatus(node.id, 'cooldown');

                  // Hard wait for 60s
                  await new Promise(r => setTimeout(r, 60000));

                  // Increment retry count and queue again
                  if (isMountedRef.current) {
                    updateNodeData(node.id, {
                      status: 'waiting',
                      retryCount: currentRetries + 1
                    });
                  }
                }
              } else {
                // Hard failure (e.g. safety filter or prompt error)
                updateNodeStatus(node.id, 'failed');
              }
            }
          }
        })
      );

      // Delay between batches to avoid rate limits
      if (isMountedRef.current) {
        await new Promise(r => setTimeout(r, 5000));
        setIsProcessingQueue(false);
      }
    };

    processQueue();
    // We do NOT put a cleanup function that toggles isMounted here,
    // because we want the async closure to persist across re-renders if it's holding the queue lock.
  }, [creativeTree, isProcessingQueue, gameInfo]);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.type === 'number' || e.target.name === 'variationCount' || e.target.name === 'treeDepth'
      ? parseInt(e.target.value)
      : e.target.value;

    setGameInfo({ ...gameInfo, [e.target.name]: value });
  };

  // Helper to find waiting nodes (Up to limit)
  const findWaitingNodes = (nodes: CreativeNode[], limit: number): CreativeNode[] => {
    const found: CreativeNode[] = [];

    const traverse = (currentNodes: CreativeNode[]) => {
      for (const node of currentNodes) {
        if (found.length >= limit) return;

        if (node.type === 'leaf' && node.status === 'waiting') {
          found.push(node);
        }

        if (node.children) {
          traverse(node.children);
        }
      }
    };

    traverse(nodes);
    return found;
  };
  // Helper to initialize tree with 'waiting' status and retryCount
  const initializeTreeStatus = (nodes: CreativeNode[]): CreativeNode[] => {
    return nodes.map(node => {
      if (node.type === 'leaf') {
        return { ...node, status: 'waiting', retryCount: 0 };
      }
      if (node.children) {
        return { ...node, children: initializeTreeStatus(node.children) };
      }
      return node;
    });
  };
  const updateNodeStatus = (id: string, status: CreativeNode['status']) => {
    setCreativeTree(prev => updateTreeRecursive(prev, id, (n) => ({ ...n, status })));
    // update the creativeTrees array as well
    setCreativeTrees(prevTrees =>
      prevTrees.map(tree =>
        updateTreeRecursive(tree, id, (n) => ({ ...n, status }))
      )
    );
  };
  const updateNodeData = useCallback((id: string, data: Partial<CreativeNode>) => {
    setCreativeTree(prev => updateTreeRecursive(prev, id, (n) => ({ ...n, ...data })));
    // update the creativeTrees array as well
    setCreativeTrees(prevTrees =>
      prevTrees.map(tree =>
        updateTreeRecursive(tree, id, (n) => ({ ...n, ...data }))
      )
    );
  }, []);
  // Helper to update a node deep in the tree
  const updateTreeRecursive = (nodes: CreativeNode[], id: string, updater: (n: CreativeNode) => CreativeNode): CreativeNode[] => {
    return nodes.map(node => {
      if (node.id === id && node.status !== 'success') {
        return updater(node);
      }
      if (node.children) {
        return { ...node, children: updateTreeRecursive(node.children, id, updater) };
      }
      return node;
    });
  };

  // Save/Load handlers
  const handleSaveProject = useCallback(async () => {
    if (isSaving || savingRef.current) return;

    try {
      setIsSaving(true);
      savingRef.current = true;
      toast.info('Converting images to base64...', { duration: 2000 });

      const uploadedElementsWithBase64 = await Promise.all(
        uploadedElements.map(async (el, index) => {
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
              url: el.url
            };
          }
        })
      );

      const validElements = uploadedElementsWithBase64.filter(el => el !== null) as UploadedElement[];

      const saveData: ProjectSaveData = {
        uploadedElements: validElements,
        promptGallery,
        promptInstruction,
        creatorMode,
        gameInfo,
        userTextInput,
        selectedTags,
        aspectRatios,
        options,
        typeStyles,
        creativeTrees,
        version: '1.0',
        savedAt: new Date().toISOString()
      };

      const dataStr = JSON.stringify(saveData, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `project-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setHasUnsavedChanges(false);
      setLastSaveTime(new Date());
      localStorage.removeItem('project-autosave');
      toast.success('Project saved!');
    } catch (error) {
      console.error('Error saving project:', error);
      toast.error('Failed to save project');
    } finally {
      setIsSaving(false);
      savingRef.current = false;
    }
  }, [uploadedElements, promptInstruction, creatorMode, gameInfo, userTextInput, options, promptGallery, selectedTags, isSaving]);

  const handleLoadProject = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          const saveData: ProjectSaveData = JSON.parse(content);

          if (!saveData.uploadedElements || !Array.isArray(saveData.uploadedElements)) {
            throw new Error('Invalid save file format');
          }

          await waitForSaveCompletion();

          uploadedElements.forEach(el => {
            removeBlobUrlRef(el.url);
          });

          const processedElements = saveData.uploadedElements
            .map(el => {
              const hasValidBase64 = el.base64 && el.base64.startsWith('data:image/');
              const hasValidUrl = el.url && el.url.length > 0;

              if (!hasValidBase64 && !hasValidUrl) {
                return null;
              }

              return {
                ...el,
                url: el.base64 || el.url
              };
            })
            .filter(el => el !== null) as UploadedElement[];

          setUploadedElements(processedElements);
          setPromptGallery(saveData.promptGallery || (saveData as any).galleryImages || []);
          setPromptInstruction(saveData.promptInstruction || (saveData as any).instructionPrompt || '');
          setCreatorMode(saveData.creatorMode || 'prompt');
          setGameInfo(saveData.gameInfo || {
            name: (saveData as any).creativeName || '',
            introduction: (saveData as any).creativeIntroduction || '',
            interest: (saveData as any).creativeInterest || '',
            location: (saveData as any).creativeLocation || '',
          });
          setUserTextInput(saveData.userTextInput || '');
          setSelectedTags(saveData.selectedTags || []);
          setAspectRatios(saveData.aspectRatios || ['1:1']);
          setOptions(saveData.options || { referenceExtractCanvasLayout: false });
          setCreativeTrees(saveData.creativeTrees || []);
          if (saveData.creativeTrees && saveData.creativeTrees.length > 0) {
            setCreativeTree(saveData.creativeTrees[0] || [])
          }
          // setTypeStyles(saveData.typeStyles || 'random');
          setHasUnsavedChanges(false);
          setLastSaveTime(new Date(saveData.savedAt));
          localStorage.removeItem('project-autosave');

          toast.success('Project loaded successfully!');
        } catch (error) {
          console.error('Error loading project:', error);
          toast.error('Failed to load project');
        }
      };

      reader.readAsText(file);
    };

    input.click();
  }, [uploadedElements]);

  const handleClearProject = useCallback(() => {
    /* if (uploadedElements.length === 0 && promptGallery.length === 0 && !promptInstruction && !gameInfo.name && !gameInfo.introduction && !gameInfo.interest && !gameInfo.location && !userTextInput) {
      toast.info('Project is already empty');
      return;
    } */

    showConfirmDialog(
      'Clear Project',
      'Are you sure you want to clear the project? This action cannot be undone.',
      () => {
        uploadedElements.forEach(el => {
          removeBlobUrlRef(el.url);
        });

        setUploadedElements([]);
        setPromptInstruction('');
        setCreatorMode('prompt');
        setGameInfo({
          name: '',
          introduction: '',
          interest: '',
          location: '',
        });
        setUserTextInput('');
        setOptions({ referenceExtractCanvasLayout: false });

        setPromptGallery([]);
        setCreativeGallery([]);
        setSelectedTags([]);
        setHasUnsavedChanges(true);
        setCreativeTree([]);
        setCreativeTrees([]);

        localStorage.removeItem('project-autosave');


        toast.success('Project cleared successfully!');
      }
    );
  }, [uploadedElements, promptGallery, promptInstruction, gameInfo, userTextInput, showConfirmDialog]);

  // Keyboard shortcuts for save/load
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSaveProject();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        handleLoadProject();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSaveProject, handleLoadProject]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return 'You have unsaved changes. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Auto-save to localStorage every 30 seconds
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const autoSaveInterval = setInterval(async () => {
      // Skip auto-save if manual save is in progress to prevent race conditions
      if (savingRef.current) {
        console.log('Skipping auto-save: Manual save in progress');
        return;
      }

      try {
        // For auto-save, only convert blob URLs to base64 to preserve local changes
        // External URLs are kept as-is for performance
        const uploadedElementsForAutoSave = await Promise.all(
          uploadedElements.map(async (el) => {
            const elementToSave = { ...el };

            // Only convert blob URLs to base64 for auto-save
            if (el.url.startsWith('blob:')) {
              try {
                const base64 = await imageUrlToBase64(el.url);
                elementToSave.base64 = base64;
                elementToSave.url = ''; // Clear blob URL
              } catch (error) {
                console.warn(`Auto-save: Failed to convert blob image ${el.id} to base64:`, error);
              }
            }

            return elementToSave;
          })
        );

        const autoSaveData: ProjectSaveData = {
          uploadedElements: uploadedElementsForAutoSave,
          promptGallery,
          promptInstruction,
          creatorMode,
          gameInfo,
          userTextInput,
          selectedTags,
          aspectRatios,
          options,
          typeStyles,
          creativeTrees,
          version: '1.0',
          savedAt: new Date().toISOString()
        };

        localStorage.setItem('project-autosave', JSON.stringify(autoSaveData));
        setLastAutoSave(new Date());
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, 30000); // Auto-save every 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [hasUnsavedChanges, uploadedElements, promptGallery, promptInstruction, creatorMode, gameInfo, userTextInput, selectedTags, options, typeStyles]);


  // Load auto-save on component mount
  useEffect(() => {
    if (inited) return;

    try {
      const autoSaveData = localStorage.getItem('project-autosave');
      if (autoSaveData) {
        const saveData: ProjectSaveData = JSON.parse(autoSaveData);
        const autoSaveDate = new Date(saveData.savedAt);

        // Only load auto-save if it's less than 24 hours old
        const hoursDiff = (new Date().getTime() - autoSaveDate.getTime()) / (1000 * 60 * 60);
        if (hoursDiff < 24 && (saveData.uploadedElements?.length > 0 || saveData.promptGallery?.length > 0 || (saveData as any).galleryImages?.length > 0 || saveData.promptInstruction || (saveData as any).instructionPrompt || saveData.gameInfo?.name || saveData.gameInfo?.introduction || saveData.gameInfo?.interest || saveData.gameInfo?.location || saveData.userTextInput)) {
          // window.confirm(`Found auto-saved work from ${autoSaveDate.toLocaleString()}. Would you like to restore it?`)
          if (1 == 1) {
            // Process auto-saved images - use base64 if available, otherwise fallback to URL
            const processedAutoSaveElements = saveData.uploadedElements.map(el => ({
              ...el,
              url: el.base64 || el.url, // Prefer base64, fallback to original URL
            }));

            // Load gallery images from auto-save
            const autoSaveGallery = saveData.promptGallery || (saveData as any).galleryImages || [];

            setUploadedElements(processedAutoSaveElements);
            setPromptGallery(autoSaveGallery);
            setPromptInstruction(saveData.promptInstruction || (saveData as any).instructionPrompt || '');
            setCreatorMode(saveData.creatorMode || 'prompt');
            setGameInfo(saveData.gameInfo || {
              name: (saveData as any).creativeName || '',
              introduction: (saveData as any).creativeIntroduction || '',
              interest: (saveData as any).creativeInterest || '',
              location: (saveData as any).creativeLocation || '',
            });
            setUserTextInput(saveData.userTextInput || '');
            setSelectedTags(saveData.selectedTags || []);
            setAspectRatios(saveData.aspectRatios || ['1:1']);
            setOptions(saveData.options || { referenceExtractCanvasLayout: false });
            setCreativeTrees(saveData.creativeTrees || []);
            setIsProcessingQueue(false);
            // setTypeStyles(saveData.typeStyles || 'random'); // Load typeStyles with default fallback
            setLastAutoSave(autoSaveDate);
            // toast.success('Auto-saved work restored!');
          }
        }
      }
    } catch (error) {
      console.error('Failed to load auto-save:', error);
    }
  }, [inited]);

  if (!inited) return null;

  console.log('Rendered CreatorPage');

  return (
    <>
      <div className="flex flex-col h-full">
        <Header />

        {/* Main 3-column layout */}
        <div className="flex-1 grid grid-cols-5 gap-4 p-4 min-h-0">
          {/* First Column - Upload Elements */}
          <div className="border rounded-lg bg-white dark:bg-white/10 shadow-sm col-span-2 flex flex-col">
            <div className="p-4 border-b">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                <h3 className="font-semibold">Creator</h3>
                {hasUnsavedChanges && (
                  <Badge variant="outline" className="text-xs">
                    Unsaved
                  </Badge>
                )}
                {lastSaveTime && !hasUnsavedChanges && (
                  <Badge variant="secondary" className="text-xs">
                    Saved {lastSaveTime.toLocaleTimeString()}
                  </Badge>
                )}
                {/* {lastAutoSave && hasUnsavedChanges && (
                  <Badge variant="outline" className="text-xs">
                    Auto-saved {lastAutoSave.toLocaleTimeString()}
                  </Badge>
                )} */}

              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Upload images to include them in your generation
              </p>

              {/* Save/Load Controls */}
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveProject}
                  className="flex-1X"
                  title="Save Project (Cmd/Ctrl + S)"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2Icon className="w-3 h-3 mr-1 animate-spin" />
                  ) : (
                    <SaveIcon className="w-3 h-3 mr-1" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLoadProject}
                  className="flex-1X"
                  title="Load Project (Cmd/Ctrl + O)"
                >
                  <UploadIcon className="w-3 h-3 mr-1" />

                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearProject}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-primary"
                  title="Clear All"
                >
                  <Trash2Icon className="w-3 h-3 mr-1" />
                </Button>
              </div>
            </div>

            <div className="p-4 flex flex-col gap-4 overflow-auto flex-1">
              <div className={cn("grid grid-cols-5 gap-4 w-full")}
                onDragOver={uploadedElements.length < 4 ? handleDragOver : undefined}
                onDragLeave={uploadedElements.length < 4 ? handleDragLeave : undefined}
                onDrop={uploadedElements.length < 4 ? handleDrop : undefined}
              >
                {/* Upload Button */}
                {uploadedElements.length < 4 && (
                  <div className={cn(isDragging ? "col-span-5" : "col-span-1 aspect-square")}>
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
                  </div>
                )}

                {/* Uploaded Elements */}
                {!isDragging && uploadedElements.map((element) => (
                  <div key={element.id} className="group relative aspect-square bg-background rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition-all">
                    <img
                      src={element.url}
                      alt={element.name}
                      className="w-full h-full object-cover"
                    />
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

              <Tabs value={creatorMode} onValueChange={(v) => setCreatorMode(v as 'prompt' | 'creative')}>
                <TabsList>
                  <TabsTrigger value="prompt">Prompt</TabsTrigger>
                  <TabsTrigger value="creative">Creative</TabsTrigger>
                </TabsList>
                <TabsContent value="prompt">
                  <div className="w-full border rounded-lg bg-white dark:bg-white/10 shadow-sm">
                    <div className="p-4 flex flex-col ">
                      <div className="flex-1 flex flex-col">
                        <div className="flex-1">
                          <div>Instruction Prompt</div>

                          <Textarea
                            id="instruction-prompt"
                            value={promptInstruction}
                            onChange={(e) => setPromptInstruction(e.target.value)}
                            placeholder="Enter your detailed instructions here..."
                            className="h-[120px]"
                          />
                        </div>



                        {/* Tags Section */}
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center justify-between">
                            {/* <Select value={typeStyles} onValueChange={(value) => setTypeStyles(value as 'random' | 'combo')}>
                              <SelectTrigger className="w-[120px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="combo">Combo</SelectItem>
                                <SelectItem value="random">Random</SelectItem>
                              </SelectContent>
                            </Select> */}
                            {/* Reference Extract Canvas Layout Option */}
                            {/*  <div className="flex items-center space-x-2">
                          <Switch
                            id="reference-extract-canvas-layout"
                            checked={options.referenceExtractCanvasLayout}
                            onCheckedChange={(checked) => updateOptions('referenceExtractCanvasLayout', checked)}
                          />
                          <Label htmlFor="reference-extract-canvas-layout" className="text-sm font-medium">
                            Reference extract layout
                          </Label>
                        </div> */}
                            {/* <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={insertTagsIntoPrompt}
                            disabled={selectedTags.length === 0}
                            className="h-7 px-2 text-xs"
                          >
                            <PlusIcon className="w-3 h-3 mr-1" />
                            Add to Prompt
                          </Button>
                        </div> */}
                          </div>

                          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleClearAllTags}
                              disabled={selectedTags.length === 0}
                              className="h-7 px-2 text-xs text-red-600 hover:text-red-700 dark:text-primary"
                            >
                              <XIcon className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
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
                                  onClick={() => handleTagToggle(tag)}
                                >
                                  {tag}
                                  {/* {isSelected && (
                                <XIcon className="w-3 h-3 ml-1" />
                              )} */}
                                </Badge>
                              );
                            })}
                          </div>

                          {/* {selectedTags.length > 0 && (
                        <div className="text-xs text-gray-500">
                          {selectedTags.length} tag{selectedTags.length !== 1 ? 's' : ''} selected
                        </div>
                      )} */}
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="creative">
                  <div className="w-full border rounded-lg bg-white dark:bg-white/10 shadow-sm">
                    <div className="p-4 flex flex-col ">
                      <div className="flex-1 flex flex-col">
                        <div className="flex-1">
                          <Label htmlFor="creative-name">Name</Label>
                          <Input
                            name="name"
                            value={gameInfo.name}
                            onChange={handleChange}
                            id="creative-name"
                            placeholder="Enter the creative name"
                            className="mt-1"
                          />
                        </div>
                      </div>
                      <div className="flex-1 flex flex-col">
                        <div className="flex-1">
                          <Label htmlFor="creative-introduction">Introduction</Label>
                          <Textarea
                            id="creative-introduction"
                            name="introduction"
                            value={gameInfo.introduction}
                            onChange={handleChange}
                            placeholder="Enter your detailed instructions here..."
                            className="h-[120px]"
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
                            value={gameInfo.interest}
                            onChange={handleChange}
                            placeholder="Casino, Poker, Football..."
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor="creative-location">Location</Label>
                          <Input
                            id="creative-location"
                            name="location"
                            value={gameInfo.location}
                            onChange={handleChange}
                            placeholder="Vietnam, Thailand, Global..."
                            className="mt-1"
                          />
                        </div>
                      </div>
                      {/* <div className="flex-1 text-sm text-gray-600">
                        Generate creative need 30s to 1min depending on the tree depth and variation count. Please be patient.
                      </div> */}
                    </div>

                  </div>

                </TabsContent>
              </Tabs>

              {/* Second Column - Instructions */}

            </div>

          </div>


          {/* Second Column - Gallery */}
          <div className="border rounded-lg col-span-3 bg-white dark:bg-white/10 shadow-sm flex flex-col items-between">
            <div className="p-4 border-b">
              <div className="flex items-center gap-2">
                <DatabaseIcon className="w-4 h-4" />
                <h3 className="font-semibold">Gallery</h3>
                <div className="flex items-center gap-2 ml-auto">
                  {/* {isSelectionMode && selectedImages.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearSelection}
                      className=" hover:bg-gray-50 border-gray-200 text-red-600 hover:text-red-700 dark:text-primary"
                      title="Clear all selections"
                    >
                      <SlashIcon className="w-3 h-3 mr-1" />
                      Clear
                    </Button>
                  )} */}
                  {isSelectionMode && selectedImages.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeleteSelectedImages}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 dark:text-primary"
                      title={`Delete ${selectedImages.length} selected image${selectedImages.length > 1 ? 's' : ''}`}
                    >
                      <Trash2Icon className="w-3 h-3 mr-1" />
                      {selectedImages.length > 0 ? `${selectedImages.length} image(s)` : ''}
                    </Button>
                  )}
                  {isSelectionMode && selectedImages.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleTemplateSelectedImages}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200 dark:text-primary"
                      title={`Apply Template to ${selectedImages.length} selected image${selectedImages.length > 1 ? 's' : ''}`}
                    >
                      <SendIcon className="w-3 h-3 mr-1" />
                      Apply ({selectedImages.length})
                    </Button>
                  )}
                  <Switch
                    checked={isSelectionMode}
                    onCheckedChange={handleSelectionMode}
                    className="scale-75"
                  />
                  <span className="text-sm text-muted-foreground">
                    {isSelectionMode ? 'Selection' : 'Preview'}
                  </span>
                  <Badge variant="secondary">
                    {selectedImages.length} selected
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {isSelectionMode
                  ? "Click images to select/deselect them for generation"
                  : "Click images to view in full size • Toggle selection mode to select multiple images"
                }
              </p>
            </div>

            <div className="p-4 h-[400px] grow overflow-auto ">
              {creatorMode == 'creative' && creativeTrees.length > 0 && (
                <div className="space-y-8">
                  {creativeTrees.map((tree, index) => (
                    <div key={index} className="border rounded-lg p-4 bg-white/5">
                      <div className="mb-4 flex items-center gap-2">
                        <h4 className="font-semibold text-sm text-muted-foreground">
                          Creative Tree #{index + 1}
                        </h4>
                        <Badge variant="secondary" className="text-xs">
                          {tree.length} {tree.length === 1 ? 'strategy' : 'strategies'}
                        </Badge>
                      </div>
                      <StrategyTree
                        roots={tree}
                        onNodeUpdate={updateNodeData}
                      // overlayFrame={selectedFrame}
                      // frameLibrary={frameLibrary}
                      // onAddToLibrary={handleAddToLibrary}
                      // onSelectFrame={setSelectedFrame}
                      />
                    </div>
                  ))}
                </div>
              )}
              {creatorMode == 'creative' && creativeTrees.length === 0 && (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>No creative trees generated yet. Click "Generate Creative" to start.</p>
                </div>
              )}
              {creatorMode == 'prompt' && <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3 w-full">
                {promptGallery.map((image) => (
                  <div
                    key={image.id}
                    className={cn(
                      "relative group cursor-pointer border-2 rounded-lg overflow-hidden transition-all aspect-square",
                      isSelectionMode && image.selected
                        ? "border-blue-500 ring-2 ring-blue-200"
                        : "border-gray-200 hover:border-gray-300 dark:border-gray-200/30"
                    )}
                    onClick={(e) => {
                      if (!isSelectionMode) {
                        // Prevent the click from interfering with Fancybox
                        e.stopPropagation();
                        return;
                      }
                      handleGalleryImageSelect(image.id, isSelectionMode);
                    }}
                  >
                    <div
                      // draggable
                      // onDragStart={(e) => handleGalleryImageDragStart(e, image.url)}
                      className="relative w-full h-full"
                    >
                      {image.isLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                          <Loader2Icon className="w-6 h-6 text-gray-400 animate-spin" />
                        </div>
                      ) :
                        (<img
                          src={image.url}
                          alt={image.name}
                          className="w-full h-full object-cover"
                          {...(!isSelectionMode && {
                            'data-fancybox': 'gallery',
                            'data-src': image.url || image.url,
                            'data-caption': image.name || 'Image preview'
                          })}
                          draggable={false}
                          // crossOrigin="anonymous"
                          onError={(e) => {
                            console.warn(`Failed to load gallery image: ${image.url}`);
                            // Fallback styling for failed images
                            e.currentTarget.style.backgroundColor = '#f3f4f6';
                            e.currentTarget.style.border = '2px dashed #d1d5db';
                          }}
                        />)}

                      {!isSelectionMode && !image.isLoading && (
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center pointer-events-none">
                          <EyeIcon className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                        </div>
                      )}

                      {isSelectionMode && image.selected && (
                        <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                          <CheckCircle2Icon className="w-6 h-6 text-blue-600" />
                        </div>
                      )}

                    </div>
                  </div>
                ))}
              </div>}

            </div>
          </div>
        </div>

        {/* User Text Input and Generate Tab System */}
        <div className="p-4 border-t bg-white dark:bg-white/10">
          <div className="flex gap-3 items-center">
            <div className="flex-1">
              <Textarea
                id="user-text-input"
                value={userTextInput}
                onChange={(e) => setUserTextInput(e.target.value)}
                placeholder="Enter text for generation..."
                className="min-h-[40px]"
              />
            </div>
            <div className="flex items-center gap-2">
              {/* Aspect Ratio Badge Selectors */}
              <div className="flex gap-1">
                <Badge
                  variant={aspectRatios.includes('1:1') ? "default" : "outline"}
                  className={cn(
                    "cursor-pointer text-xs px-3 py-1 transition-colors",
                    aspectRatios.includes('1:1')
                      ? "bg-blue-500 text-white hover:bg-blue-600"
                      : "hover:bg-gray-100 border-gray-300"
                  )}
                  onClick={() => {
                    // Set to only 1:1, removing 9:16 if present
                    setAspectRatios(['1:1']);
                  }}
                >
                  1:1
                </Badge>
                <Badge
                  variant={aspectRatios.includes('9:16') ? "default" : "outline"}
                  className={cn(
                    "cursor-pointer text-xs px-3 py-1 transition-colors",
                    aspectRatios.includes('9:16')
                      ? "bg-blue-500 text-white hover:bg-blue-600"
                      : "hover:bg-gray-100 border-gray-300"
                  )}
                  onClick={() => {
                    // Set to only 9:16, removing 1:1 if present
                    setAspectRatios(['9:16']);
                  }}
                >
                  9:16
                </Badge>
              </div>

              {/* Image Count Selector */}
              {creatorMode == "prompt" && <Select value={imageCount.toString()} onValueChange={(value) => setImageCount(Number(value))}>
                <SelectTrigger className="w-[80px]" id="image-count">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                </SelectContent>
              </Select>}
            </div>

            <Button
              onClick={creatorMode == "prompt" ? handleGeneratePrompt : handleGenerateCreative}
              disabled={isLoadingIdeaTree || (promptInstruction.trim().length === 0 && gameInfo.introduction.trim().length === 0)}
            >
              {isLoadingIdeaTree ? <Loader2Icon className="w-3 h-3  animate-spin" /> : <SparklesIcon className="w-4 h-4" />}
              {creatorMode == "prompt" ? 'Generate' : 'Generate Creative'}
            </Button>
          </div>
        </div>
      </div>

      {/* Alert Dialog */}
      <AlertDialog open={alertDialog.isOpen} onOpenChange={closeAlertDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {alertDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={closeAlertDialog}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                alertDialog.onConfirm();
                closeAlertDialog();
              }}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <TemplateModal open={openTemplateModal} setOpen={setOpenTemplateModal} selectedImages={selectedImages} />
    </>
  );
}

