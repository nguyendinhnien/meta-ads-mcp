"use client";
import { useEffect, useState, Suspense, useRef, useCallback, useMemo } from "react";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { PromptForm } from './prompt-form';
import { CreativeForm } from './creative-form';
import { BrainstormForm } from './brainstorm-form';
import { GenerateBar } from './generate-bar';
import { EyeIcon, PlusIcon, Loader2Icon, CheckCircle2Icon, DatabaseIcon, Trash2Icon, ImageIcon, SaveIcon, UploadIcon, SendIcon, FilePlus2Icon, CopyIcon, Maximize2Icon, DownloadIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { cn, generateBaseApiUrl, debounce } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import StrategyTree from './StrategyTree';
import BrainstormTree from './BrainstormTree';
import { UploadedElement, GalleryImage, ProjectOptions, CreativeNode, BrainstormNode, GameInfo, ProjectSaveData } from "./types";
import { PreviewModal } from "./preview-modal";
import { useApiSession } from "@/lib/hooks/use-api-session";
import { useApiUpload } from "@/lib/hooks/use-api-upload";
import { AssetBrowser } from "./../campaign-manage/asset-browser";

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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

import { useKeys } from "@/providers/keys-provider";
import { useApiAI } from "@/lib/hooks/use-api-ai";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { GameSelector } from "@/components/custom/game-selector";
import { AILoadingMessages } from "./ai-loading-messages";
import { AILoadingMessagesGenerate } from "./ai-loading-messages-gallery";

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
  const sessionCode = params.get("sessionCode") ?? "";

  const [openAssetBrowser, setOpenAssetBrowser] = useState(false);
  const [assetCodes, setAssetCodes] = useState([] as string[]);

  const { isLoadingBrainstorm, isLoadingIdeaTree, isLoadingGenerate, doAIMachineGenerate, doAIMachineGenerateIdeaTree, doAIMachineGenerateBrainstorm } = useApiAI();

  const { isLoading, isError, createSession, updateSession, deleteSessionGallery, viewSession, copySession } = useApiSession();
  const { isError: isErrorUpload, isLoading: isLoadingUpload, doUploadFile } = useApiUpload();

  // Upload state - Reference style images
  const [uploadedElements, setUploadedElements] = useState<UploadedElement[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoadingGenerateAll, setIsLoadingGenerateAll] = useState(false);

  // Upload state - Reference identity images
  const [uploadedIdentityElements, setUploadedIdentityElements] = useState<UploadedElement[]>([]);
  const [isDraggingIdentity, setIsDraggingIdentity] = useState(false);
  const [openPreviewModal, setOpenPreviewModal] = useState(false);
  const blobUrlsRef = useRef<Map<string, number>>(new Map()); // Track blob URLs with reference count
  const savingRef = useRef<boolean>(false); // Track if save operation is in progress
  const copyingRef = useRef<boolean>(false); // Track if copy operation is in progress

  // Creative
  // Lifted state to preserve inputs
  const [gameInfo, setGameInfo] = useState<GameInfo>({
    introduction: '',
    interest: '',
    location: '',
  });
  const [creativeTree, setCreativeTree] = useState<CreativeNode[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [creativeTrees, setCreativeTrees] = useState<CreativeNode[][]>([]);
  const [brainstorms, setBrainstorms] = useState<BrainstormNode[][]>([]);
  const [brainstorm, setBrainstorm] = useState<BrainstormNode[]>([]);

  // Refs to track latest creative tree state for async operations
  // const creativeTreeRef = useRef<CreativeNode[]>([]);
  // const creativeTreesRef = useRef<CreativeNode[][]>([]);

  // Keep refs in sync with state
  /* useEffect(() => {
    creativeTreeRef.current = creativeTree;
  }, [creativeTree]); */

  /* useEffect(() => {
    creativeTreesRef.current = creativeTrees;
  }, [creativeTrees]); */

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
  const [creatorMode, setCreatorMode] = useState<string>('prompt');
  const [imageCount, setImageCount] = useState<number>(4);

  // Gallery state - Prompt mode
  const [promptGallery, setPromptGallery] = useState<GalleryImage[]>([]);
  const promptGalleryRef = useRef<GalleryImage[]>([]);
  // Gallery state - Creative mode
  const [creativeGallery, setCreativeGallery] = useState<GalleryImage[]>([]);

  // const [typeStyles, setTypeStyles] = useState<'random' | 'combo'>('combo');
  const typeStyles = 'combo';

  // console.log(promptGallery);

  // User text input state
  const [sessionTitle, setSessionTitle] = useState<string>('');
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
  const [isCopying, setIsCopying] = useState(false);

  // Tag-related state
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [availableTags] = useState<string[]>([
    "photography",
    "photorealistic",
    "cartoon",
    "abstract",
    // "minimalist",
    "vintage",
    "modern",
    // "colorful",
    // "bright",
    "casual",
    // "artistic",
    // "commercial",
    // "editorial",
    // "portrait",
    // "landscape",
    // "macro",
    // "wide-angle",
    // "close-up",
    // "high-contrast",
    // "soft-lighting",
    // "natural",
    // "studio",
    // "outdoor",
    // "indoor",
    // "vibrant gradient",
    "isometric",
    // "flat design",
    "neon glow",
    // "watercolor",
    // "retro vintage",
    "cyberpunk",
    // "collage mixed media",
    // "line art illustration",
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

  // Sync state with URL on external changes
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  // Track changes for unsaved work indicator
  /* useEffect(() => {
    setHasUnsavedChanges(true);
  }, [uploadedElements, promptGallery, promptInstruction, creatorMode, gameInfo, sessionTitle, userTextInput, selectedTags, options, typeStyles]); */



  const { keys, setKeys } = useKeys();
  const userInfo = keys.userInfo;
  const games = keys.games;
  const workspace = keys.workspace;
  const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];

  const gameId = "";

  const filteredGames = useMemo(() => {
    if (
      Array.isArray(games) &&
      Array.isArray(workspace?.manageGames) &&
      Array.isArray(userManageGames)
    ) {
      return games.filter(
        (game: any) =>
          workspace.manageGames.includes(game.appNameID) &&
          userManageGames.includes(game.appNameID)
      );
    }
    return [];
  }, [games, workspace?.manageGames, userManageGames]);

  const handleChangeGame = (gameId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("gameId", gameId);
    window.history.pushState({}, "", url.toString());
  };

  useEffect(() => {
    if (!sessionCode) return;

    const fetchList = async () => {
      const responseData = await viewSession({
        sessionCode
      });
      if (!responseData.session) return;

      const session = responseData.session;

      // console.log('Loaded session data:', session);

      setUploadedElements(session.refImages || []);
      setUploadedIdentityElements(session.refIdentityImages || []);
      setPromptInstruction(session.promptInstruction);
      setCreatorMode(session.sessionMode);
      setGameInfo({
        introduction: session.creativeIntroduction,
        interest: session.creativeInterest,
        location: session.creativeLocation,
      });
      setSessionTitle(session.sessionTitle);
      setUserTextInput(session.latestTaskPrompt);
      setSelectedTags(session.promptTags);
      // setAspectRatios(saveData.aspectRatios || ['1:1']);
      setOptions(session.options);

      setCreativeTrees(session.creativeTrees || []);
      if (session.creativeTrees && session.creativeTrees.length > 0) {
        setCreativeTree(session.creativeTrees[0] || [])
      }
      setBrainstorms(session.brainstorms || []);
      if (session.brainstorms && session.brainstorms.length > 0) {
        setBrainstorm(session.brainstorms[0] || [])
      }
      setPromptGallery(session.promptGallery);

      setHasUnsavedChanges(false);

      // toast.success('Project loaded successfully!');
    };
    fetchList();

  }, [sessionCode]);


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
    if (!isSelectionMode && (promptGallery.length > 0 || creativeTrees.length > 0)) {
      console.log('🎯 Binding Fancybox for gallery with', (promptGallery.length + creativeTrees.length), 'images');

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

        // console.log('✅ Fancybox binding completed');
      }, 100); // Small delay to ensure DOM is updated
    } else {
      console.log('⏸️ Skipping Fancybox binding - isSelectionMode:', isSelectionMode, 'length:', (promptGallery.length + creativeTrees.length));
    }
  }, [creativeTrees, promptGallery, isSelectionMode, inited]);  // Cleanup object URLs on unmount only

  useEffect(() => {
    return () => {
      // Cleanup Fancybox
      // Fancybox.destroy();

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

  // Process identity files helper
  const processIdentityFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (uploadedIdentityElements.length + fileArray.length > 4) {
      toast.error('Maximum 4 identity images allowed');
      return;
    }

    // Generate unique IDs upfront before any async operations
    const batchTimestamp = Date.now();
    const filesWithIds = fileArray.map((file, index) => ({
      file,
      uniqueId: `identity-${batchTimestamp}-${index}-${Math.random().toString(36).substring(2, 9)}`,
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

        setUploadedIdentityElements(prev => [...prev, newElement]);

        const uploadedElementsWithBase64 = await convertBlobToBase64([newElement]);
        const base64Strings = uploadedElementsWithBase64.map(el => el ? el.base64 : null);

        // Upload API call
        const res = await doUploadFile({ files: base64Strings });
        if (res.result === "success") {
          if (res.files && res.files.length > 0) {
            const uploadedFile = res.files[0];

            setUploadedIdentityElements(prev => prev.map(el => {
              if (el.id === uniqueId) {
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
          setUploadedIdentityElements(prev => prev.filter(el => el.id !== uniqueId));
          removeBlobUrlRef(resizedImageUrl);
          toast.error(`Failed to upload ${file.name}`);
        }

      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        toast.error(`Failed to process ${file.name}`);
        // Clean up on error
        setUploadedIdentityElements(prev => prev.filter(el => el.id !== uniqueId));
      }
    }));
  }, [uploadedIdentityElements, resizeImageToJPG, addBlobUrlRef, removeBlobUrlRef, doUploadFile]);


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

  // Drag and drop handlers for identity images
  const handleDragOverIdentity = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingIdentity(true);
  }, []);

  const handleDragLeaveIdentity = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingIdentity(false);
  }, []);

  const handleDropIdentity = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingIdentity(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processIdentityFiles(files);
    }
  }, [processIdentityFiles]);


  // Save/Load handlers
  const handleSaveProject = async (galleryOverride?: GalleryImage[], creativeTreesOverride?: CreativeNode[][], brainstormOverride?: BrainstormNode[][]) => {
    if (isSaving || savingRef.current || isLoading || !sessionTitle) return false;

    // Use provided gallery or fall back to current state
    const galleryToSave = galleryOverride ?? promptGallery;
    // Use provided creativeTrees or fall back to ref (latest state) then current state
    const creativeTreesToSave = creativeTreesOverride ?? creativeTrees;
    const brainstormToSave = brainstormOverride ?? brainstorms;

    try {
      setIsSaving(true);
      savingRef.current = true;
      // toast.info('Converting images to base64...', { duration: 2000 });

      const uploadedElementsWithBase64 = await convertBlobToBase64(uploadedElements);
      const uploadedIdentityElementsWithBase64 = await convertBlobToBase64(uploadedIdentityElements);

      const validElements = uploadedElementsWithBase64.filter(el => el !== null) as UploadedElement[];
      const validIdentityElements = uploadedIdentityElementsWithBase64.filter(el => el !== null) as UploadedElement[];

      // Disable local save
      if (1 != 1) {
        const saveData: ProjectSaveData = {
          uploadedElements: validElements,
          uploadedIdentityElements: validIdentityElements,
          promptGallery: galleryToSave,
          promptInstruction,
          creatorMode,
          gameInfo,
          sessionTitle,
          userTextInput,
          selectedTags,
          aspectRatios,
          options,
          typeStyles,
          creativeTrees: creativeTreesToSave,
          brainstorms: brainstormToSave,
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
        // toast.success('Project saved locally!');
      }


      // Save to API
      const payload = {
        sessionCode,
        workspaceCode: workspaceCode,
        appId: 0, // TODO
        sessionTitle,
        sessionMode: creatorMode,
        creativeIntroduction: gameInfo.introduction,
        creativeInterest: gameInfo.interest,
        creativeLocation: gameInfo.location,
        promptInstruction,
        latestTaskPrompt: userTextInput,
        promptTags: selectedTags,
        refImages: validElements.filter(el => el.fileCode).map(el => el.fileCode),
        refIdentityImages: validIdentityElements.filter(el => el.fileCode).map(el => el.fileCode),
        promptGallery: galleryToSave,
        creativeTrees: creativeTreesToSave,
        brainstorms: brainstormToSave,
      };

      let response;
      // Update Session
      if (sessionCode) {
        response = await updateSession({
          ...payload,
        });
      } else {
        response = await createSession({
          ...payload,
        });

        // Update URL with sessionCode
        if (response.result === "success" && response.session) {
          const url = new URL(window.location.href);
          url.searchParams.set("sessionCode", response.session.sessionCode);
          window.history.replaceState({}, "", url);
          // Update params state to reflect new session code
          setParams(new URLSearchParams(url.searchParams));
        }
      }
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error(sessionCode ? "Failed to update session" : "Failed to create session");
        }
      } else {
        if (sessionCode) {
          // toast.success("Session updated successfully");
        } else {
          // toast.success("Session created successfully");
        }



      }

      setHasUnsavedChanges(false);

    } catch (error) {
      console.error('Error saving project:', error);
      toast.error('Failed to save project');
      return false;
    } finally {
      setIsSaving(false);
      savingRef.current = false;
    }
    return true;
  };

  // Upload handlers for style images
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await processFiles(files);
    }
    // Reset input
    e.target.value = '';
  }, [processFiles, handleSaveProject]);

  // Upload handlers for identity images
  const handleIdentityFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await processIdentityFiles(files);
    }

    // Reset input
    e.target.value = '';
  }, [processIdentityFiles, handleSaveProject]);

  const handleRemoveElement = (id: string) => {
    const element = uploadedElements.find(el => el.id === id);
    if (element) {
      removeBlobUrlRef(element.url);
    }
    setUploadedElements(prev => prev.filter(el => el.id !== id));
  };

  const handleRemoveIdentityElement = (id: string) => {
    const element = uploadedIdentityElements.find(el => el.id === id);
    if (element) {
      removeBlobUrlRef(element.url);
    }
    setUploadedIdentityElements(prev => prev.filter(el => el.id !== id));
  };

  const handleSelectionMode = (checked: boolean) => {
    setIsSelectionMode(checked);
    if (!checked) {
      clearAllSelections();
    }
  };

  const clearAllSelections = () => {
    // Clear selections when turning off selection mode
    setPromptGallery(prev => prev.map(img => ({ ...img, selected: false })));

    // Helper to clear selection on all nodes recursively
    const clearSelectionRecursive = (nodes: CreativeNode[]): CreativeNode[] => {
      return nodes.map(node => ({
        ...node,
        selected: false,
        children: node.children ? clearSelectionRecursive(node.children) : undefined
      }));
    };

    setCreativeTree(prev => clearSelectionRecursive(prev));
    // update the creativeTrees array as well
    setCreativeTrees(prevTrees =>
      prevTrees.map(tree => clearSelectionRecursive(tree))
    );
    setBrainstorm(prev => clearSelectionRecursive(prev));
    setBrainstorms(prevTrees =>
      prevTrees.map(tree => clearSelectionRecursive(tree))
    );

    setIsSelectionMode(false);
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
  };

  const handleGalleryImageDragStart = (e: React.DragEvent, imageUrl: string) => {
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
      async () => {
        // Remove selected images from gallery
        setPromptGallery(prev => prev.filter(img => !img.selected));


        // Delete images in promptGallery selected using Promise.all
        const deletePromises = promptGallery.filter(img => img.selected).map((img) => deleteSessionGallery({
          sessionCode: sessionCode,
          fileCode: img.fileCode
        }));
        const responses = await Promise.all(deletePromises);

        // Check if all deletions were successful
        const hasFailures = responses.some((response) => response.result !== "success");
        if (hasFailures) {
        } else {
          toast.success(`${selectedCount} image${selectedCount > 1 ? 's' : ''} deleted successfully`);
        }

      }
    );
  };

  // Get selected images
  const selectedImages = promptGallery.filter(img => img.selected);
  const selectedImagesGallery: GalleryImage[] = [...creativeTrees, ...brainstorms].flatMap(tree => {
    const findSelectedNodes = (nodes: CreativeNode[] | BrainstormNode[]): GalleryImage[] => {
      const selected: GalleryImage[] = [];
      nodes.forEach(node => {
        if (node.selected && node.generatedImage) {
          selected.push({
            id: node.id,
            url: node.generatedImage,
            filePathFull: node.generatedImageFull || node.generatedImage,
            fileCode: node.fileCode,
            name: node.title || 'Generated Image',
            selected: true,
            assetCode: node.assetCode,
          });
        }
        if (node.children) {
          selected.push(...findSelectedNodes(node.children));
        }
      });
      return selected;
    };
    return findSelectedNodes(tree);
  });

  const totalSelectedImages = selectedImages.length + selectedImagesGallery.length;
  const allSelectedImages = [...selectedImages, ...selectedImagesGallery];

  const handleTemplateSelectedImages = () => {

    // Remove assetCodes from URL
    /* const url = new URL(window.location.href);
    url.searchParams.delete("assetCodes");
    window.history.replaceState({}, "", url);
    setParams(new URLSearchParams(url.searchParams)); */
    setAssetCodes([]);

    if (totalSelectedImages === 0) {
      toast.error('No images selected');
      return;
    }
    setOpenPreviewModal(true);


  };


  // Generate handlers
  const handleGeneratePrompt = async () => {


    // validate
    if (sessionTitle.trim().length === 0) {
      toast.error('Please enter an title for the session');
      return;
    }
    if (promptInstruction.trim().length === 0) {
      toast.error('Please enter an instruction for generation');
      return;
    }
    const validProject = await handleSaveProject();
    if (!validProject) {
      toast.error('Save failed. Please fix errors before generating images.');
      return;
    }

    try {
      // Convert uploaded elements to include base64 data
      /* const uploadedElementsWithBase64 = await Promise.all(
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
      ); */

      const promptInstructionWithOptions = promptInstruction.trim();


      if (options.referenceExtractCanvasLayout) {
        // promptInstructionWithOptions += '. Phân tích bố cục các hình đính kèm, tạo hình mới có các thành phần và style tương tự';
      }

      /* console.log('User text input:', userTextInput);
      console.log('Selected images:', selectedImages);
      console.log('Uploaded elements:', uploadedElementsWithBase64);
      console.log('Instruction:', promptInstructionWithOptions); */

      // toast.success('Generation started!');

      /* const images = uploadedElementsWithBase64.length > 0
        ? uploadedElementsWithBase64.map(img => img.base64).filter((base64): base64 is string => base64 !== null)
        : []; */
      const images = uploadedElements.map(img => img.fileCode).filter((fileCode): fileCode is string => (fileCode !== undefined && fileCode !== ""));
      const imagesIdentity = uploadedIdentityElements.map(img => img.fileCode).filter((fileCode): fileCode is string => (fileCode !== undefined && fileCode !== ""));

      const chartRandom = Math.random();

      // Remove all images have isLoading = true before adding new placeholders
      // setPromptGallery((prev) => prev.filter(item => !item.isLoading));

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

      setIsLoadingGenerateAll(true);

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
            promptInstructionWithStyle += '. With style: ' + tagsString;
          }
        }
        return doAIMachineGenerate({
          action: 'generate',
          workspaceCode,
          adAccountId,
          images,
          imagesIdentity: imagesIdentity,
          instruction: promptInstructionWithStyle,
          customPrompt: userTextInput,
          options,
          ratio: aspectRatios[0] || '1:1',
        })
      });

      // Execute all API calls and collect results
      const results = await Promise.all(generatePromises.map(async (promise, batchIndex) => {
        try {
          const responseData = await promise;

          if (responseData?.error) {
            console.warn(`Generation batch ${batchIndex + 1} failed:`, responseData.error);
            return { batchIndex, success: false, files: [] };
          }

          const files = responseData?.files ?? [];
          const generatedFiles = files.map((f: any) => ({
            id: `${chartRandom}_${batchIndex}`,
            url: f.thumb_path_full,
            filePath: f.file_path,
            filePathFull: f.file_path_full,
            thumbPath: f.thumb_path,
            thumbPathFull: f.thumb_path_full,
            fileCode: f.file_code,
            selected: false
          }));

          return { batchIndex, success: true, files: generatedFiles };

        } catch (error) {
          console.error(`Error processing generation batch ${batchIndex + 1}:`, error);
          return { batchIndex, success: false, files: [] };
        }
      }));

      setIsLoadingGenerateAll(false);

      // Compute updated gallery with all results
      const computeUpdatedGallery = (prev: GalleryImage[]) => {
        let updated = [...prev];

        results.forEach(({ batchIndex, success, files }) => {
          const placeholderId = `${chartRandom}_${batchIndex}`;

          if (success && files.length > 0) {
            // Replace the loading placeholder with actual generated files
            updated = updated.map(item => {
              const matchingFile = files.find((file: any) => file.id === item.id);
              return matchingFile || item;
            });
          } else {
            // Remove loading placeholder for failed/empty requests
            updated = updated.filter(item => item.id !== placeholderId);
          }
        });

        return updated;
      };

      // Update gallery state and ref
      setPromptGallery((prev) => {
        const updated = computeUpdatedGallery(prev);
        // promptGalleryRef.current = updated;
        return updated;
      });

      // Auto-save after state update (use setTimeout to ensure state is flushed)
      /* setTimeout(() => {
        handleSaveProject(promptGallery, creativeTrees);
      }, 100); */
      // setIsFloatPromptVisible(false);
      // setGeneratePrompt('');
    } catch (error) {
      console.error('Error processing canvas images:', error);
      toast.error('Failed to process canvas images');
    }
  };

  useEffect(() => {
    if (!sessionCode) return;

    handleSaveProject(promptGallery, creativeTrees, brainstorms);
  }, [promptGallery, creativeTrees, brainstorms, uploadedElements, uploadedIdentityElements]);
  // Generate handlers
  const handleGenerateCreative = async () => {

    // validate
    if (gameInfo.introduction.trim().length === 0) {
      toast.error('Please enter an introduction for generation');
      return;
    }
    try {
      // Convert uploaded elements to include base64 data
      /* const uploadedElementsWithBase64 = await Promise.all(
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
        ? uploadedElementsWithBase64.map(img => img.base64).filter((base64): base64 is string => (base64 !== null && base64 !== ""))
        : []; */
      const images = uploadedElements.map(img => img.fileCode).filter((fileCode): fileCode is string => (fileCode !== undefined && fileCode !== ""));

      const creativeIntroductionWithOptions = gameInfo.introduction.trim();


      console.log('User text input:', userTextInput);
      console.log('Instruction:', creativeIntroductionWithOptions);


      // Remove all images have isLoading = true before adding new placeholders
      setPromptGallery((prev) => prev.filter(item => !item.isLoading));
      // setCreativeGallery((prev) => prev.filter(item => !item.isLoading));

      // Call API to create prompts based on creative inputs
      const responseData = await doAIMachineGenerateIdeaTree({
        workspaceCode,
        adAccountId,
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
  const handleGenerateBrainstorm = async () => {

    // validate
    if (gameInfo.introduction.trim().length === 0) {
      toast.error('Please enter an introduction for generation');
      return;
    }
    try {

      const images = uploadedElements.map(img => img.fileCode).filter((fileCode): fileCode is string => (fileCode !== undefined && fileCode !== ""));

      const creativeIntroductionWithOptions = gameInfo.introduction.trim();

      console.log('User text input:', userTextInput);
      console.log('Instruction:', creativeIntroductionWithOptions);

      // Remove all images have isLoading = true before adding new placeholders
      // setPromptGallery((prev) => prev.filter(item => !item.isLoading));
      // setCreativeGallery((prev) => prev.filter(item => !item.isLoading));

      // Call API to create prompts based on creative inputs
      const responseData = await doAIMachineGenerateBrainstorm({
        workspaceCode,
        adAccountId,
        treeDepth: 2,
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

      const tree = responseData.idea_tree as BrainstormNode[];

      const logRecursive = (nodes: BrainstormNode[]) => {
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

      setBrainstorm(initializedNodes);

      // 3. Add the new tree to creativeTrees array (as an array of trees)
      setBrainstorms(prev => [initializedNodes, ...prev]);

    } catch (error) {
      console.error('Error processing generate:', error);
      toast.error('Failed to process generate');
    }
  };

  // Queue Processor: Watch for changes in tree or processing state
  // STRICT SERIAL PROCESSING to avoid 429 Resource Exhausted
  useEffect(() => {
    const processQueue = async () => {
      console.log('🚦 Checking queue...', isProcessingQueue);
      if (isProcessingQueue) return;

      const tree = creatorMode === 'brainstorm' ? brainstorm : creativeTree;
      if (tree.length === 0) return;

      // Find 10 waiting node
      const batch = findWaitingNodes(tree, 10);
      if (batch.length === 0) return; // Nothing to do

      // Debug
      /* if (1 == 1) {
        console.log(`🚀 Processing batch of ${batch.length} nodes:`, batch.map(n => n.id));
        return;
      } */

      setIsProcessingQueue(true);

      // Convert uploaded elements to include base64 data (once for all nodes)
      /* const uploadedElementsWithBase64 = await Promise.all(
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
      ); */

      /* const imagesRef = uploadedElementsWithBase64.length > 0
        ? uploadedElementsWithBase64.map(img => img.base64).filter((base64): base64 is string => base64 !== null)
        : []; */
      const imagesRef = uploadedElements.map(img => img.fileCode).filter((fileCode): fileCode is string => (fileCode !== undefined && fileCode !== ""));
      const imagesIdentityRef = uploadedIdentityElements.map(img => img.fileCode).filter((fileCode): fileCode is string => (fileCode !== undefined && fileCode !== ""));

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
              imagesIdentity: imagesIdentityRef,
              instruction: node.visualPrompt,
            })

            // const imagesGenerated = images?.files?.map((f: any) => f.thumb_path_full) || [];
            const imageGenerated = images?.files?.map((f: any) => f.thumb_path_full)[0] || '';
            const generatedImageFull = images?.files?.map((f: any) => f.file_path_full)[0] || '';
            const fileCode = images?.files?.map((f: any) => f.file_code)[0] || '';

            if (isMountedRef.current) {
              updateNodeData(node.id, {
                generatedImage: imageGenerated,
                generatedImageFull: generatedImageFull,
                fileCode,
                status: 'success',
                selected: false,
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

      // Auto-save after state update (use setTimeout to ensure state is flushed)
      /* setTimeout(() => {
        handleSaveProject(promptGallery, creativeTrees);
      }, 100); */
    };

    processQueue();
    // We do NOT put a cleanup function that toggles isMounted here,
    // because we want the async closure to persist across re-renders if it's holding the queue lock.
  }, [creativeTree, brainstorm, promptGallery, isProcessingQueue, gameInfo]);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.type === 'number' || e.target.name === 'variationCount' || e.target.name === 'treeDepth'
      ? parseInt(e.target.value)
      : e.target.value;

    setGameInfo({ ...gameInfo, [e.target.name]: value });
    setHasUnsavedChanges(true);
  };

  // Helper to find waiting nodes (Up to limit)
  const findWaitingNodes = (nodes: CreativeNode[] | BrainstormNode[], limit: number): CreativeNode[] | BrainstormNode[] => {
    const found: CreativeNode[] | BrainstormNode[] = [];

    const traverse = (currentNodes: CreativeNode[] | BrainstormNode[]) => {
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
  const initializeTreeStatus = (nodes: CreativeNode[] | BrainstormNode[]): CreativeNode[] | BrainstormNode[] => {
    return nodes.map(node => {
      if (node.type === 'leaf') {
        return { ...node, status: 'waiting', retryCount: 0, selected: false };
      }
      if (node.children) {
        return { ...node, children: initializeTreeStatus(node.children) };
      }
      return node;
    });
  };
  const updateNodeStatus = (id: string, status: CreativeNode['status'] | BrainstormNode['status']) => {
    setCreativeTree(prev => updateTreeRecursive(prev, id, (n) => ({ ...n, status })));
    // update the creativeTrees array as well
    setCreativeTrees(prevTrees =>
      prevTrees.map(tree =>
        updateTreeRecursive(tree, id, (n) => ({ ...n, status }))
      )
    );

    setBrainstorm(prev => updateTreeRecursive(prev, id, (n) => ({ ...n, status })));
    // update the Brainstorms array as well
    setBrainstorms(prevTrees =>
      prevTrees.map(tree =>
        updateTreeRecursive(tree, id, (n) => ({ ...n, status }))
      )
    );
  };
  const updateNodeData = useCallback((id: string, data: Partial<CreativeNode> | Partial<BrainstormNode>) => {

    setCreativeTree(prev => updateTreeRecursive(prev, id, (n) => ({ ...n, ...data })));
    // update the creativeTrees array as well
    setCreativeTrees(prevTrees =>
      prevTrees.map(tree =>
        updateTreeRecursive(tree, id, (n) => ({ ...n, ...data }))
      )
    );

    setBrainstorm(prev => updateTreeRecursive(prev, id, (n) => ({ ...n, ...data })));
    // update the brainstorms array as well
    setBrainstorms(prevTrees =>
      prevTrees.map(tree =>
        updateTreeRecursive(tree, id, (n) => ({ ...n, ...data }))
      )
    );
  }, []);
  // Helper to update a node deep in the tree
  const updateTreeRecursive = (nodes: CreativeNode[] | BrainstormNode[], id: string, updater: (n: CreativeNode | BrainstormNode) => CreativeNode | BrainstormNode): CreativeNode[] | BrainstormNode[] => {
    return nodes.map(node => {
      //  && node.status !== 'success'
      if (node.id === id) {
        return updater(node);
      }
      if (node.children) {
        return { ...node, children: updateTreeRecursive(node.children, id, updater) };
      }
      return node;
    });
  };

  const handleSave = async () => {
    await handleSaveProject();
    toast.success('Session saved successfully');
  };
  const handleCopy = async () => {
    await handleCopyProject();
  };

  const handleCopyProject = async () => {

    if (isCopying || copyingRef.current) return;
    // Save first to ensure latest data
    try {
      setIsCopying(true);
      copyingRef.current = true;

      // Copy Session API call
      const response = await copySession({
        sessionCode,
      });

      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to copy session");
        }
      } else {
        toast.success("Session copied successfully");

        // Update URL with new sessionCode
        if (response.session) {
          const url = new URL(window.location.href);
          url.searchParams.set("sessionCode", response.session.sessionCode);
          window.history.replaceState({}, "", url);
          // Update params state to reflect new session code
          setParams(new URLSearchParams(url.searchParams));
          // reload page to load new session
          // window.location.reload();
        }
      }
    } catch (error) {
      console.error('Error copying project:', error);
      toast.error('Failed to copy project');
    } finally {
      setIsCopying(false);
      copyingRef.current = false;
    }
  }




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
          uploadedIdentityElements.forEach(el => {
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

          const processedIdentityElements = (saveData.uploadedIdentityElements || [])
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
          setUploadedIdentityElements(processedIdentityElements);
          setPromptGallery(saveData.promptGallery || (saveData as any).galleryImages || []);
          setPromptInstruction(saveData.promptInstruction || (saveData as any).instructionPrompt || '');
          setCreatorMode(saveData.creatorMode || 'prompt');
          setGameInfo(saveData.gameInfo || {
            introduction: (saveData as any).creativeIntroduction || '',
            interest: (saveData as any).creativeInterest || '',
            location: (saveData as any).creativeLocation || '',
          });
          setSessionTitle(saveData.sessionTitle || '');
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

          // toast.success('Project loaded successfully!');
        } catch (error) {
          console.error('Error loading project:', error);
          toast.error('Failed to load project');
        }
      };

      reader.readAsText(file);
    };

    input.click();
  }, [uploadedElements, uploadedIdentityElements]);

  const handleClearProject = useCallback(() => {
    /* if (uploadedElements.length === 0 && promptGallery.length === 0 && !promptInstruction && !gameInfo.name && !gameInfo.introduction && !gameInfo.interest && !gameInfo.location && !userTextInput) {
      toast.info('Project is already empty');
      return;
    } */

    showConfirmDialog(
      'New Session',
      'Are you sure you want to make new session?',
      () => {
        uploadedElements.forEach(el => {
          removeBlobUrlRef(el.url);
        });
        uploadedIdentityElements.forEach(el => {
          removeBlobUrlRef(el.url);
        });

        setSessionTitle('');
        setUploadedElements([]);
        setUploadedIdentityElements([]);
        setPromptInstruction('');
        setCreatorMode('prompt');
        setGameInfo({
          introduction: '',
          interest: '',
          location: '',
        });
        setUserTextInput('');
        setOptions({ referenceExtractCanvasLayout: false });

        setPromptGallery([]);
        // setCreativeGallery([]);
        setSelectedTags([]);
        setHasUnsavedChanges(true);
        setCreativeTree([]);
        setCreativeTrees([]);

        localStorage.removeItem('project-autosave');

        // Remove sessionCode from URL
        const url = new URL(window.location.href);
        url.searchParams.delete("sessionCode");
        window.history.replaceState({}, "", url);
        setParams(new URLSearchParams(url.searchParams));


        toast.success('Session cleared successfully!');
      }
    );
  }, [uploadedElements, uploadedIdentityElements, promptGallery, promptInstruction, gameInfo, userTextInput, showConfirmDialog]);


  const handleChangeCreatorMode = (v: string) => {
    setCreatorMode(v as 'prompt' | 'creative' | 'brainstorm');
    clearAllSelections();
  };

  const handleShowBrowser = (show: boolean) => {
    setOpenAssetBrowser(show);
  }
  const handleShowBrowserMedia = (assetCodes: string[]) => {
    setOpenAssetBrowser(true);
    setOpenPreviewModal(false);
    setAssetCodes(assetCodes);
    // set url string to assetCodes joined by comma
    /* const url = new URL(window.location.href);
    url.searchParams.set("assetCodes", assetCodes.join(','));
    window.history.replaceState({}, "", url);
    setParams(new URLSearchParams(url.searchParams)); */
  }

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

  const debouncedSetTitle = useMemo(
    () =>
      debounce((value: string) => {
        setSessionTitle(value);
        setHasUnsavedChanges(true);
      }, 500),
    []
  );

  const handleUpdateTitleDebounced = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      debouncedSetTitle(value);
    },
    [debouncedSetTitle]
  );

  const handleUpdateTitle = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setSessionTitle(value);
      setHasUnsavedChanges(true);
    },
    []
  );


  // Warn before leaving with unsaved changes
  /* useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return 'You have unsaved changes. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]); */

  // Auto-save to localStorage every 30 seconds
  useEffect(() => {

    // Temporary disable Auto-save
    if (1 != 1) {
      return;
    }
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

        const uploadedIdentityElementsForAutoSave = await Promise.all(
          uploadedIdentityElements.map(async (el) => {
            const elementToSave = { ...el };

            // Only convert blob URLs to base64 for auto-save
            if (el.url.startsWith('blob:')) {
              try {
                const base64 = await imageUrlToBase64(el.url);
                elementToSave.base64 = base64;
                elementToSave.url = ''; // Clear blob URL
              } catch (error) {
                console.warn(`Auto-save: Failed to convert blob identity image ${el.id} to base64:`, error);
              }
            }

            return elementToSave;
          })
        );

        /* const autoSaveData: ProjectSaveData = {
          uploadedElements: uploadedElementsForAutoSave,
          uploadedIdentityElements: uploadedIdentityElementsForAutoSave,
          promptGallery,
          promptInstruction,
          creatorMode,
          gameInfo,
          sessionTitle,
          userTextInput,
          selectedTags,
          aspectRatios,
          options,
          typeStyles,
          creativeTrees,
          brainstorms,
          version: '1.0',
          savedAt: new Date().toISOString()
        };

        localStorage.setItem('project-autosave', JSON.stringify(autoSaveData)); */
        setLastAutoSave(new Date());
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, 30000); // Auto-save every 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [hasUnsavedChanges, uploadedElements, uploadedIdentityElements, promptGallery, promptInstruction, creatorMode, gameInfo, userTextInput, selectedTags, options, typeStyles]);

  const handleDownload = useCallback(async (e: React.MouseEvent<HTMLButtonElement>, fileCode: string, imageUrl: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!fileCode || !imageUrl) return;

    // open new tab to download
    window.open(imageUrl, '_blank');
  }, []);

  // Load auto-save on component mount
  useEffect(() => {
    if (inited) return;

    // Temporary disable Auto-load
    if (1 != 1) return;

    try {
      const autoSaveData = localStorage.getItem('project-autosave');
      if (autoSaveData) {
        const saveData: ProjectSaveData = JSON.parse(autoSaveData);
        const autoSaveDate = new Date(saveData.savedAt);

        // Only load auto-save if it's less than 24 hours old
        const hoursDiff = (new Date().getTime() - autoSaveDate.getTime()) / (1000 * 60 * 60);
        if (hoursDiff < 24 && (saveData.uploadedElements?.length > 0 || (saveData.uploadedIdentityElements?.length ?? 0) > 0 || saveData.promptGallery?.length > 0 || (saveData as any).galleryImages?.length > 0 || saveData.promptInstruction || (saveData as any).instructionPrompt || saveData.gameInfo?.introduction || saveData.gameInfo?.interest || saveData.gameInfo?.location || saveData.userTextInput)) {
          // window.confirm(`Found auto-saved work from ${autoSaveDate.toLocaleString()}. Would you like to restore it?`)
          if (1 == 1) {
            // Process auto-saved images - use base64 if available, otherwise fallback to URL
            const processedAutoSaveElements = saveData.uploadedElements.map(el => ({
              ...el,
              url: el.base64 || el.url, // Prefer base64, fallback to original URL
            }));

            const processedAutoSaveIdentityElements = (saveData.uploadedIdentityElements || []).map(el => ({
              ...el,
              url: el.base64 || el.url, // Prefer base64, fallback to original URL
            }));

            // Load gallery images from auto-save
            const autoSaveGallery = saveData.promptGallery || (saveData as any).galleryImages || [];

            setUploadedElements(processedAutoSaveElements);
            setUploadedIdentityElements(processedAutoSaveIdentityElements);
            setPromptGallery(autoSaveGallery);
            setPromptInstruction(saveData.promptInstruction || (saveData as any).instructionPrompt || '');
            setCreatorMode(saveData.creatorMode || 'prompt');
            setGameInfo(saveData.gameInfo || {
              introduction: (saveData as any).creativeIntroduction || '',
              interest: (saveData as any).creativeInterest || '',
              location: (saveData as any).creativeLocation || '',
            });
            setSessionTitle(saveData.sessionTitle || '');
            setUserTextInput(saveData.userTextInput || '');
            setSelectedTags(saveData.selectedTags || []);
            setAspectRatios(saveData.aspectRatios || ['1:1']);
            setOptions(saveData.options || { referenceExtractCanvasLayout: false });
            setCreativeTrees(saveData.creativeTrees || []);
            setBrainstorms(saveData.brainstorms || []);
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
                <div className="flex items-center w-full justify-between">
                  <div className="flex gap-2 items-center"><ImageIcon className="w-4 h-4" /><h3 className="font-semibold">Creator</h3></div>

                  <div className="flex gap-2 items-center">
                    {hasUnsavedChanges && (
                      <span className="text-xs italic text-yellow-600">
                        Unsaved
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSave}
                      className="flex-1X"
                      title="Save Project (Cmd/Ctrl + S)"
                      disabled={isSaving || sessionTitle.trim().length === 0}
                    >
                      {isSaving ? (
                        <Loader2Icon className="w-3 h-3 animate-spin" />
                      ) : (
                        <SaveIcon className="w-3 h-3" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopy}
                      className="flex-1X"
                      title="Save Project (Cmd/Ctrl + S)"
                      disabled={isSaving || sessionTitle.trim().length === 0}
                    >
                      {isSaving ? (
                        <Loader2Icon className="w-3 h-3 animate-spin" />
                      ) : (
                        <CopyIcon className="w-3 h-3" />
                      )}
                    </Button>
                    {/* <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLoadProject}
                  className="flex-1X"
                  title="Load Project (Cmd/Ctrl + O)"
                >
                  <UploadIcon className="w-3 h-3" />

                </Button> */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearProject}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-primary"
                      title="New session"
                    >
                      <FilePlus2Icon className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                {/* {lastSaveTime && !hasUnsavedChanges && (
                  <Badge variant="secondary" className="text-xs">
                    Saved {lastSaveTime.toLocaleTimeString()}
                  </Badge>
                )} */}
                {/* {lastAutoSave && hasUnsavedChanges && (
                  <Badge variant="outline" className="text-xs">
                    Auto-saved {lastAutoSave.toLocaleTimeString()}
                  </Badge>
                )} */}

              </div>
              {/* <p className="text-sm text-muted-foreground">
                Upload images to include them in your generation
              </p> */}

              {/* Save/Load Controls */}

            </div>

            <div className="p-4 flex flex-col gap-2 overflow-auto flex-1">

              <div className="">
                <Label htmlFor="session-title">Title <span className="text-destructive">*</span></Label>
                <div>
                  {/* <GameSelector games={filteredGames} handleChangeGame={handleChangeGame} defaultGameId={gameId} /> */}
                  <Input
                    name="sessionTitle"
                    value={sessionTitle}
                    onChange={handleUpdateTitle}
                    id="session-title"
                    placeholder="Title of your creation"
                    required
                  />
                </div>
              </div>

              <div
                onDragOver={uploadedElements.length < 4 ? handleDragOver : undefined}
                onDragLeave={uploadedElements.length < 4 ? handleDragLeave : undefined}
                onDrop={uploadedElements.length < 4 ? handleDrop : undefined}
              >
                <Label htmlFor="session-title" className="col-span-5">Reference style image</Label>
                <div className="grid grid-cols-5 gap-4 w-full">
                  {/* Upload Button */}
                  {uploadedElements.length < 4 && (
                    <>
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
                      {/* <div className={cn("text-sm mt-2", isDragging || uploadedElements.length > 0 ? "hidden" : "col-span-4")} >Upload Ref images</div> */}

                    </>
                  )}

                  {/* Uploaded Elements */}
                  {!isDragging && uploadedElements.map((element) => (
                    <div key={element.id} className="group relative aspect-square bg-background rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition-all">
                      <img
                        src={element.url}
                        // src={element.path ? generateBaseApiUrl() + "/v1/file?path=" + element.path : element.url}
                        alt={element.name}
                        className="w-full h-full object-contain"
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

              {/* Reference Identity Image Section */}
              <div
                onDragOver={uploadedIdentityElements.length < 4 ? handleDragOverIdentity : undefined}
                onDragLeave={uploadedIdentityElements.length < 4 ? handleDragLeaveIdentity : undefined}
                onDrop={uploadedIdentityElements.length < 4 ? handleDropIdentity : undefined}
              >
                <Label htmlFor="identity-upload" className="col-span-5">Reference identity image</Label>
                <div className="grid grid-cols-5 gap-4 w-full">
                  {/* Upload Button */}
                  {uploadedIdentityElements.length < 4 && (
                    <>
                      <div className={cn(isDraggingIdentity ? "col-span-5" : "col-span-1 aspect-square")}>
                        <label
                          htmlFor="identity-upload"
                          className={cn(
                            "flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-lg cursor-pointer transition-all duration-200 ease-in-out",
                            "border-primary/50 hover:bg-primary/5 hover:border-primary bg-muted/30"
                          )}
                        >
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            {!isDraggingIdentity && <PlusIcon className="w-8 h-8 text-primary" />}
                            <span className="text-xs text-muted-foreground">
                              {isDraggingIdentity ? "Drop images here" : ""}
                            </span>
                          </div>
                          <input
                            id="identity-upload"
                            type="file"
                            className="hidden"
                            accept="image/*"
                            multiple
                            onChange={handleIdentityFileUpload}
                          />
                        </label>
                      </div>
                      <div className={cn("text-sm mt-2", isDraggingIdentity || uploadedIdentityElements.length > 0 ? "hidden" : "col-span-4")} >{/* Upload Identity images */}</div>

                    </>
                  )}

                  {/* Uploaded Identity Elements */}
                  {!isDraggingIdentity && uploadedIdentityElements.map((element) => (
                    <div key={element.id} className="group relative aspect-square bg-background rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition-all">
                      <img
                        src={element.url}
                        alt={element.name}
                        className="w-full h-full object-contain"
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
                          onClick={() => handleRemoveIdentityElement(element.id)}
                        >
                          <Trash2Icon className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Tabs value={creatorMode} onValueChange={handleChangeCreatorMode} className="w-full mt-2">
                <TabsList>
                  <TabsTrigger value="prompt">Prompt</TabsTrigger>
                  <TabsTrigger value="creative">Creative Tree</TabsTrigger>
                  <TabsTrigger value="brainstorm">Brainstorm</TabsTrigger>
                </TabsList>
                <TabsContent value="prompt">
                  <PromptForm
                    promptInstruction={promptInstruction}
                    setPromptInstruction={setPromptInstruction}
                    selectedTags={selectedTags}
                    availableTags={availableTags}
                    handleTagToggle={handleTagToggle}
                    handleClearAllTags={handleClearAllTags}
                    setHasUnsavedChanges={setHasUnsavedChanges}
                  />
                </TabsContent>
                <TabsContent value="creative">
                  <CreativeForm
                    gameInfo={gameInfo}
                    handleChange={handleChange}
                  />
                </TabsContent>
                <TabsContent value="brainstorm">
                  <BrainstormForm
                    gameInfo={gameInfo}
                    handleChange={handleChange}
                  />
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
                <div className="flex items-center gap-2 ml-auto h-6">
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
                      title={`Delete ${totalSelectedImages} selected image${totalSelectedImages > 1 ? 's' : ''}`}
                    >
                      <Trash2Icon className="w-3 h-3 mr-1" />
                      {/* {totalSelectedImages > 0 ? `(${totalSelectedImages})` : ''} */}
                    </Button>
                  )}
                  {isSelectionMode && totalSelectedImages > 0 && (
                    <Button
                      disabled={isLoadingGenerate || isLoadingGenerateAll}
                      variant="outline"
                      size="sm"
                      onClick={handleTemplateSelectedImages}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200 dark:text-primary"
                      title={`Apply Template to ${totalSelectedImages} selected image${totalSelectedImages > 1 ? 's' : ''}`}
                    >
                      <SendIcon className="w-3 h-3 mr-1" />
                      Apply ({totalSelectedImages})
                    </Button>
                  )}

                  <span className="text-sm text-muted-foreground">
                    {isSelectionMode ? 'Selection' : 'Preview'}
                  </span>
                  <Switch
                    checked={isSelectionMode}
                    onCheckedChange={handleSelectionMode}
                    className="scale-75"
                  />

                  {/* <Badge variant="secondary">
                    {totalSelectedImages} selected
                  </Badge> */}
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
              {creatorMode == 'brainstorm' && isLoadingBrainstorm && (
                <div className="flex items-center justify-center py-10 text-muted-foreground text-center animate-in fade-in zoom-in duration-300">
                  <AILoadingMessages />
                </div>
              )}
              {creatorMode == 'creative' && isLoadingIdeaTree && (
                <div className="flex items-center justify-center py-10 text-muted-foreground text-center animate-in fade-in zoom-in duration-300">
                  <AILoadingMessages />
                </div>
              )}
              {creatorMode == 'creative' && creativeTrees.length > 0 && (
                <div className="space-y-8">
                  {creativeTrees.map((tree, index) => (
                    <div key={index} className="border rounded-lg p-4 bg-white/5">
                      {/* <div className="mb-4 flex items-center gap-2">
                        <h4 className="font-semibold text-sm text-muted-foreground">
                          Creative Tree #{index + 1}
                        </h4>
                        <Badge variant="secondary" className="text-xs">
                          {tree.length} {tree.length === 1 ? 'strategy' : 'strategies'}
                        </Badge>
                      </div> */}
                      <StrategyTree
                        roots={tree}
                        onNodeUpdate={updateNodeData}
                        isSelectionMode={isSelectionMode}
                      // overlayFrame={selectedFrame}
                      // frameLibrary={frameLibrary}
                      // onAddToLibrary={handleAddToLibrary}
                      // onSelectFrame={setSelectedFrame}
                      />
                    </div>
                  ))}
                </div>
              )}
              {creatorMode == 'brainstorm' && brainstorms.length > 0 && (
                <div className="space-y-8">
                  {brainstorms.map((tree, index) => (
                    <div key={index} className="border rounded-lg p-4 bg-white/5">
                      <BrainstormTree
                        roots={tree}
                        onNodeUpdate={updateNodeData}
                        isSelectionMode={isSelectionMode}
                      // overlayFrame={selectedFrame}
                      // frameLibrary={frameLibrary}
                      // onAddToLibrary={handleAddToLibrary}
                      // onSelectFrame={setSelectedFrame}
                      />
                    </div>
                  ))}
                </div>
              )}
              {creatorMode == 'creative' && creativeTrees.length === 0 && !isLoadingIdeaTree && (
                <div className="flex items-center justify-center h-full text-muted-foreground text-center">
                  <p>No creative trees generated yet<br />Click &quot;Generate Ideas&quot; to start</p>
                </div>
              )}
              {creatorMode == 'brainstorm' && brainstorms.length === 0 && !isLoadingBrainstorm && (
                <div className="flex items-center justify-center h-full text-muted-foreground text-center">
                  <p>No brainstorms generated yet<br />Click &quot;Brainstorm&quot; to start</p>
                </div>
              )}

              {creatorMode == 'prompt' && isLoadingGenerateAll && (
                <div className="flex items-center justify-center py-10 text-muted-foreground text-center animate-in fade-in zoom-in duration-300">
                  <AILoadingMessagesGenerate />
                </div>
              )}
              {creatorMode == 'prompt' && promptGallery.length === 0 && !isLoadingGenerateAll && (
                <div className="flex items-center justify-center h-full text-muted-foreground text-center">
                  <p>No images generated yet<br />Click &quot;Generate&quot; to start</p>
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

                      {!isSelectionMode && <div className="z-99 absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2"

                      >
                        <button
                          // onClick={() => onPreview(img)}
                          className="bg-white text-slate-900 p-2 rounded-full hover:bg-brand-400 transition-colors shadow-lg scale-95 hover:scale-105"
                          {
                          ...{
                            'data-fancybox': 'gallery',
                            'data-src': image.filePathFull || image.url,
                            'data-caption': 'Image preview'
                          }}
                        >
                          <Maximize2Icon size={16} />
                        </button>
                        <button
                          onClick={(e) => handleDownload(e, image.fileCode || '', image.filePathFull || '')}
                          className="bg-white z-99 text-slate-900 p-2 rounded-full hover:bg-brand-400 transition-colors shadow-lg scale-95 hover:scale-105"
                          title="Tải về"
                        >
                          <DownloadIcon size={16} />
                        </button>
                      </div>}



                      {image.assetCode && <div className="absolute top-2 right-2 text-white bg-black bg-opacity-50 px-2 py-1 rounded text-xs">Media</div>}
                      {image.isLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 overflow-hidden">
                          <div className="absolute inset-0 rounded-lg animate-rainbow-border" style={{
                            background: 'linear-gradient(90deg, #FFB3BA, #FFDFBA, #FFFFBA, #BAFFC9, #BAE1FF, #E0BBE4, #FEC8D8, #FFB3BA)',
                            backgroundSize: '400% 400%',
                            animation: 'rainbow-move 3s linear infinite',
                          }} />
                          <div className="absolute inset-[3px] bg-gray-100 rounded-md flex items-center justify-center">
                            <Loader2Icon className="w-6 h-6 text-gray-400 animate-spin" />
                          </div>
                        </div>
                      ) :
                        (<img
                          src={image.url}
                          alt={image.name || ""}
                          className="w-full h-full object-cover"
                          /* {...(!isSelectionMode && {
                            'data-fancybox': 'gallery',
                            'data-src': image.filePathFull || image.url,
                            'data-caption': image.name || 'Image preview'
                          })} */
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
        <GenerateBar
          userTextInput={userTextInput}
          setUserTextInput={setUserTextInput}
          aspectRatios={aspectRatios}
          setAspectRatios={setAspectRatios}
          imageCount={imageCount}
          setImageCount={setImageCount}
          creatorMode={creatorMode}
          isLoading={isLoadingIdeaTree || isLoadingBrainstorm}
          isDisabled={promptInstruction.trim().length === 0 && gameInfo.introduction.trim().length === 0}
          onGeneratePrompt={handleGeneratePrompt}
          onGenerateCreative={handleGenerateCreative}
          onGenerateBrainstorm={handleGenerateBrainstorm}
        />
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
              disabled={isLoading}
              onClick={() => {
                alertDialog.onConfirm();
                closeAlertDialog();
              }}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {isLoading ? <Loader2Icon className="w-4 h-4 mr-2 animate-spin" /> : null}
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <PreviewModal open={openPreviewModal}
        setOpen={setOpenPreviewModal}
        selectedImages={allSelectedImages}
        setPromptGallery={setPromptGallery}
        workspaceCode={workspaceCode}
        adAccountId={adAccountId}
        creativeTrees={creativeTrees}
        brainstorms={brainstorms}
        onNodeUpdate={updateNodeData}
        handleShowBrowserMedia={handleShowBrowserMedia}
      />
      <AssetBrowser
        open={openAssetBrowser}
        setOpen={handleShowBrowser}
        assetCodes={assetCodes}
      // defaultAssetsSelected={defaultAssetsSelected}
      />
    </>
  );
}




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
    if (url.startsWith('https:')) {
      resolve("");
    } else if (url.startsWith('blob:')) {
      // console.log(`Converting blob URL: ${url}`);
      fetch(url)
        .then(response => {
          console.log(`Fetch response status: ${response.status}`);
          if (!response.ok) {
            throw new Error(`Failed to fetch blob: ${response.status} ${response.statusText}`);
          }
          return response.blob();
        })
        .then(blob => {
          // console.log(`Blob received: type=${blob.type}, size=${blob.size}`);
          if (!blob.type.startsWith('image/')) {
            throw new Error(`Invalid image type: ${blob.type}`);
          }

          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            // console.log(`FileReader result: ${result ? result.substring(0, 50) + '...' : 'null'}`);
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

