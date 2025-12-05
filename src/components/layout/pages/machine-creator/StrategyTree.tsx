
import React, { useState, useRef, useEffect, memo, useMemo, useCallback } from 'react';
import { CreativeNode, RefinementSuggestion, GalleryImage } from './types';
// import { suggestRefinements } from '../services/geminiService';
import { DownloadIcon, RefreshCwIcon, ChevronRightIcon, FrameIcon, PlusIcon, XIcon, HourglassIcon, Loader2Icon, AlertCircleIcon, SparklesIcon, FanIcon, Maximize2Icon } from 'lucide-react';
import image from 'next/image';
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import { cn } from '@/lib/utils';


interface StrategyTreeProps {
  roots: CreativeNode[];
  onNodeUpdate: (nodeId: string, newData: Partial<CreativeNode>) => void;
  overlayFrame?: string;
  frameLibrary?: string[];
  onAddToLibrary?: (frame: string) => void;
  onSelectFrame?: (frame: string | undefined) => void;
  isSelectionMode: boolean;
}

const ImagePreviewModal = memo<{ imageUrl: string; overlayFrame?: string; onClose: () => void }>(({ imageUrl, overlayFrame, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-4 animate-in fade-in duration-200" onClick={onClose}>
      <button
        onClick={onClose}
        className="absolute top-6 right-6 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 p-3 rounded-full transition-all z-50"
      >
        <XIcon size={24} />
      </button>

      <div className="relative max-w-5xl w-full max-h-[85vh] flex justify-center items-center" onClick={e => e.stopPropagation()}>
        <div className="relative inline-block shadow-2xl shadow-black/50 rounded-lg overflow-hidden bg-slate-900">
          <img src={imageUrl} alt="Full Preview" className="max-h-[85vh] w-auto object-contain block" />
          {overlayFrame && (
            <img
              src={overlayFrame}
              alt="Overlay"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none opacity-90"
            />
          )}
        </div>
      </div>
    </div>
  );
});

ImagePreviewModal.displayName = 'ImagePreviewModal';

const ResultCard = memo<{
  node: CreativeNode;
  overlayFrame?: string;
  onUpdate: (data: Partial<CreativeNode>) => void;
  onPreview: (img: string) => void;
  isSelectionMode: boolean;
}>(({ node, overlayFrame, onUpdate, onPreview, isSelectionMode }) => {
  const [refining, setRefining] = useState(false);
  const [suggestions, setSuggestions] = useState<RefinementSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  /* export interface GalleryImage {
  id: string;
  url: string;
  file_path_full?: string;
  thumb_path_full?: string;
  name?: string;
  selected?: boolean;
  isLoading?: boolean;
  prompt?: string;
} */
  const galleryImage = useMemo<GalleryImage>(() => ({
    id: node.id,
    url: node.generatedImage || '',
    thumb_path_full: node.generatedImage || '',
    name: node.title,
    selected: node.selected || false,
  }), [node]);

  const handleRefine = useCallback(async () => {
    if (!node.visualPrompt) return;
    setRefining(true);
    setShowSuggestions(true);
    // const ideas = await suggestRefinements(node.visualPrompt);
    // setSuggestions(ideas);
    setRefining(false);
  }, [node.visualPrompt]);

  const handleDownload = useCallback(async (e: React.MouseEvent<HTMLButtonElement>, imageUrl: string) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      // Create canvas for composite
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Load Generated Image
      const bgImg = new Image();
      bgImg.crossOrigin = "anonymous";
      bgImg.src = imageUrl;
      await new Promise(r => bgImg.onload = r);

      // Set canvas to image size
      canvas.width = bgImg.width;
      canvas.height = bgImg.height;

      // Draw base
      ctx.drawImage(bgImg, 0, 0);

      // Draw Overlay if exists (Top Left, No Scale)
      if (overlayFrame) {
        const overlay = new Image();
        overlay.crossOrigin = "anonymous";
        overlay.src = overlayFrame;
        await new Promise(r => overlay.onload = r);

        // Draw at 0,0 natural size
        ctx.drawImage(overlay, 0, 0);
      }

      // Download as JPG
      const link = document.createElement('a');
      link.download = `image-${node.id}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.80);
      link.click();
    } catch (e) {
      console.error("Download error", e);
      // Fallback to direct download
      const link = document.createElement('a');
      link.download = `image-${node.id}.jpg`;
      link.href = imageUrl;
      link.click();
    }
  }, [node.id, overlayFrame]);

  // Initialize and manage Fancybox
  useEffect(() => {

    // Destroy any existing Fancybox instance
    Fancybox.destroy();

    setTimeout(() => {
      const fancyboxElements = document.querySelectorAll('[data-fancybox="gallery"]');
      // console.log('🔍 Found', fancyboxElements.length, 'elements with data-fancybox="gallery"');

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
  }, [node]);  // Cleanup object URLs on unmount only

  return (
    <div className="rounded-xlX borderX border-slate-300 overflow-hidden flex flex-col h-full shadow-smX hover:shadow-mdX transition-shadow">
      {/* <div className="p-3 border-b border-slate-300">
        <h4 className="font-bold text-brand-200 mb-1 text-sm truncate">{node.title}</h4>
        <p className="text-xs line-clamp-1">{node.description}</p>
      </div> */}

      <div className="p-1 space-y-2 flex-1">
        <div className="grid grid-cols-1 gap-2">
          {/* WAITING STATE */}
          {node.status === 'waiting' && (
            <div className="aspect-square bg-slate-900/50 rounded-lg flex flex-col items-center justify-center text-slate-500 border border-slate-700 border-dashed col-span-2">
              <HourglassIcon className="animate-pulse mb-2 text-brand-500/50" size={24} />
              <span className="text-xs font-medium">Queue...</span>
            </div>
          )}

          {/* LOADING STATE */}
          {node.status === 'loading' && (
            <div className="aspect-square rounded-lg flex flex-col items-center justify-center text-brand-400 col-span-2 relative overflow-hidden">
              <div className="absolute inset-0 rounded-lg" style={{
                background: 'linear-gradient(90deg, #FFB3BA, #FFDFBA, #FFFFBA, #BAFFC9, #BAE1FF, #E0BBE4, #FEC8D8, #FFB3BA)',
                backgroundSize: '400% 400%',
                animation: 'rainbow-move 3s linear infinite',
              }} />
              <div className="absolute inset-[3px] bg-white dark:bg-slate-900 rounded-md flex flex-col items-center justify-center">
                <Loader2Icon className="animate-spin mb-2" size={24} />
                <span className="text-xs font-medium">Generate...</span>
              </div>
            </div>
          )}

          {/* COOLDOWN STATE */}
          {node.status === 'cooldown' && (
            <div className="aspect-square rounded-lg flex flex-col items-center justify-center text-amber-400 border border-amber-700/50 col-span-2">
              <FanIcon className="animate-spin mb-2 duration-1000" size={24} />
              <span className="text-xs font-medium text-center">API Limit. Wait 60s...</span>
              {node.retryCount ? <span className="text-[10px] opacity-70">Retry {node.retryCount}/3</span> : null}
            </div>
          )}

          {/* FAILED STATE */}
          {node.status === 'failed' && (
            <div className="aspect-square bg-red-900/20 rounded-lg flex flex-col items-center justify-center text-red-400 border border-red-900/50 gap-2 col-span-2">
              <AlertCircleIcon size={20} className="mb-1" />
              <span className="text-xs text-center px-1">{node.retryCount && node.retryCount >= 3 ? 'Out of retries' : 'Error'}</span>
              <button
                onClick={() => onUpdate({ status: 'waiting', retryCount: 0 })}
                className="px-3 py-1.5 bg-red-800/50 hover:bg-red-700 rounded text-xs text-white flex items-center gap-1 transition-colors"
              >
                <RefreshCwIcon size={12} /> Retry
              </button>
            </div>
          )}

          {/* SUCCESS STATE */}
          {node.status === 'success' && node.generatedImage && (
            <div className="relative group col-span-1">
              {/* {node.id} */}
              {/* {node.selected ? 'Selected' : 'Not Selected'} */}
              <div className={cn("cursor-pointer aspect-square rounded-lg overflow-hidden relative bg-gray-100 shadow-sm border border-slate-700/30",
                isSelectionMode && node.selected
                  ? "border-blue-500 ring-3 ring-blue-300"
                  : "border-gray-200 ring-3 ring-white hover:border-gray-300 dark:border-gray-200/30"
              )}
                onClick={(e) => {
                  if (!isSelectionMode) {
                    // Prevent the click from interfering with Fancybox
                    e.stopPropagation();
                    return;
                  }
                  onUpdate({ selected: !node.selected })
                }}
              >
                {/* Hover Actions Overlay */}
                {!isSelectionMode && <div className="z-99 absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2"

                >
                  <button
                    // onClick={() => onPreview(img)}
                    className="bg-white text-slate-900 p-2 rounded-full hover:bg-brand-400 transition-colors shadow-lg scale-95 hover:scale-105"
                    {
                    ...{
                      'data-fancybox': 'gallery',
                      'data-src': node.generatedImageFull || node.generatedImage,
                      'data-caption': 'Image preview'
                    }}
                  >
                    <Maximize2Icon size={16} />
                  </button>
                  <button
                    onClick={(e) => handleDownload(e, node.generatedImageFull || '')}
                    className="bg-white z-99 text-slate-900 p-2 rounded-full hover:bg-brand-400 transition-colors shadow-lg scale-95 hover:scale-105"
                    title="Tải về"
                  >
                    <DownloadIcon size={16} />
                  </button>
                </div>}
                {node.assetCode && <div className="absolute top-2 right-2 text-white bg-black bg-opacity-50 px-2 py-1 rounded text-xs">Media</div>}
                {/* Generated Image */}
                <img src={node.generatedImage} alt="Generated" className="w-full h-full object-cover"
                  {...(!isSelectionMode && {
                    'data-fancybox': 'gallery',
                    'data-src': node.generatedImageFull || node.generatedImage,
                    'data-caption': 'Image preview'
                  })}
                />

                {/* Overlay Preview (Absolute Top-Left, No Scale) */}
                {overlayFrame && (
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <img
                      src={overlayFrame}
                      alt="overlay"
                      className="absolute top-0 left-0 max-w-none max-h-none opacity-80"
                    />
                  </div>
                )}
              </div>


            </div>
          )}
        </div>

        {/* Text Content */}
        {false && node.recommendedText && (
          <div className="p-2 rounded border border-slate-700/50">
            {/* <p className="text-[10px] text-slate-500 mb-0.5 uppercase font-semibold">Headline</p> */}
            <p className="text-xs  italic leading-relaxed line-clamp-3">{node.recommendedText}</p>
          </div>
        )}
      </div>

      {/* Actions Footer */}
      <div className="p-1 border-t border-slate-300 hidden">
        <button
          onClick={handleRefine}
          disabled={refining || node.status !== 'success'}
          className="w-full py-1.5 text-xs flex items-center justify-center gap-1.5 text-brand-300  rounded transition-colors disabled:opacity-50"
        >
          {refining ? <Loader2Icon className="animate-spin" size={12} /> : <SparklesIcon size={12} />}
          Create Variants
        </button>
      </div>

      {/* Suggestions Panel */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="p-3 bg-slate-900 border-t border-slate-700 animate-in slide-in-from-bottom-2 absolute bottom-0 left-0 right-0 z-10 shadow-2xl">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-brand-400">Gợi ý</span>
            <button onClick={() => setShowSuggestions(false)}><XIcon size={14} /></button>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
            {suggestions.map((s, i) => (
              <div key={i} className="text-xs bg-slate-800 p-2 rounded border border-slate-700">
                <span className="font-bold text-white block mb-0.5">{s.reason}</span>
                <span className="text-slate-400">{s.prompt}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

ResultCard.displayName = 'ResultCard';

// Recursive Tree Renderer
const TreeNodeRenderer = memo<{
  node: CreativeNode;
  level: number;
  onUpdate: (data: Partial<CreativeNode>) => void;
  overlayFrame?: string;
  onPreview: (img: string) => void;
  isSelectionMode: boolean;
}>(({ node, level, onUpdate, overlayFrame, onPreview, isSelectionMode }) => {
  const isLeaf = useMemo(() => node.type === 'leaf', [node.type]);

  // Memoize the onUpdate callback to prevent re-renders
  const handleUpdate = useCallback((data: Partial<CreativeNode>) => {
    onUpdate(data);
  }, [onUpdate]);

  return (
    <div className="flex flex-col">
      {/* Node Header (Branch) */}
      {!isLeaf && level === 0 && (
        <div className={`
          mb-1 relative pl-4 border-l-2 border-slate-700
          ${level === 0 ? 'border-brand-500' : ''}
        `}>
          <h3 className={`font-bold  mb-1 flex items-center gap-2 ${level === 0 ? 'text-lg' : 'text-sm'}`}>
            {/* {level > 0 && <ChevronRightIcon size={14} className="text-slate-500" />} */}
            {node.title}
          </h3>
          {/* <p className="text-xs  line-clamp-1">{node.description}</p> */}
        </div>
      )}

      {/* Children Container */}
      <div className={`
        ${isLeaf ? 'w-full' : 'pl-2 space-y-2'}
      `}>
        {isLeaf ? (
          <ResultCard node={node} overlayFrame={overlayFrame} onUpdate={handleUpdate} onPreview={onPreview} isSelectionMode={isSelectionMode} />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {/* If next level is leaf, use Grid Layout */}
            {node.children?.[0]?.type === 'leaf' ? (
              /* MODIFIED GRID: Reduced columns to make items 1.5x larger */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {node.children.map((child) => {
                  // Create stable reference for child update handler
                  const childUpdateHandler = (d: Partial<CreativeNode>) => onUpdate({ ...d, id: child.id });
                  return (
                    <TreeNodeRenderer
                      key={child.id}
                      node={child}
                      level={level + 1}
                      onUpdate={childUpdateHandler}
                      overlayFrame={overlayFrame}
                      onPreview={onPreview}
                      isSelectionMode={isSelectionMode}
                    />
                  );
                })}
              </div>
            ) : (
              node.children?.map((child) => (
                <TreeNodeRenderer
                  key={child.id}
                  node={child}
                  level={level + 1}
                  onUpdate={onUpdate}
                  overlayFrame={overlayFrame}
                  onPreview={onPreview}
                  isSelectionMode={isSelectionMode}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
});

TreeNodeRenderer.displayName = 'TreeNodeRenderer';

// Wrapper component to memoize child node updates
const MemoizedChildNode = memo<{
  child: CreativeNode;
  level: number;
  onUpdate: (data: Partial<CreativeNode>) => void;
  overlayFrame?: string;
  onPreview: (img: string) => void;
  isSelectionMode: boolean;
}>(({ child, level, onUpdate, overlayFrame, onPreview, isSelectionMode }) => {
  const handleChildUpdate = useCallback((d: Partial<CreativeNode>) => {
    onUpdate({ ...d, id: child.id });
  }, [onUpdate, child.id]);

  return (
    <TreeNodeRenderer
      node={child}
      level={level}
      onUpdate={handleChildUpdate}
      overlayFrame={overlayFrame}
      onPreview={onPreview}
      isSelectionMode={isSelectionMode}
    />
  );
});

MemoizedChildNode.displayName = 'MemoizedChildNode';

const StrategyTree = memo<StrategyTreeProps>(({
  roots,
  onNodeUpdate,
  overlayFrame,
  frameLibrary,
  onAddToLibrary,
  onSelectFrame,
  isSelectionMode
}) => {
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          onAddToLibrary?.(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  }, [onAddToLibrary]);

  const handlePreviewClose = useCallback(() => setPreviewImage(null), []);

  const handlePreview = useCallback((img: string) => setPreviewImage(img), []);

  const handleNodeUpdate = useCallback((id: string, data: Partial<CreativeNode>) => {
    onNodeUpdate(id, data);
  }, [onNodeUpdate]);

  return (
    <div className="w-full">
      {/* Tree Visualization */}
      <div className="space-y-4">
        {roots.map(root => (
          <div key={root.id} className="">
            <TreeNodeRenderer
              node={root}
              level={0}
              onUpdate={(data) => handleNodeUpdate(data.id || '', data)}
              overlayFrame={overlayFrame}
              onPreview={handlePreview}
              isSelectionMode={isSelectionMode}
            />
          </div>
        ))}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <ImagePreviewModal
          imageUrl={previewImage}
          overlayFrame={overlayFrame}
          onClose={handlePreviewClose}
        />
      )}
    </div>
  );
});

StrategyTree.displayName = 'StrategyTree';

export default StrategyTree;
