// Types for our components
export interface UploadedElement {
  id: string;
  url: string;
  name: string;
  file?: File;
  base64?: string;
  isUploading?: boolean;
  fileCode?: string;
  path?: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  // file_path_full?: string;

  filePathFull?: string;
  // thumb_path_full?: string;
  thumbPathFull?: string;
  fileCode?: string;
  name?: string;
  selected?: boolean;
  isLoading?: boolean;
  prompt?: string;
  // Asset
  assetCode?: string;
  status?: string;
}

// Options interface for project configuration
export interface ProjectOptions {
  referenceExtractCanvasLayout: boolean;
}

export interface ProjectSaveData {
  uploadedElements: UploadedElement[];
  uploadedIdentityElements?: UploadedElement[];
  promptGallery: GalleryImage[];
  promptInstruction: string;
  creatorMode?: string;
  gameInfo?: GameInfo;
  sessionTitle: string;
  userTextInput: string;
  selectedTags: string[];
  aspectRatios: string[];
  options: ProjectOptions;
  typeStyles: "random" | "combo";
  creativeTrees: CreativeNode[][];
  brainstorms: BrainstormNode[][];
  version: string;
  savedAt: string;
}

export interface CreativeNode {
  id: string;
  title: string; // The criteria name or strategy title
  description?: string;
  type: "node" | "leaf";
  children?: CreativeNode[]; // Recursive children

  // Leaf specific properties
  visualPrompt?: string;
  recommendedText?: string;
  // generatedImages?: string[];
  generatedImage?: string;
  generatedImageFull?: string;
  fileCode?: string;
  status?: "waiting" | "pending" | "loading" | "success" | "failed" | "cooldown";
  retryCount?: number; // Track number of retries for rate limiting
  selected: boolean;
  assetCode?: string;
}
export interface BrainstormNode {
  id: string;
  title: string; // The criteria name or strategy title
  description?: string;
  type: "node" | "leaf";
  children?: BrainstormNode[]; // Recursive children

  // Leaf specific properties
  visualPrompt?: string;
  recommendedText?: string;
  // generatedImages?: string[];
  generatedImage?: string;
  generatedImageFull?: string;
  fileCode?: string;
  status?: "waiting" | "pending" | "loading" | "success" | "failed" | "cooldown";
  retryCount?: number; // Track number of retries for rate limiting
  selected: boolean;
  assetCode?: string;
}
export interface GameInfo {
  introduction: string;
  interest: string;
  location: string;
  gameId: string;
}

export interface RefinementSuggestion {
  prompt: string;
  reason: string;
}
