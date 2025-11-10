"use client";
import { useEffect, useState, Suspense, useRef, useCallback } from "react";
import { Stage, Layer, Image as KonvaImage, Transformer } from 'react-konva';
import useImage from 'use-image';

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { EyeIcon, PlusIcon, XIcon, Loader2Icon, CheckCircle2Icon, SlashIcon, EditIcon, LightbulbIcon, SettingsIcon, DatabaseIcon, Trash2Icon, ImageIcon, SparklesIcon } from "lucide-react"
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

import { useKeys } from "@/providers/keys-provider";
import { AssetConfig, CampaignConfig, DataConfigCreatorAdset, QueueGroupConfig } from "@/lib/types";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { createHash } from 'crypto';

// Types for our components
interface CanvasImage {
  id: string;
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
  selected: boolean;
}

interface GalleryImage {
  id: string;
  url: string;
  name: string;
  selected: boolean;
}

// Konva Image Component
const KonvaImageComponent = ({ image, onSelect, onChange, onDelete }: {
  image: CanvasImage;
  onSelect: (id: string) => void;
  onChange: (id: string, attrs: Partial<CanvasImage>) => void;
  onDelete: (id: string) => void;
}) => {
  const [img] = useImage(image.url);
  const imgRef = useRef<any>(null);
  const trRef = useRef<any>(null);

  useEffect(() => {
    if (image.selected && imgRef.current && trRef.current) {
      trRef.current.nodes([imgRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [image.selected]);

  const handleTransformEnd = () => {
    const node = imgRef.current;
    if (!node) return;

    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    onChange(image.id, {
      x: node.x(),
      y: node.y(),
      width: Math.max(5, node.width() * scaleX),
      height: Math.max(5, node.height() * scaleY),
    });

    // Reset scale
    node.scaleX(1);
    node.scaleY(1);
  };

  const handleDragEnd = (e: any) => {
    onChange(image.id, {
      x: e.target.x(),
      y: e.target.y(),
    });
  };

  const handleDoubleClick = () => {
    if (window.confirm('Delete this image?')) {
      onDelete(image.id);
    }
  };

  return (
    <>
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
      {image.selected && (
        <Transformer
          ref={trRef}
          flipEnabled={false}
          boundBoxFunc={(oldBox, newBox) => {
            if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
              return oldBox;
            }
            return newBox;
          }}
        />
      )}
    </>
  );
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

  // Canvas state
  const [canvasImages, setCanvasImages] = useState<CanvasImage[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Instruction state
  const [instructionPrompt, setInstructionPrompt] = useState<string>('');

  // Gallery state
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([
    {
      id: '1',
      url: 'https://picsum.photos/200/200?random=1',
      name: 'Sample Image 1',
      selected: false
    },
    {
      id: '2',
      url: 'https://picsum.photos/200/200?random=2',
      name: 'Sample Image 2',
      selected: false
    },
    {
      id: '3',
      url: 'https://picsum.photos/200/200?random=3',
      name: 'Sample Image 3',
      selected: false
    },
    {
      id: '4',
      url: 'https://picsum.photos/200/200?random=4',
      name: 'Sample Image 4',
      selected: false
    },
    {
      id: '5',
      url: 'https://picsum.photos/200/200?random=5',
      name: 'Sample Image 5',
      selected: false
    },
    {
      id: '6',
      url: 'https://picsum.photos/200/200?random=6',
      name: 'Sample Image 6',
      selected: false
    },
    {
      id: '7',
      url: 'https://picsum.photos/200/200?random=7',
      name: 'Sample Image 7',
      selected: false
    },
    {
      id: '8',
      url: 'https://picsum.photos/200/200?random=8',
      name: 'Sample Image 8',
      selected: false
    },
    {
      id: '9',
      url: 'https://picsum.photos/200/200?random=9',
      name: 'Sample Image 9',
      selected: false
    },
    {
      id: '10',
      url: 'https://picsum.photos/200/200?random=10',
      name: 'Sample Image 10',
      selected: false
    },
    {
      id: '11',
      url: 'https://picsum.photos/200/200?random=11',
      name: 'Sample Image 11',
      selected: false
    },
    {
      id: '12',
      url: 'https://picsum.photos/200/200?random=12',
      name: 'Sample Image 12',
      selected: false
    },
    {
      id: '13',
      url: 'https://picsum.photos/200/200?random=13',
      name: 'Sample Image 13',
      selected: false
    },
    {
      id: '14',
      url: 'https://picsum.photos/200/200?random=14',
      name: 'Sample Image 14',
      selected: false
    },
    {
      id: '15',
      url: 'https://picsum.photos/200/200?random=15',
      name: 'Sample Image 15',
      selected: false
    },
    {
      id: '16',
      url: 'https://picsum.photos/200/200?random=16',
      name: 'Sample Image 16',
      selected: false
    },
    {
      id: '17',
      url: 'https://picsum.photos/200/200?random=17',
      name: 'Sample Image 17',
      selected: false
    },
    {
      id: '18',
      url: 'https://picsum.photos/200/200?random=18',
      name: 'Sample Image 18',
      selected: false
    },
    {
      id: '19',
      url: 'https://picsum.photos/200/200?random=19',
      name: 'Sample Image 19',
      selected: false
    },
    {
      id: '20',
      url: 'https://picsum.photos/200/200?random=20',
      name: 'Sample Image 20',
      selected: false
    }
  ]);

  // Float prompt state
  const [isFloatPromptVisible, setIsFloatPromptVisible] = useState(false);
  const [generatePrompt, setGeneratePrompt] = useState<string>('');

  // User text input state
  const [userTextInput, setUserTextInput] = useState<string>('');

  // Sync state with URL on external changes
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const { keys, setKeys } = useKeys();
  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      canvasImages.forEach(image => {
        if (image.url.startsWith('blob:')) {
          URL.revokeObjectURL(image.url);
        }
      });
    };
  }, [canvasImages]);

  // Canvas handlers
  const handleCanvasImageSelect = (id: string) => {
    setCanvasImages(prev =>
      prev.map(img => ({
        ...img,
        selected: img.id === id
      }))
    );
    setSelectedImageId(id);
  };

  const handleCanvasImageChange = (id: string, attrs: Partial<CanvasImage>) => {
    setCanvasImages(prev =>
      prev.map(img =>
        img.id === id ? { ...img, ...attrs } : img
      )
    );
  };

  const handleCanvasImageDelete = (id: string) => {
    // Clean up object URL if it's a blob URL
    const imageToDelete = canvasImages.find(img => img.id === id);
    if (imageToDelete && imageToDelete.url.startsWith('blob:')) {
      URL.revokeObjectURL(imageToDelete.url);
    }

    setCanvasImages(prev => prev.filter(img => img.id !== id));
    if (selectedImageId === id) {
      setSelectedImageId(null);
    }
  };

  const handleStageClick = (e: any) => {
    if (e.target === e.target.getStage()) {
      setCanvasImages(prev =>
        prev.map(img => ({ ...img, selected: false }))
      );
      setSelectedImageId(null);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    // Handle files dropped from Finder/Explorer
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file, index) => {
        // Check if the file is an image
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not a valid image file`);
          return;
        }

        // Check file size (optional - limit to 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
          toast.error(`${file.name} is too large. Please use files under 10MB.`);
          return;
        }

        // Create object URL for the file
        const imageUrl = URL.createObjectURL(file);

        const newImage: CanvasImage = {
          id: `canvas-${Date.now()}-${index}`,
          url: imageUrl,
          x: Math.random() * 200 + (index * 20), // Offset multiple files
          y: Math.random() * 200 + (index * 20),
          width: 150,
          height: 150,
          selected: false
        };

        setCanvasImages(prev => [...prev, newImage]);
        toast.success(`${file.name} added to canvas`);
      });
      return;
    }

    // Handle images dragged from gallery (existing functionality)
    const imageUrl = e.dataTransfer.getData('text/plain');
    if (imageUrl) {
      const newImage: CanvasImage = {
        id: `canvas-${Date.now()}`,
        url: imageUrl,
        x: Math.random() * 200,
        y: Math.random() * 200,
        width: 150,
        height: 150,
        selected: false
      };

      setCanvasImages(prev => [...prev, newImage]);
      toast.success('Image added to canvas');
    }
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Only set drag over to false if we're leaving the canvas container
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;

    if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
      setIsDragOver(false);
    }
  };

  // Gallery handlers
  const handleGalleryImageSelect = (id: string) => {
    setGalleryImages(prev =>
      prev.map(img =>
        img.id === id ? { ...img, selected: !img.selected } : img
      )
    );
  };

  const handleGalleryImageDragStart = (e: React.DragEvent, imageUrl: string) => {
    e.dataTransfer.setData('text/plain', imageUrl);
  };

  // Get selected images
  const selectedImages = galleryImages.filter(img => img.selected);

  // Instruction handlers
  const handleSaveInstruction = () => {
    toast.success('Instruction saved successfully!');
    console.log('Saved instruction:', instructionPrompt);
  };

  // Generate handlers
  const handleGenerate = () => {
    console.log('Generate with prompt:', generatePrompt);
    console.log('User text input:', userTextInput);
    console.log('Selected images:', selectedImages);
    console.log('Canvas images:', canvasImages);
    console.log('Instruction:', instructionPrompt);

    toast.success('Generation started!');
    setIsFloatPromptVisible(false);
    setGeneratePrompt('');
  };

  if (!inited) return null;

  const isLoading = false;

  return (
    <>
      {isLoading ? (
        <></>
      ) : (
        <>
          <div className="flex flex-col h-full">
            <Header />

            {/* Main 3-column layout */}
            <div className="flex-1 grid grid-cols-5 gap-4 p-4 min-h-0">
              {/* First Column - Canvas */}
              <div className="border rounded-lg bg-white shadow-sm col-span-2">
                <div className="p-4 border-b">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    <h3 className="font-semibold">Canvas Editor</h3>
                    <Badge variant="secondary" className="ml-auto">
                      {canvasImages.length} images
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Drag images from gallery or drop files from Finder
                  </p>
                </div>

                <div className="p-4 flex flex-col gap-4 items-center overflow-auto">
                  <div
                    className={cn(
                      "h-[500px] w-[500px] border-2 border-dashed rounded-lg relative transition-all duration-200",
                      isDragOver
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-300 bg-gray-50"
                    )}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                  >
                    <Stage
                      width={500}
                      height={500}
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
                  <div className="w-full border rounded-lg bg-white shadow-sm mt-3">
                    <div className="p-4 border-b">
                      <div className="flex items-center gap-2">
                        <EditIcon className="w-4 h-4" />
                        <h3 className="font-semibold">Instruction Prompt of this project</h3>
                      </div>
                    </div>

                    <div className="p-4 flex flex-col ">
                      <div className="flex-1 flex flex-col gap-4">
                        <div className="flex-1">
                          <Textarea
                            id="instruction-prompt"
                            value={instructionPrompt}
                            onChange={(e) => setInstructionPrompt(e.target.value)}
                            placeholder="Enter your detailed instructions here..."
                            className="h-full min-h-[150px]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>


              {/* Third Column - Gallery */}
              <div className="border rounded-lg col-span-3 bg-white shadow-sm flex flex-col items-between">
                <div className="p-4 border-b">
                  <div className="flex items-center gap-2">
                    <DatabaseIcon className="w-4 h-4" />
                    <h3 className="font-semibold">Image Variations</h3>
                    <Badge variant="secondary" className="ml-auto">
                      {selectedImages.length} selected
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Select images to next step generation
                  </p>
                </div>

                <div className="p-4 hX-[calc(100%-573px)] h-[600px] overflow-auto ">
                  <div className="flex flex-wrap gap-3 justify-between w-full">
                    {galleryImages.map((image) => (
                      <div
                        key={image.id}
                        className={cn(
                          "relative group cursor-pointer border-2 rounded-lg overflow-hidden transition-all",
                          image.selected ? "border-blue-500 ring-2 ring-blue-200" : "border-gray-200 hover:border-gray-300"
                        )}
                        onClick={() => handleGalleryImageSelect(image.id)}
                      >
                        <div
                          draggable
                          onDragStart={(e) => handleGalleryImageDragStart(e, image.url)}
                          className="relative w-[150px] h-[150px]"
                        >
                          <img
                            src={image.url}
                            alt={image.name}
                            className="w-full h-full object-cover"
                            draggable={false}
                          />

                          {image.selected && (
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

            {/* User Text Input and Generate Button */}
            <div className="p-4 border-t bg-gray-50">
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
                <Button
                  onClick={() => setIsFloatPromptVisible(true)}
                  size="lg"
                  disabled={selectedImages.length === 0 && canvasImages.length === 0}
                  className="shrink-0"
                >
                  <SparklesIcon className="w-4 h-4 mr-2" />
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
        </>
      )}
    </>
  );
}
