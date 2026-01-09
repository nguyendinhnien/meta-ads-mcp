"use client";
import { useEffect, useState, Suspense, useRef, useCallback, useMemo } from "react";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { EyeIcon, PlusIcon, Loader2Icon, CheckCircle2Icon, DatabaseIcon, Trash2Icon, ImageIcon, SaveIcon, UploadIcon, SendIcon, FilePlus2Icon, CopyIcon, Maximize2Icon, DownloadIcon, SparklesIcon, ChevronsUpDownIcon, CheckIcon, SearchIcon, XIcon, ChevronUpIcon, ChevronDownIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { cn, generateBaseApiUrl, debounce, formatNameCampaign, joinNameCampaign, validSavedAudiences } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { UploadedElement, GalleryImage, ProjectOptions, CreativeNode, BrainstormNode, GameInfo, ProjectSaveData } from "./types";
import { useApiSession } from "@/lib/hooks/use-api-session";
import { useApiUpload } from "@/lib/hooks/use-api-upload";
import { AssetBrowser } from "../campaign-manage/asset-browser";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandDialog
} from "@/components/ui/command";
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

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
import { AILoadingMessagesGenerate } from "./ai-loading-messages-gallery";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AppConfig, AssetConfig, GameConfig, PageConfig } from "@/lib/types";
import { GoogleIcon, AppleIcon } from "@/components/custom/icons";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { CampaignsPreview } from "./campaigns-preview";
import { useBrowserNotifications } from "@/hooks/use-browser-notifications";
import { ChatBox } from "@/components/custom/chat-box";

export const AutomationCreatorSection = () => {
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

  const { isLoadingBrainstorm, isLoadingIdeaTree, isLoadingGenerate, doAIMachineGenerate, doAIMachineGenerateIdeaTree, doAIMachineGenerateFBCampaign } = useApiAI();

  const { isLoading, isError, createSession, updateSession, deleteSessionGallery, viewSession, copySession } = useApiSession();
  const { isError: isErrorUpload, isLoading: isLoadingUpload, doUploadFile } = useApiUpload();
  const { sendNotification } = useBrowserNotifications();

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
  const [creatorMode, setCreatorMode] = useState<string>('modeA');
  const [imageCount, setImageCount] = useState<number>(4);
  const [totalCampaigns, setTotalCampaigns] = useState<number>(4);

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

  const [isExpanded, setIsExpanded] = useState<boolean>(true);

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
  const apps = keys.apps;
  const pages = keys.pages;
  const workspace = keys.workspace;
  const countries = keys?.countries ?? [];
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

  const filteredApps = Array.isArray(apps) && Array.isArray(workspace?.manageApps)
    // && Array.isArray(userManageApps)
    ? apps.filter((app: any) =>
      (workspace.manageApps.includes(app.applicationId) || workspace.manageApps.includes(app.appCode))
      // && userManageApps.includes(app.applicationId)
    )
    : [];


  const filteredPages = Array.isArray(pages) && Array.isArray(workspace?.managePages)
    // && Array.isArray(userManagePages)
    ? pages.filter((page: any) =>
      workspace.managePages.includes(page.pageId)
      // && userManagePages.includes(page.pageId)
    )
    : [];
  const filteredCountries =
    countries.filter(
      (country: any) =>
        workspace?.manageCountries.includes(country.code)
    );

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
        // refImages: validElements.filter(el => el.fileCode).map(el => el.fileCode),
        // refIdentityImages: validIdentityElements.filter(el => el.fileCode).map(el => el.fileCode),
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


  const handleRemoveAsset = (assetCode: string) => {
    setAssetsSelected(prev => prev.filter(el => el.assetCode !== assetCode));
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
  const handleGenerate = async () => {

    if (allowGenerate() === false) {
      return;
    }

    const nameParts = templateName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    const nameObj = {
      ...nameFormatted,
      appCode: gameSelected?.appNameID || '',
      country: countrySelected?.code || '',
    };
    const name = joinNameCampaign(nameObj, 3);

    // Call API to create prompts based on creative inputs
    const responseData = await doAIMachineGenerateFBCampaign({
      workspaceCode,
      adAccountId,
      templateName: name,
      country: countrySelected?.code ?? '',
      gameId: gameSelected?.appNameID || '',
      appCode: appSelected?.appCode || '',
      pageCode: pageSelected?.pageCode || '',
      dailyBudget,
      assetCodes: assetsSelected.map(el => el.assetCode),
      creatorMode,
      introduction: promptInstruction.trim(),
      savedAudiences: savedAudiencesSelected,
      totalCampaigns,
      options,
    });
    if (responseData?.error) {
      return;
    }
    // send notification
    sendNotification("Campaign Generation Finished", {
      body: `Successfully generated ${responseData.campaigns?.length || 0} campaigns.`,
      icon: "/favicon.ico"
    });

    setCampaigns(responseData.campaigns || []);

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
  }, [uploadedElements, uploadedIdentityElements, promptGallery, gameInfo, userTextInput, showConfirmDialog]);


  const handleChangeCreatorMode = (v: string) => {
    setCreatorMode(v as 'prompt' | 'creative' | 'brainstorm');
    clearAllSelections();
  };

  const handleShowBrowser = (show: boolean) => {
    setOpenAssetBrowser(show);
  }
  const handleAddAssets = (assets: AssetConfig[], dataConfigUpdated?: any) => {
    setAssetsSelected(assets);
  }
  const handleAddAd = (asset: AssetConfig, dataConfigUpdated?: any) => {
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

  const handleDownload = useCallback(async (e: React.MouseEvent<HTMLButtonElement>, fileCode: string, imageUrl: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!fileCode || !imageUrl) return;

    // open new tab to download
    window.open(imageUrl, '_blank');
  }, []);

  /* const defaultValue = {
    templateName: "A|116||AND|IN|479|xxx|2025-04-11||BR||",
    dailyBudget: 50,
    appSelected: filteredApps.length > 0 ? filteredApps[0] : null,
    pageSelected: filteredPages.length > 0 ? filteredPages[0] : null,
    gameSelected: filteredGames.length > 0 ? filteredGames[0] : null,
    countrySelected: filteredCountries.length > 0 ? filteredCountries[0] : null,
    promptInstruction: 'Về chủ đề Chúc Mừng Năm mới 2026, create 5 campaigns, 5 adsets per campaign, 5 ads per adset',
    assetsSelected: [
      {
        "assetCode": "asset_fjfrlpnc3wwvums69btkfemb0",
        "assetName": "Video game Paulista",
        "assetType": "video",
        "fileCode": "file_6saju443ad9mc21dmyp7vh98a",
        "filePath": "localhost/202543/video_1761099935_5679.mp4",
        "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761099935_5679.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=1651edd411d92f6f9d60b3f12367460c09dc20d3ae6cdaeddff1c777dd9ac86a",
        "thumbPath": "",
        "thumbPathFull": "",
        "fbImageHash": "",
        "fbVideoId": "1463889194114884",
        "videoThumbnailPath": "localhost/202543/thumb/video_1761099937_9721.jpg",
        "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761099937_9721.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=cc9cadb545c1bafb13d8781f3aa310f99ca288aca78d14dad226ff5fa13b153a",
        "imageSize": "",
        "isActive": 1,
        "createdAt": "2025-10-22 09:25:37",
        "updatedAt": "2025-10-22 09:25:37",
        "creativeTitles": [
          "Jogue com seus amigos agora",
          "Desfrute de Truco com grande recompensa",
          "Socialize com outro jogador",
          "Ganhe moedas para encher o bolso com Truco"
        ],
        "creativeBodies": [
          "Truco - O melhor jogo de cartas para jogar com os amigos",
          "Truco - O jogo de cassino modernista",
          "Aproveite seu tempo livre com várias recompensas em Truco",
          "Temos muitos prêmios esperando por você na Truco!!! Corra e aproveite!!! Jogue agora mesmo para levar esses prêmios pra casa",
          "Jogue Truco agora!!!! Agarre sua oportunidade de ganhar uma grande recompensa no jogo e fora do jogo"
        ],
        "creativeAction": "INSTALL_MOBILE_APP",
        "creativePlacements": [
          {
            "fileCode": "file_6saju443ad9mc21dmyp7vh98a",
            "filePath": "localhost/202543/video_1761099935_5679.mp4",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761099935_5679.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=1651edd411d92f6f9d60b3f12367460c09dc20d3ae6cdaeddff1c777dd9ac86a",
            "videoThumbnailPath": "localhost/202543/thumb/video_1761099937_9721.jpg",
            "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761099937_9721.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=cc9cadb545c1bafb13d8781f3aa310f99ca288aca78d14dad226ff5fa13b153a",
            "fbImageHash": "",
            "fbVideoId": "1463889194114884",
            "imageSize": "",
            "fileType": "video",
            "placement": "1:1"
          },
          {
            "fileCode": "file_6saju443ad9mc21dmyp7vh98a",
            "filePath": "localhost/202543/video_1761099935_5679.mp4",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761099935_5679.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=1651edd411d92f6f9d60b3f12367460c09dc20d3ae6cdaeddff1c777dd9ac86a",
            "videoThumbnailPath": "localhost/202543/thumb/video_1761099937_9721.jpg",
            "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761099937_9721.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=cc9cadb545c1bafb13d8781f3aa310f99ca288aca78d14dad226ff5fa13b153a",
            "fbImageHash": "",
            "fbVideoId": "1463889194114884",
            "imageSize": "",
            "fileType": "video",
            "placement": "9:16"
          },
          {
            "fileCode": "file_6saju443ad9mc21dmyp7vh98a",
            "filePath": "localhost/202543/video_1761099935_5679.mp4",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761099935_5679.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=1651edd411d92f6f9d60b3f12367460c09dc20d3ae6cdaeddff1c777dd9ac86a",
            "videoThumbnailPath": "localhost/202543/thumb/video_1761099937_9721.jpg",
            "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761099937_9721.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=cc9cadb545c1bafb13d8781f3aa310f99ca288aca78d14dad226ff5fa13b153a",
            "fbImageHash": "",
            "fbVideoId": "1463889194114884",
            "imageSize": "",
            "fileType": "video",
            "placement": "1.91:1"
          }
        ],
        "advancedCreative": [],
        "tags": [],
        "status": "done",
        "isShared": true,
        "metaData": {
          "project_id": "abc"
        }
      },
      {
        "assetCode": "asset_0l54jyl5ptd16wbryf24dwn19",
        "assetName": "Photo thế bài đẹp",
        "assetType": "image",
        "fileCode": "file_yj84c9nr5687hq6llgzpe25bs",
        "filePath": "localhost/202543/image_1761099810_9422_9892.jpg",
        "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761099810_9422_9892.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c80d748bb8fe0e6224cc4d3f98f735b088ef6cfd0fed61d582739f2de11a02f9",
        "thumbPath": "localhost/202543/thumb/image_1761099810_9422_9892.jpg",
        "thumbPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/image_1761099810_9422_9892.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=f1b9d52e7bad1507dca8b90c250b019e2ae98c4406d2ca5db2e438df2c89b867",
        "fbImageHash": "764d255fa2b1a28a3aa40ce8d57047b2",
        "fbVideoId": "",
        "videoThumbnailPath": "",
        "videoThumbnailPathFull": "",
        "imageSize": "640x640",
        "isActive": 1,
        "createdAt": "2025-10-22 09:24:01",
        "updatedAt": "2025-10-22 09:24:01",
        "creativeTitles": [
          "Uma bela carta para ganhar o Truco",
          "Ganhe Truco, Ganhe grandes recompensas",
          "Seja um campeão com Truco ZPS",
          "Truco ZPS - Uma batalha entre campeões",
          "Jogue Truco ZPS para ganhar um truque"
        ],
        "creativeBodies": [
          "Jogue agora! Ganhe agora! Com vários truques emocionantes e emocionantes.",
          "Obter um bom cartão para ser um campeão. Simule o jogo de cassino para ter uma sensação real. Truco possui gráficos 3D avançados para que os jogadores tenham a melhor experiência.",
          "Um vencedor em Truco ZPS. Vamos jogar para ser um campeão com enormes ouros e recompensas",
          "Truco Paulista com cartão dos sonhos. Emocione seu momento com outros concorrentes.",
          "Truco ZPS tem várias recompensas no jogo e fora do jogo para o vencedor."
        ],
        "creativeAction": "INSTALL_MOBILE_APP",
        "creativePlacements": [
          {
            "fileCode": "file_yj84c9nr5687hq6llgzpe25bs",
            "filePath": "localhost/202543/image_1761099810_9422_9892.jpg",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761099810_9422_9892.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c80d748bb8fe0e6224cc4d3f98f735b088ef6cfd0fed61d582739f2de11a02f9",
            "videoThumbnailPath": "",
            "videoThumbnailPathFull": "",
            "fbImageHash": "764d255fa2b1a28a3aa40ce8d57047b2",
            "fbVideoId": "",
            "imageSize": "640x640",
            "fileType": "image",
            "placement": "1:1"
          },
          {
            "fileCode": "file_yj84c9nr5687hq6llgzpe25bs",
            "filePath": "localhost/202543/image_1761099810_9422_9892.jpg",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761099810_9422_9892.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c80d748bb8fe0e6224cc4d3f98f735b088ef6cfd0fed61d582739f2de11a02f9",
            "videoThumbnailPath": "",
            "videoThumbnailPathFull": "",
            "fbImageHash": "764d255fa2b1a28a3aa40ce8d57047b2",
            "fbVideoId": "",
            "imageSize": "640x640",
            "fileType": "image",
            "placement": "9:16"
          },
          {
            "fileCode": "file_yj84c9nr5687hq6llgzpe25bs",
            "filePath": "localhost/202543/image_1761099810_9422_9892.jpg",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761099810_9422_9892.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c80d748bb8fe0e6224cc4d3f98f735b088ef6cfd0fed61d582739f2de11a02f9",
            "videoThumbnailPath": "",
            "videoThumbnailPathFull": "",
            "fbImageHash": "764d255fa2b1a28a3aa40ce8d57047b2",
            "fbVideoId": "",
            "imageSize": "640x640",
            "fileType": "image",
            "placement": "1.91:1"
          }
        ],
        "advancedCreative": [],
        "tags": [],
        "status": "done",
        "isShared": true,
        "metaData": []
      },
      {
        "assetCode": "asset_r6bn7n8tle15nc7ntqt0yufbz",
        "assetName": "Truco_2305_Clip4_draft02",
        "assetType": "video",
        "fileCode": "file_nxs1we0wjgcne4onvqn25fe3v",
        "filePath": "localhost/202543/video_1761098208_3828.mp4",
        "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761098208_3828.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c6446103c95f57278b0c15444c0aec63e7dfa718ed41f988e5403c7c97aec5d5",
        "thumbPath": "",
        "thumbPathFull": "",
        "fbImageHash": "",
        "fbVideoId": "661580200250262",
        "videoThumbnailPath": "localhost/202543/thumb/video_1761098210_8012.jpg",
        "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761098210_8012.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=a517f5eb4c70fce9a23adeae992dc014267bf14ab24130cc7f6d3d7adc2f3ca5",
        "imageSize": "",
        "isActive": 1,
        "createdAt": "2025-10-22 08:56:50",
        "updatedAt": "2025-10-22 08:56:50",
        "creativeTitles": [
          "4",
          "5"
        ],
        "creativeBodies": [
          "1",
          "2",
          "3"
        ],
        "creativeAction": "INSTALL_MOBILE_APP",
        "creativePlacements": [
          {
            "fileCode": "file_nxs1we0wjgcne4onvqn25fe3v",
            "filePath": "localhost/202543/video_1761098208_3828.mp4",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761098208_3828.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c6446103c95f57278b0c15444c0aec63e7dfa718ed41f988e5403c7c97aec5d5",
            "videoThumbnailPath": "localhost/202543/thumb/video_1761098210_8012.jpg",
            "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761098210_8012.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=a517f5eb4c70fce9a23adeae992dc014267bf14ab24130cc7f6d3d7adc2f3ca5",
            "fbImageHash": "",
            "fbVideoId": "661580200250262",
            "imageSize": "",
            "fileType": "video",
            "placement": "1:1"
          },
          {
            "fileCode": "file_nxs1we0wjgcne4onvqn25fe3v",
            "filePath": "localhost/202543/video_1761098208_3828.mp4",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761098208_3828.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c6446103c95f57278b0c15444c0aec63e7dfa718ed41f988e5403c7c97aec5d5",
            "videoThumbnailPath": "localhost/202543/thumb/video_1761098210_8012.jpg",
            "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761098210_8012.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=a517f5eb4c70fce9a23adeae992dc014267bf14ab24130cc7f6d3d7adc2f3ca5",
            "fbImageHash": "",
            "fbVideoId": "661580200250262",
            "imageSize": "",
            "fileType": "video",
            "placement": "9:16"
          },
          {
            "fileCode": "file_nxs1we0wjgcne4onvqn25fe3v",
            "filePath": "localhost/202543/video_1761098208_3828.mp4",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/video_1761098208_3828.mp4?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=c6446103c95f57278b0c15444c0aec63e7dfa718ed41f988e5403c7c97aec5d5",
            "videoThumbnailPath": "localhost/202543/thumb/video_1761098210_8012.jpg",
            "videoThumbnailPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/video_1761098210_8012.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=a517f5eb4c70fce9a23adeae992dc014267bf14ab24130cc7f6d3d7adc2f3ca5",
            "fbImageHash": "",
            "fbVideoId": "661580200250262",
            "imageSize": "",
            "fileType": "video",
            "placement": "1.91:1"
          }
        ],
        "advancedCreative": [],
        "tags": [],
        "status": "done",
        "isShared": true,
        "metaData": []
      },
      {
        "assetCode": "asset_m28xl40i6vlr11b812mn0b9tq",
        "assetName": "cq_1301_us_mexican2_2_1x1_mex_8615.png 3",
        "assetType": "image",
        "fileCode": "file_9kgudnwdcwvyu1zg82go2mfc9",
        "filePath": "localhost/202543/image_1761097579_2236_9620.jpg",
        "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761097579_2236_9620.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=7c00a738d59e57d269169f2c2fdb12e51f817cde1a05804bb71a3c0f39fb06e6",
        "thumbPath": "localhost/202543/thumb/image_1761097579_2236_9620.jpg",
        "thumbPathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/thumb/image_1761097579_2236_9620.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=71fe11ab48e4e9232a37d9e230c556dc7d1e17e6c49d16832503f64b2e76094d",
        "fbImageHash": "f80ad410f030f2ebcdb5b3c55d62a8c8",
        "fbVideoId": "",
        "videoThumbnailPath": "",
        "videoThumbnailPathFull": "",
        "imageSize": "1080x1080",
        "isActive": 1,
        "createdAt": "2025-10-22 08:53:44",
        "updatedAt": "2025-10-22 08:53:44",
        "creativeTitles": [
          ""
        ],
        "creativeBodies": [
          ""
        ],
        "creativeAction": "INSTALL_MOBILE_APP",
        "creativePlacements": [
          {
            "fileCode": "file_9kgudnwdcwvyu1zg82go2mfc9",
            "filePath": "localhost/202543/image_1761097579_2236_9620.jpg",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761097579_2236_9620.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=7c00a738d59e57d269169f2c2fdb12e51f817cde1a05804bb71a3c0f39fb06e6",
            "videoThumbnailPath": "",
            "videoThumbnailPathFull": "",
            "fbImageHash": "f80ad410f030f2ebcdb5b3c55d62a8c8",
            "fbVideoId": "",
            "imageSize": "1080x1080",
            "fileType": "image",
            "placement": "1:1"
          },
          {
            "fileCode": "file_21hxfazjan51rcudza6d9829j",
            "filePath": "localhost/202543/image_1761097578_1955_7330.jpg",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761097578_1955_7330.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=f7825eaf90c27e14c79b3fbf5352c53daf33d63f6bf2d2df88bfc9345d6b0952",
            "videoThumbnailPath": "",
            "videoThumbnailPathFull": "",
            "fbImageHash": "1e692edb24f3651c0174aeded68017d0",
            "fbVideoId": "",
            "imageSize": "1080x1920",
            "fileType": "image",
            "placement": "9:16"
          },
          {
            "fileCode": "file_9kgudnwdcwvyu1zg82go2mfc9",
            "filePath": "localhost/202543/image_1761097579_2236_9620.jpg",
            "filePathFull": "https://zps-quang.s3.ap-southeast-1.amazonaws.com/localhost/202543/image_1761097579_2236_9620.jpg?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAU63N7AUCT2C5YMED%2F20251230%2Fap-southeast-1%2Fs3%2Faws4_request&X-Amz-Date=20251230T030637Z&X-Amz-SignedHeaders=host&X-Amz-Expires=518400&X-Amz-Signature=7c00a738d59e57d269169f2c2fdb12e51f817cde1a05804bb71a3c0f39fb06e6",
            "videoThumbnailPath": "",
            "videoThumbnailPathFull": "",
            "fbImageHash": "f80ad410f030f2ebcdb5b3c55d62a8c8",
            "fbVideoId": "",
            "imageSize": "1080x1080",
            "fileType": "image",
            "placement": "1.91:1"
          }
        ],
        "advancedCreative": [],
        "tags": [],
        "status": "done",
        "isShared": true,
        "metaData": []
      }
    ] as unknown as AssetConfig[],
    savedAudiencesSelected: [
      {
        "id": "120213975333520705",
        "name": "BR - Card Game",
        "targeting": {
          "age_max": 65,
          "age_min": 18,
          "excluded_custom_audiences": [
            {
              "id": "120211339976230705",
              "name": "Lookalike (BR, 6%) - Những người đã instal Cacheta Zingplay"
            }
          ],
          "flexible_spec": [
            {
              "interests": [
                {
                  "id": "6003647522546",
                  "name": "Card games (games)"
                }
              ]
            }
          ],
          "genders": [
            0
          ],
          "geo_locations": {
            "countries": [
              "BR"
            ],
            "location_types": [
              "home",
              "recent"
            ]
          },
          "targeting_automation": {
            "advantage_audience": 0
          }
        },
        "time_created": "2025-02-05T06:34:47+0000",
        "active": 1
      },
      {
        "id": "120222261850800705",
        "name": "BR - Football",
        "targeting": {
          "age_max": 65,
          "age_min": 18,
          "flexible_spec": [
            {
              "interests": [
                {
                  "id": "6003442346642",
                  "name": "Football (sports)"
                }
              ]
            }
          ],
          "genders": [
            0
          ],
          "geo_locations": {
            "countries": [
              "BR"
            ],
            "location_types": [
              "home",
              "recent"
            ]
          },
          "targeting_automation": {
            "advantage_audience": 0
          }
        },
        "time_created": "2025-05-04T15:06:23+0000",
        "active": 1
      },
      {
        "id": "120222261833940705",
        "name": "BR - Location",
        "targeting": {
          "age_max": 65,
          "age_min": 18,
          "age_range": [
            18,
            65
          ],
          "genders": [
            0
          ],
          "geo_locations": {
            "regions": [
              {
                "key": "454",
                "name": "Rio de Janeiro (state)",
                "country": "BR"
              },
              {
                "key": "460",
                "name": "São Paulo (state)",
                "country": "BR"
              }
            ],
            "location_types": [
              "home",
              "recent"
            ]
          },
          "targeting_automation": {
            "advantage_audience": 1,
            "individual_setting": {
              "geo": 1
            }
          }
        },
        "time_created": "2025-05-04T15:05:10+0000",
        "active": 1
      },
      {
        "id": "23850743705990704",
        "name": "Brazil | Football Interest",
        "targeting": {
          "age_max": 65,
          "age_min": 18,
          "flexible_spec": [
            {
              "interests": [
                {
                  "id": "6003175194449",
                  "name": "FIFA World Cup"
                },
                {
                  "id": "6003442346642",
                  "name": "Football (sports)"
                }
              ]
            },
            {
              "interests": [
                {
                  "id": "6003647522546",
                  "name": "Card games (games)"
                }
              ]
            }
          ],
          "geo_locations": {
            "countries": [
              "BR"
            ],
            "location_types": [
              "home",
              "recent"
            ]
          },
          "targeting_optimization": "expansion_all"
        },
        "time_created": "2022-09-16T02:17:18+0000",
        "active": 1
      }
    ] as unknown as any[],
  } */
  const defaultValue = {
    promptInstruction: "",
    assetsSelected: [] as AssetConfig[],
    templateName: "",
    countrySelected: filteredCountries.length > 0 ? filteredCountries[0] : null,
    appSelected: null as AppConfig | null,
    pageSelected: null as PageConfig | null,
    gameSelected: null as GameConfig | null,
    dailyBudget: 20,
    savedAudiencesSelected: [] as any[],
  };
  const [promptInstruction, setPromptInstruction] = useState<string>(defaultValue.promptInstruction);
  const [assetsSelected, setAssetsSelected] = useState<AssetConfig[]>(defaultValue.assetsSelected);

  const [templateName, setTemplateName] = useState(defaultValue.templateName);
  const [openCountrySelect, setOpenCountrySelect] = useState(false);
  const [openAppSelect, setOpenAppSelect] = useState(false);
  const [openGameSelect, setOpenGameSelect] = useState(false);
  const [openPageSelect, setOpenPageSelect] = useState(false);
  const [countrySelected, setCountrySelected] = useState<{ code: string, name: string } | null>(defaultValue.countrySelected);
  const [appSelected, setAppSelected] = useState<AppConfig | null>(defaultValue.appSelected);
  const [pageSelected, setPageSelected] = useState<PageConfig | null>(defaultValue.pageSelected);
  const [gameSelected, setGameSelected] = useState<GameConfig | null>(defaultValue.gameSelected);
  const [dailyBudget, setDailyBudget] = useState(defaultValue.dailyBudget);

  const [openSavedAudiencesSelect, setOpenSavedAudiencesSelect] = useState(false);
  const [savedAudiencesSelected, setSavedAudiencesSelected] = useState<any[]>(defaultValue.savedAudiencesSelected);
  const [campaigns, setCampaigns] = useState<any[]>([]);

  const MAX_SAVED_AUDIENCES = 30;

  const {
    isLoading: isLoadingCampaign,
    getFbSavedAudiences,
  } = useApiCampaign();
  const [fbSavedAudiences, setFbSavedAudiences] = useState<any[]>([]);

  const getFbSavedAudiencesRef = useRef(getFbSavedAudiences);
  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getFbSavedAudiencesRef.current = getFbSavedAudiences;
  }, [getFbSavedAudiences]);

  useEffect(() => {
    if (!adAccountId) return;

    const fetchCampaignAndGatherData = async () => {
      // Get saved audiences
      const fbSavedAudiencesResponse = await getFbSavedAudiencesRef.current({
        workspaceCode,
        adAccountId,
      });
      if (fbSavedAudiencesResponse?.result !== "success") {
        return;
      }
      const fbSavedAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? null;
      setFbSavedAudiences(fbSavedAudiencesData);
    }
    fetchCampaignAndGatherData();

  }, [adAccountId, workspaceCode]);

  const handleRemoveSavedAudience = (indx: number) => {
    const updatedSavedAudiences = savedAudiencesSelected.filter(
      (item, index) => index !== indx,
    );
    setSavedAudiencesSelected(updatedSavedAudiences);
  };

  const convertedValidSavedAudiences = fbSavedAudiences.map((audience) => {
    const dataConfig = {
      countries: [countrySelected]
    };
    const { valid, message } = validSavedAudiences(audience, dataConfig);
    return { ...audience, valid, message };
  });

  // sort the saved audiences: first by selected, then by valid, then by name
  const sortedSavedAudiences = convertedValidSavedAudiences.sort((a, b) => {
    // First, prioritize selected audiences
    const aIsSelected = savedAudiencesSelected.some((item) => item.id === a.id);
    const bIsSelected = savedAudiencesSelected.some((item) => item.id === b.id);

    if (aIsSelected && !bIsSelected) {
      return -1;
    }
    if (bIsSelected && !aIsSelected) {
      return 1;
    }

    // Second, prioritize valid audiences
    if (a.valid && !b.valid) {
      return -1;
    }
    if (b.valid && !a.valid) {
      return 1;
    }

    // Then sort by name alphabetically
    return a.name.localeCompare(b.name);
  });

  const handleSavedAudiencesSelect = (currentValue: string) => {
    if (savedAudiencesSelected.length >= MAX_SAVED_AUDIENCES) {
      toast.error(`You can select up to ${MAX_SAVED_AUDIENCES} saved audiences.`);
      return;
    }
    const savedAudience = fbSavedAudiences.find(
      (audience) =>
        `${audience.name}-${audience.id}` === currentValue,
    );

    if (savedAudience) {
      // Prevent duplicates
      if (savedAudiencesSelected.some((item) => item.id === savedAudience.id)) {
        // remove duplicate
        const updatedSavedAudiences = savedAudiencesSelected.filter(
          (item) => item.id !== savedAudience.id,
        );
        setSavedAudiencesSelected(updatedSavedAudiences);

      } else {
        const tmp = [...savedAudiencesSelected, savedAudience].sort((a, b) => {
          if (a.name < b.name) {
            return -1;
          }
          if (a.name > b.name) {
            return 1;
          }
          return 0;
        });

        setSavedAudiencesSelected(tmp);
      }
    }
  };

  const handleAppSelect = (currentValue: string) => {
    const app = apps?.find((app) => `${app.name}-${app.appCode}` === currentValue) ?? null;
    if (app) {
      setAppSelected(app);
      setOpenAppSelect(false);
    }

  };
  const handleGameSelect = (currentValue: string) => {
    const game = games?.find((game) => `${game.appName}-${game.appNameID}` === currentValue);
    setGameSelected(game ?? null);
    setOpenGameSelect(false);

    const nameParts = templateName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    // const appCodePadded = game?.appNameID.toString().padStart(3, "0") ?? "";
    const appCodePadded = game?.appNameID;

    const nameObj = {
      ...nameFormatted,
      appCode: appCodePadded,
    };
    setTemplateName(joinNameCampaign(nameObj, 3));
  };
  const handlePageSelect = (currentValue: string) => {
    const page = pages?.find((page) => page.name === currentValue);
    setPageSelected(page || null);
    setOpenPageSelect(false);

  };
  const handleChangeCampaignBudget = (e: any) => {
    let value = parseFloat(e.target.value);
    if (isNaN(value)) {
      value = 0;
    } else {
      value = value;  // USD to Cents
    }

    setDailyBudget(value);
  };

  const handleChangeName = (e: any) => {
    const n = e.target.value;
    setTemplateName(n);
    const nameParts = n.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);
  };
  const handleCountrySelect = (currentValue: string) => {
    const country = countries.find((country) => country.name === currentValue);
    if (country) {
      setCountrySelected(country);
      setOpenCountrySelect(false);

      const nameParts = templateName.split("|") ?? [];
      const nameFormatted = formatNameCampaign(nameParts);


      const nameObj = {
        ...nameFormatted,
        country: country.code,
      };
      setTemplateName(joinNameCampaign(nameObj, 3));

    }
  };

  const allowGenerate = () => {





    if (templateName.trim().length === 0) return false;
    if (!appSelected) return false;
    if (!pageSelected) return false;
    if (!gameSelected) return false;
    if (!countrySelected) return false;
    if (dailyBudget <= 0) return false;

    const nameParts = templateName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    const nameObj = {
      ...nameFormatted,
      appCode: gameSelected.appNameID,
      country: countrySelected.code,
    };
    const name = joinNameCampaign(nameObj, 3);

    if (nameObj.projectName.trim().length === 0) return false;
    if (nameObj.productCode.trim().length === 0) return false;
    // if (nameFormatted.planCode.trim().length === 0) return false;
    if (nameObj.platform.trim().length === 0) return false;
    if (nameObj.campaignType.trim().length === 0) return false;
    if (nameObj.appCode.trim().length === 0) return false;
    // if (nameFormatted.targetCode.trim().length === 0) return false;
    if (nameObj.date.trim().length === 0) return false;
    if (nameObj.country.trim().length === 0) return false;


    if (creatorMode === 'modeA') {
      if (promptInstruction.trim().length === 0) return false;
    }

    return true
  }

  const [chats, setChats] = useState<Array<{ role: 'user' | 'system'; content: string }>>([
    {
      role: 'user',
      content: `Create a Facebook ad campaign name using the following details`,
    },
    {
      role: 'system',
      content: `Ok, I created the campaign name for you. What details do you have?`,
    },
    {
      role: 'user',
      content: `Change text ABC to DEF in the ad copy`,
    },
    {
      role: 'user',
      content: `remove campaign name ABC`,
    }
  ]);

  const [chatInput, setChatInput] = useState('');

  const handleSendChat = () => {
    if (chatInput.trim() === '') return;

    const newMessage = {
      role: 'user' as const,
      content: chatInput.trim(),
    };

    setChats([...chats, newMessage]);
    setChatInput('');
    setHasUnsavedChanges(true);
  };

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendChat();
    }
  };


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

            <div className="p-4 flex flex-col gap-2 overflow-auto items-center flex-1">


              <Collapsible className="w-full mb-4" open={isExpanded} onOpenChange={setIsExpanded} >
                <CollapsibleTrigger className="flex items-center justify-between w-full light:bg-gray-50 rounded-md">
                  <div className="flex items-center justify-between gap-2">
                    <DatabaseIcon className="h-4 w-4 text-primary" />
                    <span className="font-medium">Expand setup</span>
                  </div>
                  {isExpanded ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="flex-1 gap-2 w-full flex flex-col mt-2">
                    <div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor="template_name">
                          Template Name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="template_name"
                          value={templateName}
                          onChange={handleChangeName}
                          placeholder=""
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 items-center gap-4">
                      <div >
                        <Popover open={openCountrySelect} onOpenChange={setOpenCountrySelect}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between truncate"
                            >
                              {countrySelected ? countrySelected.name : "Country"}
                              <ChevronsUpDownIcon className="opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent
                            onOpenAutoFocus={(e) => e.preventDefault()}
                            className="p-0"
                            style={{ pointerEvents: "auto" }}
                          >
                            <Command>
                              <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search country..." />
                              <CommandList>
                                <CommandEmpty>No country found.</CommandEmpty>
                                <CommandGroup>
                                  {filteredCountries.map((country) => (
                                    <CommandItem
                                      key={country.code}
                                      value={country.name}
                                      onSelect={handleCountrySelect}
                                    >
                                      {country.name}
                                      <CheckIcon
                                        className={cn(
                                          "ml-auto",
                                          countrySelected?.code === country.code ? "opacity-100" : "opacity-0",
                                        )}
                                      />
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div >
                        <Popover open={openGameSelect} onOpenChange={setOpenGameSelect}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between truncate"
                            >
                              {gameSelected ? `${gameSelected.appNameID} - ${gameSelected.appName}` : "Game"}
                              <ChevronsUpDownIcon className="opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent
                            onOpenAutoFocus={(e) => e.preventDefault()}
                            className="p-0"
                            style={{ pointerEvents: "auto" }}
                          >
                            <Command filter={(value: string, search: string) => {
                              if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                              return 0;
                            }}>
                              <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search game..." />
                              <CommandList>
                                <CommandEmpty>No game found.</CommandEmpty>
                                <CommandGroup>
                                  {filteredGames?.map((game) => (
                                    <CommandItem
                                      key={game.appNameID}
                                      value={`${game.appName}-${game.appNameID}`}
                                      onSelect={handleGameSelect}
                                    >
                                      {game.appNameID} - {game.appName}
                                      <CheckIcon
                                        className={cn(
                                          "ml-auto",
                                          gameSelected?.appNameID === game.appNameID
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    <div className="">
                      <Popover open={openAppSelect} onOpenChange={setOpenAppSelect}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between"
                          >
                            {appSelected ? (
                              <span className="flex items-center gap-2">
                                {appSelected.platform === "iOS" ? (
                                  <AppleIcon size={18} />
                                ) : appSelected.platform === "Android" ? (
                                  <GoogleIcon size={18} />
                                ) : null}
                                <span>{appSelected.name}</span>
                              </span>
                            ) : "Select app..."}

                            {/* {appSelected ? `${appSelected.platform} - ${appSelected.name}` : "Select app..."} */}
                            <ChevronsUpDownIcon className="opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          onOpenAutoFocus={(e) => e.preventDefault()}
                          className="p-0"
                          style={{ pointerEvents: "auto" }}
                        >
                          <Command filter={(value: string, search: string) => {
                            if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                            return 0;
                          }}>
                            <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search app..." />
                            <CommandList>
                              <CommandEmpty>No app found.</CommandEmpty>
                              <CommandGroup>
                                {filteredApps?.map((app) => (
                                  <CommandItem
                                    key={app.appCode}
                                    value={`${app.name}-${app.appCode}`}
                                    onSelect={handleAppSelect}
                                  >
                                    <div className="flex items-center gap-2">
                                      {app.platform === "iOS" ? (
                                        <AppleIcon size={18} />
                                      ) : app.platform === "Android" ? (
                                        <GoogleIcon size={18} />
                                      ) : null}
                                      <span>{app.name}</span>
                                    </div>
                                    <CheckIcon
                                      className={cn(
                                        "ml-auto",
                                        appSelected?.appCode === app.appCode
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>

                    </div>

                    <div className="">
                      <Popover open={openPageSelect} onOpenChange={setOpenPageSelect}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between truncate"
                          >
                            {pageSelected ? `${pageSelected.name}` : "Select page..."}
                            <ChevronsUpDownIcon className="opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          onOpenAutoFocus={(e) => e.preventDefault()}
                          className="p-0"
                          style={{ pointerEvents: "auto" }}
                        >
                          <Command>
                            <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search page..." />
                            <CommandList>
                              <CommandEmpty>No page found.</CommandEmpty>
                              <CommandGroup>
                                {filteredPages?.map((page) => (
                                  <CommandItem
                                    key={page.pageId}
                                    value={page.name}
                                    onSelect={handlePageSelect}
                                  >
                                    {page.name}
                                    <CheckIcon
                                      className={cn(
                                        "ml-auto",
                                        pageSelected?.pageId === page.pageId ? "opacity-100" : "opacity-0",
                                      )}
                                    />
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-4 w-24">
                        {/* <Label htmlFor="daily_budget">Budget ($) </Label>
                    <Input
                      className="w-30"
                      type="number"
                      id="daily_budget"
                      value={dailyBudget}
                      onChange={(e) => handleChangeCampaignBudget(e)}
                    /> */}
                        <InputGroup>
                          <InputGroupInput placeholder="Budget..." type="number"
                            id="daily_budget"
                            value={dailyBudget}
                            onChange={(e) => handleChangeCampaignBudget(e)} />
                          <InputGroupAddon>
                            $
                          </InputGroupAddon>
                        </InputGroup>

                      </div>
                      <div className="flex-1 items-center gap-4 w-full">
                        {/* <Label>Campaigns </Label> */}
                        <Select
                          value={totalCampaigns.toString()}
                          onValueChange={(value) => setTotalCampaigns(Number(value))}
                        >
                          <SelectTrigger id="image-count">
                            {totalCampaigns} Campaigns
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="3">3</SelectItem>
                            <SelectItem value="5">5</SelectItem>
                            <SelectItem value="10">10</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <div className="gap-4">
                        <Button variant="outline" type="button" onClick={() => setOpenSavedAudiencesSelect(true)} className="col-span-3 w-full text-left">
                          <div className="flex w-full items-center gap-2 truncate">
                            <SearchIcon className="h-4 w-4 text-gray-500" />
                            {savedAudiencesSelected.length > 0
                              ? `${savedAudiencesSelected.length} audiences selected`
                              : "Select saved audiences..."}
                          </div>
                          <ChevronsUpDownIcon className="opacity-50" />
                        </Button>

                        <CommandDialog open={openSavedAudiencesSelect} onOpenChange={setOpenSavedAudiencesSelect}>
                          <CommandInput placeholder="Filter ad accounts..." autoFocus={true} />
                          <CommandList>
                            <CommandEmpty>No saved audiences found.</CommandEmpty>
                            <CommandGroup>
                              {sortedSavedAudiences.map((audience) => (
                                <CommandItem
                                  key={`savedAudiences-${audience.id}`}
                                  value={`${audience.name}-${audience.id}`}
                                  onSelect={handleSavedAudiencesSelect}
                                  className="flex items-center justify-between"
                                  disabled={audience.valid === false}
                                >
                                  {audience.name}

                                  <span className="flex gap-2">
                                    {savedAudiencesSelected.filter(
                                      (item) => item.id === audience.id,
                                    ).length > 0 && <span>({savedAudiencesSelected.filter(
                                      (item) => item.name === audience.name,
                                    ).length})</span>}
                                    <span className="ml-2 flex items-center justify-end gap-1 flex-nowrap">
                                      {audience.valid === false && (
                                        <span className="text-red-500 text-xs italic ml-2 whitespace-nowrap">{audience.message}</span>
                                      )}
                                      {audience.active ? <span className="text-green-500">Active</span> : <span className="text-red-500">Inactive</span>}
                                    </span>
                                  </span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </CommandDialog>

                        {false && (<div className={cn(" mt-2 w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", savedAudiencesSelected.length == 0 && "hidden")}>
                          {savedAudiencesSelected.length > 0 && (
                            <>
                              {savedAudiencesSelected.map((item, indx) => (
                                <Badge key={`${item.id}-${indx}`} variant="secondary">
                                  {item.name}
                                  <button
                                    className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                                    onClick={() => handleRemoveSavedAudience(indx)}
                                  >
                                    <XIcon className="h-3 w-3" />
                                  </button>
                                </Badge>
                              ))}
                            </>
                          )}
                        </div>)}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="session-title" className="col-span-5">Selected Assets</Label>
                      <div className="grid grid-cols-5 gap-2 w-full">
                        {/* Upload Button */}
                        <div className={cn("col-span-1 aspect-square")}>
                          <Button
                            className={cn(
                              "flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-lg cursor-pointer transition-all duration-200 ease-in-out",
                              "border-primary/50 hover:bg-primary/5 hover:border-primary bg-muted/30"
                            )}
                            onClick={() => handleShowBrowser(true)}
                          >
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                              <PlusIcon className="w-8 h-8 text-primary" />
                            </div>

                          </Button>
                        </div>

                        {/* Uploaded Elements */}
                        {assetsSelected.slice(0, 8).map((asset) => (
                          <div key={asset.assetCode} className="group relative aspect-square bg-background rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition-all">
                            <img
                              src={asset.videoThumbnailPathFull ? asset.videoThumbnailPathFull : asset.thumbPathFull}
                              // src={asset.path ? generateBaseApiUrl() + "/v1/file?path=" + asset.path : asset.url}
                              alt={asset.assetName}
                              className="w-full h-full object-contain"
                            />
                            <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Button
                                variant="destructive"
                                size="icon"
                                className="h-6 w-6 rounded-full"
                                onClick={() => handleRemoveAsset(asset.assetCode)}
                              >
                                <Trash2Icon className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        {assetsSelected.length > 7 && (
                          <div className="group relative aspect-square bg-background rounded-lg border overflow-hidden shadow-sm hover:shadow-md transition-all flex items-center justify-center text-muted-foreground text-lg font-semibold">
                            +{assetsSelected.length - 8}
                          </div>
                        )}
                      </div>
                    </div>

                    <Tabs value={creatorMode} onValueChange={handleChangeCreatorMode} className="w-full mt-2">
                      <TabsList>
                        <TabsTrigger value="modeA">Mode A</TabsTrigger>
                        <TabsTrigger value="modeB">Mode B</TabsTrigger>
                      </TabsList>
                      <TabsContent value="modeA">
                        <div>
                          <Label htmlFor="instruction-prompt">Topic <span className="text-destructive">*</span></Label>
                          <Textarea
                            id="instruction-prompt"
                            value={promptInstruction}
                            onChange={(e) => {
                              setPromptInstruction(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            placeholder="Enter your detailed instructions here..."
                            className="h-22.5"
                          />
                        </div>



                        {/* <PromptForm
                      promptInstruction={promptInstruction}
                      setPromptInstruction={setPromptInstruction}
                      selectedTags={selectedTags}
                      availableTags={availableTags}
                      handleTagToggle={handleTagToggle}
                      handleClearAllTags={handleClearAllTags}
                      setHasUnsavedChanges={setHasUnsavedChanges}
                    /> */}
                      </TabsContent>
                      <TabsContent value="modeB">
                        <small>Mode B: To Be Updated</small>
                      </TabsContent>

                    </Tabs>
                  </div>
                </CollapsibleContent>
              </Collapsible>




              <div>
                {/* Chat Box Demo */}
                {chats.length > 0 && (
                  <div className="mt-6 border-t pt-4">
                    <h4 className="text-sm font-semibold mb-4">Chat History</h4>
                    <div className="max-h-60 overflow-y-auto mb-4">
                      <ChatBox messages={chats} />
                    </div>
                    <div className="flex gap-2">
                      <Textarea
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleChatKeyDown}
                        placeholder="Type your message..."
                        className="min-h-[60px] max-h-[120px] resize-none"
                      />
                      <Button
                        onClick={handleSendChat}
                        disabled={chatInput.trim() === ''}
                        size="icon"
                        className="h-[60px] w-[60px] shrink-0"
                      >
                        <SendIcon className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                {isLoadingBrainstorm && (
                  <div
                    className="absolute inset-0 rounded-md animate-rainbow-border"
                    style={{
                      background: 'linear-gradient(90deg, #FFB3BA, #FFDFBA, #FFFFBA, #BAFFC9, #BAE1FF, #E0BBE4, #FEC8D8, #FFB3BA)',
                      backgroundSize: '400% 400%',
                      animation: 'rainbow-move 2s linear infinite',
                    }}
                  />
                )}
                <div className="flex flex-col gap-1 items-center">
                  {1 == 1 && <Button
                    onClick={handleGenerate}
                    disabled={isLoadingBrainstorm || !allowGenerate()}
                    className={cn(
                      'relative',
                      isLoadingBrainstorm && 'm-0.5'
                    )}
                  >
                    {isLoadingBrainstorm ? (
                      <Loader2Icon className="w-3 h-3 animate-spin" />
                    ) : (
                      <SparklesIcon className="w-4 h-4" />
                    )}
                    Generate FB Campaigns
                  </Button>}
                  <span className="text-xs text-muted-foreground">
                    Estimate time 30-90 seconds
                  </span>
                </div>
              </div>

              {/* Chat Box  */}
              {false && chats.length > 0 && (
                <div className="flex-1 flex flex-col border-t pt-2">
                  <h4 className="text-sm font-semibold mb-4">Chat History</h4>
                  <div className="flex-1 max-h-90 overflow-y-auto mb-4">
                    <ChatBox messages={chats} />
                  </div>
                  <div className="flex gap-2">
                    <Textarea
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={handleChatKeyDown}
                      placeholder="Type your message..."
                      className="min-h-15 max-h-30 resize-none"
                    />
                    <Button
                      onClick={handleSendChat}
                      disabled={chatInput.trim() === ''}
                      size="icon"
                      className="h-15 w-15 shrink-0"
                    >
                      <SendIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}



            </div>
          </div>


          {/* Second Column - Gallery */}
          <div className="border rounded-lg col-span-3 bg-white dark:bg-white/10 shadow-sm flex flex-col items-between">
            <div className="p-4 border-b">
              <div className="flex items-center gap-2">
                <DatabaseIcon className="w-4 h-4" />
                <h3 className="font-semibold">Preview</h3>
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


                  {/* <Badge variant="secondary">
                    {totalSelectedImages} selected
                  </Badge> */}
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Preview generated campaigns and strategies here.
              </p>
            </div>

            <div className="p-4 h-[400px] grow overflow-auto ">

              {/* Campaigns */}
              {isLoadingBrainstorm && (
                <div className="flex items-center justify-center py-10 text-muted-foreground text-center animate-in fade-in zoom-in duration-300">
                  <AILoadingMessagesGenerate />
                </div>
              )}
              {creatorMode == 'modeA' && campaigns.length === 0 && !isLoadingGenerateAll && (
                <div className="flex items-center justify-center h-full text-muted-foreground text-center">
                  <p>No campaign generated yet<br />Click &quot;Generate&quot; to start</p>
                </div>
              )}

              {/* {campaigns.length > 0 && (
                <CampaignsPreview campaigns={campaigns} />
              )} */}
              <CampaignsPreview campaigns={campaigns} assetsSelected={assetsSelected} />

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


              {/* Campaigns */}
              {isLoadingBrainstorm && (
                <div className="flex items-center justify-center py-10 text-muted-foreground text-center animate-in fade-in zoom-in duration-300">
                  <AILoadingMessagesGenerate />
                </div>
              )}
              {/* {creatorMode == 'modeA' && campaigns.length === 0 && !isLoadingGenerateAll && (
                <div className="flex items-center justify-center h-full text-muted-foreground text-center">
                  <p>No campaign generated yet<br />Click &quot;Generate&quot; to start</p>
                </div>
              )}

              {/* {campaigns.length > 0 && (
                <CampaignsPreview campaigns={campaigns} />
              )} */}
              <CampaignsPreview campaigns={campaigns} assetsSelected={assetsSelected} />

            </div>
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

      <AssetBrowser
        open={openAssetBrowser}
        setOpen={handleShowBrowser}
        defaultAssetsSelected={assetsSelected}
        handleAddAds={handleAddAssets}
        handleAddAd={handleAddAd}
      // defaultAssetsSelected={defaultAssetsSelected}
      />
    </>
  );
}
