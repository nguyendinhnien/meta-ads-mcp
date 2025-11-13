"use client";
import { useEffect, useState, Suspense, useRef, useCallback } from "react";
import { Stage, Layer, Image as KonvaImage, Transformer, Rect } from 'react-konva';
import useImage from 'use-image';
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

// Types for our components
interface UploadedElement {
  id: string;
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
  selected: boolean;
  base64?: string; // Optional base64 representation for saving
}

export interface GalleryImage {
  id: string;
  url: string;
  file_path_full?: string;
  thumb_path_full?: string;
  name?: string;
  selected?: boolean;
  isLoading?: boolean;
}

// Options interface for canvas configuration
interface CanvasOptions {
  referenceExtractCanvasLayout: boolean;
}

// Canvas save/load data types
interface CanvasSaveData {
  canvasImages: CanvasImage[];
  galleryImages: GalleryImage[];
  instructionPrompt: string;
  userTextInput: string;
  selectedTags: string[];
  aspectRatios: string[];
  options: CanvasOptions;
  typeStyles: 'random' | 'combo';
  version: string;
  savedAt: string;
}

// Development helper to provide CORS information
const getCORSHelperMessage = () => {
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocalhost) {
    return `
💡 CORS Tips for localhost development:
• External images are loaded with crossOrigin="anonymous" for canvas compatibility
• If images fail to load, check browser console for CORS errors
• Some image sources may not allow cross-origin requests
• Use CORS-enabled image URLs (like picsum.photos) for testing
• Dropped files from Finder always work (converted to blob URLs)
    `.trim();
  }
  return '';
};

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

// Custom hook to load images with CORS support for localhost development
const useImageWithCORS = (url: string) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  useEffect(() => {
    if (!url) {
      setImage(null);
      setStatus('failed');
      return;
    }

    setStatus('loading');
    const img = new Image();

    // Set crossOrigin for external URLs to support CORS
    if (!url.startsWith('blob:') && !url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      setImage(img);
      setStatus('loaded');
    };

    img.onerror = (error) => {
      console.warn(`Failed to load image: ${url}`, error);
      // Provide helpful error context for localhost development
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.log('💡 CORS Tip: If this is an external image, it may not support cross-origin requests. Try using a CORS-enabled image service like picsum.photos');
      }
      setImage(null);
      setStatus('failed');
    };

    img.src = url;

    return () => {
      // Cleanup
      img.onload = null;
      img.onerror = null;
    };
  }, [url]);

  return [image, status] as const;
};

// Konva Image Component
const KonvaImageComponent = ({ image, onSelect, onChange, onDelete, showConfirmDialog }: {
  image: CanvasImage;
  onSelect: (id: string) => void;
  onChange: (id: string, attrs: Partial<CanvasImage>) => void;
  onDelete: (id: string) => void;
  showConfirmDialog: (title: string, description: string, onConfirm: () => void) => void;
}) => {
  const [img, imageStatus] = useImageWithCORS(image.url);
  const imgRef = useRef<any>(null);
  const trRef = useRef<any>(null);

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

  const handleDoubleClick = () => {
    showConfirmDialog(
      'Delete Image',
      'Are you sure you want to delete this image? This action cannot be undone.',
      () => onDelete(image.id)
    );
  };

  return (
    <>
      {img && imageStatus === 'loaded' && (
        <KonvaImage
          ref={imgRef}
          image={img}
          x={image.x}
          y={image.y}
          width={image.width}
          height={image.height}
          draggable
          onClick={() => onSelect(image.id)}
          onTap={() => onSelect(image.id)}
          onDragEnd={handleDragEnd}
          onTransformEnd={handleTransformEnd}
          onDblClick={handleDoubleClick}
          onDblTap={handleDoubleClick}
        />
      )}
      {imageStatus === 'loading' && (
        <Rect
          x={image.x}
          y={image.y}
          width={image.width}
          height={image.height}
          fill="lightgray"
          opacity={0.5}
          stroke="darkgray"
          strokeWidth={2}
          onClick={() => onSelect(image.id)}
          onTap={() => onSelect(image.id)}
        />
      )}
      {imageStatus === 'failed' && (
        <Rect
          x={image.x}
          y={image.y}
          width={image.width}
          height={image.height}
          fill="red"
          opacity={0.3}
          stroke="red"
          strokeWidth={2}
          onClick={() => onSelect(image.id)}
          onTap={() => onSelect(image.id)}
        />
      )}
      {image.selected && img && imageStatus === 'loaded' && (
        <Transformer
          ref={trRef}
          flipEnabled={false}
          boundBoxFunc={(oldBox, newBox) => {
            if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
              return oldBox;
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

  const { isLoading, doAIMachineGenerate } = useApiAI();

  // Canvas state
  const [canvasImages, setCanvasImages] = useState<CanvasImage[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [openTemplateModal, setOpenTemplateModal] = useState(false);
  const stageRef = useRef<any>(null);
  const blobUrlsRef = useRef<Map<string, number>>(new Map()); // Track blob URLs with reference count
  const savingRef = useRef<boolean>(false); // Track if save operation is in progress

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
  const [instructionPrompt, setInstructionPrompt] = useState<string>('');
  const [imageCount, setImageCount] = useState<number>(3);

  // Gallery state
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);

  // Float prompt state
  const [isFloatPromptVisible, setIsFloatPromptVisible] = useState(false);
  const [generatePrompt, setGeneratePrompt] = useState<string>('');
  const [typeStyles, setTypeStyles] = useState<'random' | 'combo'>('random');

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
  const [options, setOptions] = useState<CanvasOptions>({
    referenceExtractCanvasLayout: false
  });

  // Helper function to update options
  const updateOptions = useCallback(<K extends keyof CanvasOptions>(
    key: K,
    value: CanvasOptions[K]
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
    setInstructionPrompt(prev => {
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
  }, [canvasImages, galleryImages, instructionPrompt, userTextInput, selectedTags, options, typeStyles]);

  const { keys, setKeys } = useKeys();
  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (inited) return;
    setInited(true);

    // Development logging for CORS setup
    const corsMessage = getCORSHelperMessage();
    if (corsMessage) {
      console.log(corsMessage);
    }
  }, [inited]);

  // Initialize and manage Fancybox
  useEffect(() => {
    if (!inited) return;

    // Destroy any existing Fancybox instance
    Fancybox.destroy();

    // Only bind Fancybox if not in selection mode and gallery has images
    if (!isSelectionMode && galleryImages.length > 0) {
      console.log('🎯 Binding Fancybox for gallery with', galleryImages.length, 'images');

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
      console.log('⏸️ Skipping Fancybox binding - isSelectionMode:', isSelectionMode, 'galleryImages.length:', galleryImages.length);
    }
  }, [galleryImages, isSelectionMode, inited]);  // Cleanup object URLs on unmount only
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

  const handleCanvasImageDelete = (id: string) => {
    // Clean up object URL if it's a blob URL
    const imageToDelete = canvasImages.find(img => img.id === id);
    if (imageToDelete) {
      removeBlobUrlRef(imageToDelete.url);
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
          }, 'image/jpeg', 0.9);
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

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    // Handle files dropped from Finder/Explorer
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      Array.from(files).forEach(async (file, index) => {
        try {
          // Check if the file is an image
          if (!file.type.startsWith('image/')) {
            toast.error(`${file.name} is not a valid image file`);
            return;
          }

          // Check file size (optional - limit to 10MB for original file)
          const maxSize = 10 * 1024 * 1024; // 10MB
          if (file.size > maxSize) {
            toast.error(`${file.name} is too large. Please use files under 10MB.`);
            return;
          }

          // Show processing toast
          toast.info(`Processing ${file.name}...`, { duration: 2000 });

          // Resize image to JPG format with max 1024x1024 dimensions
          const resizedImageUrl = await resizeImageToJPG(file);

          // Validate the created blob URL
          if (!resizedImageUrl || !resizedImageUrl.startsWith('blob:')) {
            toast.error(`Failed to process ${file.name}`);
            return;
          }

          // Track the blob URL for cleanup
          addBlobUrlRef(resizedImageUrl);

          const newImage: CanvasImage = {
            id: `canvas-${Date.now()}-${index}`,
            url: resizedImageUrl,
            x: Math.random() * 200 + (index * 20), // Offset multiple files
            y: Math.random() * 200 + (index * 20),
            width: 150,
            height: 150,
            selected: false
          };

          setCanvasImages(prev => [...prev, newImage]);
          // toast.success(`${file.name} processed and added to canvas (JPG, max 1024x1024)`);

          // Debug info
          console.log(`Processed image: ${file.name}, Original: ${file.type}, Size: ${file.size} bytes, Resized URL: ${resizedImageUrl}`);
        } catch (error) {
          console.error(`Error processing ${file.name}:`, error);
          toast.error(`Failed to process ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      });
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
      setGalleryImages(prev => prev.map(img => ({ ...img, selected: false })));
    }
  };

  // Gallery handlers
  const handleGalleryImageSelect = (id: string, isSelectionMode: boolean) => {
    if (!isSelectionMode) {
      // Fancybox will handle image preview automatically via data-fancybox attribute
      return;
    }

    // Selection logic when in selection mode
    setGalleryImages(prev =>
      prev.map(img =>
        img.id === id ? { ...img, selected: !img.selected } : img
      )
    );
  }; const handleGalleryImageDragStart = (e: React.DragEvent, imageUrl: string) => {
    e.dataTransfer.setData('text/plain', imageUrl);
  };

  const handleClearSelection = () => {
    setGalleryImages(prev =>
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
        setGalleryImages(prev => prev.filter(img => !img.selected));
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
  const selectedImages = galleryImages.filter(img => img.selected);

  // Instruction handlers
  const handleSaveInstruction = () => {
    toast.success('Instruction saved successfully!');
    console.log('Saved instruction:', instructionPrompt);
  };

  // Generate handlers
  const handleGenerate = async () => {
    try {
      // Convert canvas images to include base64 data
      const canvasImagesWithBase64 = await Promise.all(
        canvasImages.map(async (img) => {
          try {
            const base64 = await imageUrlToBase64(img.url);
            return {
              ...img,
              base64: base64
            };
          } catch (error) {
            console.warn(`Failed to convert image ${img.id} to base64:`, error);
            return {
              ...img,
              base64: null
            };
          }
        })
      );



      let instructionPromptWithOptions = instructionPrompt.trim();


      if (options.referenceExtractCanvasLayout) {
        // instructionPromptWithOptions += '. Phân tích bố cục các hình đính kèm, tạo hình mới có các thành phần và style tương tự';
      }

      console.log('Generate with prompt:', generatePrompt);
      console.log('User text input:', userTextInput);
      console.log('Selected images:', selectedImages);
      console.log('Canvas images:', canvasImagesWithBase64);
      console.log('Instruction:', instructionPromptWithOptions);

      // toast.success('Generation started!');

      const images = canvasImagesWithBase64.length > 0
        ? canvasImagesWithBase64.map(img => img.base64).filter((base64): base64 is string => base64 !== null)
        : [];

      const chartRandom = Math.random();

      // Remove all images have isLoading = true before adding new placeholders
      setGalleryImages((prev) => prev.filter(item => !item.isLoading));

      for (let i = 0; i < imageCount; i++) {
        const placeholderId = `${chartRandom}_${i}`;
        const placeholderFile = {
          id: placeholderId,
          url: '',
          isLoading: true,
        };
        setGalleryImages((prev) => {
          // Remove any existing item with the same id before adding
          const filtered = prev.filter(item => item.id !== placeholderId);
          return [placeholderFile, ...filtered];
        });
      }

      // Create array of promises for parallel API calls
      // Initialize shared state for random tag selection to prevent duplicates
      const usedTags = new Set<string>();
      const availableTagsForRandom = [...selectedTags];

      const generatePromises = Array.from({ length: imageCount }, () => {
        let instructionPromptWithStyle = instructionPromptWithOptions;
        if (selectedTags.length > 0) {
          let tagsString = '';
          if (typeStyles === 'random') {
            // Random: pick one random tag and track used tags to avoid duplicates
            let attempts = 0;
            do {
              const randomIndex = Math.floor(Math.random() * availableTagsForRandom.length);
              tagsString = availableTagsForRandom[randomIndex];
              attempts++;
              // Break if we've tried all available tags or found an unused one
            } while (usedTags.has(tagsString) && attempts < selectedTags.length && usedTags.size < selectedTags.length);

            usedTags.add(tagsString);
          } else if (typeStyles === 'combo') {
            // Combo: use all selected tags
            tagsString = selectedTags.join(', ');
          }
          instructionPromptWithStyle += '. With style: ' + tagsString;
        }
        return doAIMachineGenerate({
          workspaceCode,
          adAccountId,
          images,
          instruction: instructionPromptWithStyle,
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
            setGalleryImages((prev) => prev.filter(item => item.id !== `${chartRandom}_${batchIndex}`));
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
            setGalleryImages((prev) => {
              // Replace the loading placeholder with actual generated files
              return prev.map(item => {
                const matchingFile = generatedFiles.find((file: any) => file.id === item.id);
                return matchingFile || item;
              });
            });
          } else {
            // Remove loading placeholder if no files were generated
            setGalleryImages((prev) => prev.filter(item => item.id !== `${chartRandom}_${batchIndex}`));
          }

        } catch (error) {
          console.error(`Error processing generation batch ${batchIndex + 1}:`, error);
          // Remove the loading placeholder for failed request
          setGalleryImages((prev) => prev.filter(item => item.id !== `${chartRandom}_${batchIndex}`));
        }
      });


      // setIsFloatPromptVisible(false);
      // setGeneratePrompt('');
    } catch (error) {
      console.error('Error processing canvas images:', error);
      toast.error('Failed to process canvas images');
    }
  };

  // Save/Load handlers
  const handleSaveCanvas = useCallback(async () => {
    if (isSaving || savingRef.current) return; // Prevent multiple saves at once

    try {
      setIsSaving(true);
      savingRef.current = true;
      toast.info('Converting images to base64...', { duration: 2000 });

      // Convert all images to base64
      const canvasImagesWithBase64 = await Promise.all(
        canvasImages.map(async (img, index) => {
          try {
            console.log(`Processing image ${index + 1}: URL=${img.url.substring(0, 50)}... Type=${img.url.startsWith('blob:') ? 'blob' : 'external'}`);

            // For blob URLs, validate they're still accessible first
            if (img.url.startsWith('blob:')) {
              const isValid = await validateBlobUrl(img.url);
              if (!isValid) {
                console.error(`Blob URL ${img.url} is no longer valid`);
                toast.error(`Image ${index + 1} is no longer accessible - blob URL was revoked`);
                return null;
              }
              console.log(`Blob URL ${img.url} is valid`);
            }

            toast.info(`Processing image ${index + 1} of ${canvasImages.length}...`, { duration: 1000 });

            const base64 = await imageUrlToBase64(img.url);
            console.log(`Successfully converted image ${index + 1} to base64 (${base64.substring(0, 50)}...)`);

            return {
              ...img,
              selected: false, // Don't save selection state
              base64: base64,
              // Only clear blob URLs if we successfully got base64, otherwise keep original
              url: img.url.startsWith('blob:') ? '' : img.url
            };
          } catch (error) {
            console.error(`Failed to convert image ${img.id} to base64:`, error);
            console.log(`Image details: URL=${img.url}, starts with blob=${img.url.startsWith('blob:')}`);

            // If conversion failed and it's a blob URL, we have a problem
            if (img.url.startsWith('blob:')) {
              const errorMessage = error instanceof Error ? error.message : 'image may be corrupted';
              toast.error(`Failed to save image ${index + 1} - ${errorMessage}`);
              // Return null to filter out later
              return null;
            }
            // Fallback to original image without base64 for external URLs
            return {
              ...img,
              selected: false,
              url: img.url
            };
          }
        })
      );      // Filter out failed conversions
      const validImages = canvasImagesWithBase64.filter(img => img !== null) as CanvasImage[];

      if (validImages.length < canvasImages.length) {
        const failedCount = canvasImages.length - validImages.length;
        toast.warning(`${failedCount} image(s) could not be saved due to conversion errors. Check console for details.`);
      }

      /* if (validImages.length === 0) {
        toast.error('No images could be saved. Please try again or check if images are corrupted.');
        return;
      } */

      toast.info('Generating save file...', { duration: 1000 });

      const saveData: CanvasSaveData = {
        canvasImages: validImages ?? [],
        galleryImages,
        instructionPrompt,
        userTextInput,
        selectedTags,
        aspectRatios,
        options,
        typeStyles,
        version: '1.0',
        savedAt: new Date().toISOString()
      };

      const dataStr = JSON.stringify(saveData, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `canvas-project-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setHasUnsavedChanges(false);
      setLastSaveTime(new Date());
      localStorage.removeItem('canvas-autosave'); // Clear auto-save when manually saved
      toast.success('Canvas project saved with embedded images!');
    } catch (error) {
      console.error('Error saving canvas:', error);
      toast.error('Failed to save canvas project');
    } finally {
      setIsSaving(false);
      savingRef.current = false;
    }
  }, [canvasImages, instructionPrompt, userTextInput, options, galleryImages, selectedTags, isSaving]);

  const handleLoadCanvas = useCallback(() => {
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
          const saveData: CanvasSaveData = JSON.parse(content);

          // Validate the loaded data
          if (!saveData.canvasImages || !Array.isArray(saveData.canvasImages)) {
            throw new Error('Invalid save file format');
          }

          // Process gallery images if they exist
          const loadedGalleryImages = saveData.galleryImages || [];

          // Wait for any ongoing save operations to complete before cleanup
          await waitForSaveCompletion();

          // Clean up existing blob URLs safely
          canvasImages.forEach(img => {
            removeBlobUrlRef(img.url);
          });

          // Process loaded images - use base64 if available, otherwise fallback to URL
          const processedImages = saveData.canvasImages
            .map(img => {
              // Check if we have valid image data
              const hasValidBase64 = img.base64 && img.base64.startsWith('data:image/');
              const hasValidUrl = img.url && img.url.length > 0;

              if (!hasValidBase64 && !hasValidUrl) {
                console.warn(`Skipping image ${img.id} - no valid image data`);
                return null;
              }

              return {
                ...img,
                url: img.base64 || img.url, // Prefer base64, fallback to original URL
                selected: false // Reset selection state
              };
            })
            .filter(img => img !== null) as CanvasImage[];

          if (processedImages.length < saveData.canvasImages.length) {
            toast.warning(`${saveData.canvasImages.length - processedImages.length} images could not be loaded (missing image data)`);
          }

          // Load the canvas state
          setCanvasImages(processedImages);
          setGalleryImages(loadedGalleryImages);
          setInstructionPrompt(saveData.instructionPrompt || '');
          setUserTextInput(saveData.userTextInput || '');
          setSelectedTags(saveData.selectedTags || []);
          setAspectRatios(saveData.aspectRatios || ['1:1']);
          setOptions(saveData.options || { referenceExtractCanvasLayout: false });
          setTypeStyles(saveData.typeStyles || 'random'); // Load typeStyles with default fallback
          setSelectedImageId(null);
          setHasUnsavedChanges(false);
          setLastSaveTime(new Date(saveData.savedAt));
          localStorage.removeItem('canvas-autosave'); // Clear auto-save when loading

          const hasBase64Images = saveData.canvasImages.some(img => img.base64);
          const message = hasBase64Images
            ? `Canvas project loaded with embedded images! (Saved: ${new Date(saveData.savedAt).toLocaleDateString()})`
            : `Canvas project loaded successfully! (Saved: ${new Date(saveData.savedAt).toLocaleDateString()})`;

          toast.success(message);
        } catch (error) {
          console.error('Error loading canvas:', error);
          toast.error('Failed to load canvas project. Please check the file format.');
        }
      };

      reader.readAsText(file);
    };

    input.click();
  }, [canvasImages]);

  const handleClearCanvas = useCallback(() => {
    if (canvasImages.length === 0 && galleryImages.length === 0 && !instructionPrompt && !userTextInput) {
      toast.info('Canvas is already empty');
      return;
    }

    showConfirmDialog(
      'Clear Canvas & Prompts',
      'Are you sure you want to clear the canvas and the prompts? This action cannot be undone.',
      () => {
        // Clean up blob URLs safely
        canvasImages.forEach(img => {
          removeBlobUrlRef(img.url);
        });

        setCanvasImages([]);
        // setGalleryImages([]);
        setInstructionPrompt('');
        setUserTextInput('');
        setOptions({ referenceExtractCanvasLayout: false });
        setSelectedImageId(null);
        toast.success('Canvas and prompts cleared successfully!');
      }
    );
  }, [canvasImages, galleryImages, instructionPrompt, userTextInput, showConfirmDialog]);



  const handleSelectionMode = (enable: boolean) => {
    setGalleryImages(prev =>
      prev.map(img => ({ ...img, selected: false }))
    );
    setIsSelectionMode(enable);
  }

  const handleExportCanvas = useCallback(() => {
    if (!stageRef.current) {
      toast.error('Canvas not ready for export');
      return;
    }

    if (canvasImages.length === 0) {
      toast.error('Canvas is empty. Add some images first.');
      return;
    }

    try {
      const uri = stageRef.current.toDataURL({
        mimeType: 'image/png',
        quality: 1,
        pixelRatio: 2, // Higher quality export
      });

      const link = document.createElement('a');
      link.href = uri;
      link.download = `canvas-export-${new Date().toISOString().split('T')[0]}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success('Canvas exported successfully!');
    } catch (error) {
      console.error('Error exporting canvas:', error);
      toast.error('Failed to export canvas');
    }
  }, [canvasImages]);

  // Keyboard shortcuts for save/load
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Cmd/Ctrl + S (Save)
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSaveCanvas();
      }
      // Check for Cmd/Ctrl + O (Open/Load)
      if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        handleLoadCanvas();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSaveCanvas, handleLoadCanvas]);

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
        const canvasImagesForAutoSave = await Promise.all(
          canvasImages.map(async (img) => {
            const imageToSave = { ...img, selected: false };

            // Only convert blob URLs to base64 for auto-save
            if (img.url.startsWith('blob:')) {
              try {
                const base64 = await imageUrlToBase64(img.url);
                imageToSave.base64 = base64;
                imageToSave.url = ''; // Clear blob URL
              } catch (error) {
                console.warn(`Auto-save: Failed to convert blob image ${img.id} to base64:`, error);
              }
            }

            return imageToSave;
          })
        );

        const autoSaveData: CanvasSaveData = {
          canvasImages: canvasImagesForAutoSave,
          galleryImages,
          instructionPrompt,
          userTextInput,
          selectedTags,
          aspectRatios,
          options,
          typeStyles,
          version: '1.0',
          savedAt: new Date().toISOString()
        };

        localStorage.setItem('canvas-autosave', JSON.stringify(autoSaveData));
        setLastAutoSave(new Date());
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, 30000); // Auto-save every 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [hasUnsavedChanges, canvasImages, galleryImages, instructionPrompt, userTextInput, selectedTags, options, typeStyles]);


  // Load auto-save on component mount
  useEffect(() => {
    if (inited) return;

    try {
      const autoSaveData = localStorage.getItem('canvas-autosave');
      if (autoSaveData) {
        const saveData: CanvasSaveData = JSON.parse(autoSaveData);
        const autoSaveDate = new Date(saveData.savedAt);

        // Only load auto-save if it's less than 24 hours old
        const hoursDiff = (new Date().getTime() - autoSaveDate.getTime()) / (1000 * 60 * 60);
        if (hoursDiff < 24 && (saveData.canvasImages?.length > 0 || saveData.galleryImages?.length > 0 || saveData.instructionPrompt || saveData.userTextInput)) {
          // window.confirm(`Found auto-saved work from ${autoSaveDate.toLocaleString()}. Would you like to restore it?`)
          if (1 == 1) {
            // Process auto-saved images - use base64 if available, otherwise fallback to URL
            const processedAutoSaveImages = saveData.canvasImages.map(img => ({
              ...img,
              url: img.base64 || img.url, // Prefer base64, fallback to original URL
              selected: false // Reset selection state
            }));

            // Load gallery images from auto-save
            const autoSaveGalleryImages = saveData.galleryImages || [];

            setCanvasImages(processedAutoSaveImages);
            setGalleryImages(autoSaveGalleryImages);
            setInstructionPrompt(saveData.instructionPrompt || '');
            setUserTextInput(saveData.userTextInput || '');
            setSelectedTags(saveData.selectedTags || []);
            setAspectRatios(saveData.aspectRatios || ['1:1']);
            setOptions(saveData.options || { referenceExtractCanvasLayout: false });
            setTypeStyles(saveData.typeStyles || 'random'); // Load typeStyles with default fallback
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

  return (
    <>
      <div className="flex flex-col h-full">
        <Header />

        {/* Main 3-column layout */}
        <div className="flex-1 grid grid-cols-5 gap-4 p-4 min-h-0">
          {/* First Column - Canvas */}
          <div className="border rounded-lg bg-white dark:bg-white/10 shadow-sm col-span-2">
            <div className="p-4 border-b">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                <h3 className="font-semibold">Canvas Editor</h3>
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
                {lastAutoSave && hasUnsavedChanges && (
                  <Badge variant="outline" className="text-xs">
                    Auto-saved {lastAutoSave.toLocaleTimeString()}
                  </Badge>
                )}
                <Badge variant="secondary" className="ml-auto">
                  {canvasImages.length} images
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Drag images from gallery or drop files from Finder
              </p>
              {/* <p className="text-xs text-muted-foreground mt-1">
                    Your work is auto-saved every 30 seconds • Use Cmd/Ctrl+S to save manually
                  </p> */}
              {/* <p className="text-xs text-muted-foreground">
                    Images are embedded as base64 for complete portability
                  </p> */}
              {/* {(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (
                    <p className="text-xs text-orange-600 mt-1">
                      🔧 localhost: External images load with CORS enabled for canvas compatibility
                    </p>
                  )} */}

              {/* Save/Load Controls */}
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveCanvas}
                  className="flex-1"
                  title="Save Project (Cmd/Ctrl + S)"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2Icon className="w-3 h-3 mr-1 animate-spin" />
                  ) : (
                    <SaveIcon className="w-3 h-3 mr-1" />
                  )}
                  {isSaving ? 'Saving...' : 'Save'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLoadCanvas}
                  className="flex-1"
                  title="Load Project (Cmd/Ctrl + O)"
                >
                  <UploadIcon className="w-3 h-3 mr-1" />
                  Load
                </Button>
                {/* <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCanvas}
                  className="flex-1"
                  title="Export Canvas as PNG"
                  disabled={canvasImages.length === 0}
                >
                  <DownloadIcon className="w-3 h-3 mr-1" />
                  Export
                </Button> */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearCanvas}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-primary"
                  title="Clear Canvas"
                >
                  <Trash2Icon className="w-3 h-3 mr-1" />
                  Clear
                </Button>
              </div>
            </div>

            <div className="p-4 flex flex-col gap-4 items-center overflow-auto">
              <div
                className={cn(
                  "h-[300px] w-[500px] border-2 border-dashed rounded-lg relative transition-all duration-200",
                  isDragOver
                    ? "border-blue-500 dark:border-blue-500/10 bg-blue-50 dark:bg-white/10"
                    : "border-gray-300 dark:border-gray-300/10 bg-gray-50 dark:bg-white/10"
                )}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
              >
                <Stage
                  ref={stageRef}
                  width={500}
                  height={300}
                  onClick={handleStageClick}
                  onTap={handleStageClick}
                >
                  <Layer>
                    {canvasImages.map((image) => (
                      <KonvaImageComponent
                        key={image.id}
                        image={image}
                        onSelect={handleCanvasImageSelect}
                        onChange={handleCanvasImageChange}
                        onDelete={handleCanvasImageDelete}
                        showConfirmDialog={showConfirmDialog}
                      />
                    ))}
                  </Layer>
                </Stage>

                {canvasImages.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      {isDragOver ? (
                        <p className="text-sm text-blue-600 font-medium">Drop files here to add them to canvas</p>
                      ) : (
                        <>
                          <p className="text-sm">Drag images from gallery</p>
                          <p className="text-xs text-gray-400 mt-1">or drop image files from Finder</p>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Second Column - Instructions */}
              <div className="w-full border rounded-lg bg-white dark:bg-white/10 shadow-sm mt-3">
                {/* <div className="p-4 border-b">
                      <div className="flex items-center gap-2">
                        <EditIcon className="w-4 h-4" />
                        <h3 className="font-semibold">Instruction Prompt of this project</h3>
                      </div>
                    </div> */}

                <div className="p-4 flex flex-col ">
                  <div className="flex-1 flex flex-col">
                    <div className="flex-1">
                      <small>Instruction Prompt of this project</small>

                      <Textarea
                        id="instruction-prompt"
                        value={instructionPrompt}
                        onChange={(e) => setInstructionPrompt(e.target.value)}
                        placeholder="Enter your detailed instructions here..."
                        className="h-[120px]"
                      />
                    </div>



                    {/* Tags Section */}
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <Tabs value={typeStyles} onValueChange={(value) => setTypeStyles(value as 'random' | 'combo')} className="shrink-0">
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="random">Random Styles</TabsTrigger>
                            <TabsTrigger value="combo">Combo Styles</TabsTrigger>
                          </TabsList>
                        </Tabs>
                        {/* Reference Extract Canvas Layout Option */}
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="reference-extract-canvas-layout"
                            checked={options.referenceExtractCanvasLayout}
                            onCheckedChange={(checked) => updateOptions('referenceExtractCanvasLayout', checked)}
                          />
                          <Label htmlFor="reference-extract-canvas-layout" className="text-sm font-medium">
                            Reference extract canvas
                          </Label>
                        </div>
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
            </div>

          </div>


          {/* Second Column - Gallery */}
          <div className="border rounded-lg col-span-3 bg-white dark:bg-white/10 shadow-sm flex flex-col items-between">
            <div className="p-4 border-b">
              <div className="flex items-center gap-2">
                <DatabaseIcon className="w-4 h-4" />
                <h3 className="font-semibold">Image Variations</h3>
                <div className="flex items-center gap-2 ml-auto">
                  {isSelectionMode && selectedImages.length > 0 && (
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
                  )}
                  {isSelectionMode && selectedImages.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeleteSelectedImages}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 dark:text-primary"
                      title={`Delete ${selectedImages.length} selected image${selectedImages.length > 1 ? 's' : ''}`}
                    >
                      <Trash2Icon className="w-3 h-3 mr-1" />
                      Delete ({selectedImages.length})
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
                    {isSelectionMode ? 'Selection Mode' : 'Preview Mode'}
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
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3 w-full">
                {galleryImages.map((image) => (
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
                          // draggable={false}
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
              </div>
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
              <Select value={imageCount.toString()} onValueChange={(value) => setImageCount(Number(value))}>
                <SelectTrigger className="w-[80px]" id="image-count">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isLoading || instructionPrompt.trim().length === 0}
            >
              {isLoading ? <Loader2Icon className="w-3 h-3 mr-2 animate-spin" /> : <SparklesIcon className="w-4 h-4 mr-2" />}
              Generate
            </Button>
          </div>
        </div>
      </div>

      {/* Floating Generate Prompt */}
      {isFloatPromptVisible && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SparklesIcon className="w-5 h-5" />
                AI Generation Prompt
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="generate-prompt">Generation Prompt</Label>
                <Textarea
                  id="generate-prompt"
                  value={generatePrompt}
                  onChange={(e) => setGeneratePrompt(e.target.value)}
                  placeholder="Describe what you want to generate..."
                  className="mt-2 min-h-[120px]"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsFloatPromptVisible(false);
                    setGeneratePrompt('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleGenerate}
                  disabled={!generatePrompt.trim()}
                  className="flex-1"
                >
                  <SparklesIcon className="w-4 h-4 mr-2" />
                  Generate
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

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

// Project save/load data types
interface ProjectSaveData {
  uploadedElements: UploadedElement[];
  galleryImages: GalleryImage[];
  instructionPrompt: string;
  userTextInput: string;
  selectedTags: string[];
  aspectRatios: string[];
  options: ProjectOptions;
  typeStyles: 'random' | 'combo';
  version: string;
  savedAt: string;
}
