"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";

interface ImageEditorProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    imageFile: File | null;
    onCropComplete: (croppedFiles: File[]) => void;
}

interface CropArea {
    x: number;
    y: number;
    width: number;
    height: number;
}

const ASPECT_RATIOS = [
    { ratio: 1.91, name: "1.91:1", width: 1.91, height: 1, minWidth: 600, minHeight: 314 },
    { ratio: 1, name: "1:1", width: 1, height: 1, minWidth: 200, minHeight: 200 },
    { ratio: 0.8, name: "4:5", width: 4, height: 5, minWidth: 320, minHeight: 400 }
];

export const ImageEditor: React.FC<ImageEditorProps> = ({
    open,
    onOpenChange,
    imageFile,
    onCropComplete
}) => {
    // Get minimum dimensions for current selected ratio
    const getMinDimensions = () => {
        const currentRatio = ASPECT_RATIOS.find(r => r.ratio === selectedRatio);
        return currentRatio ? { minWidth: currentRatio.minWidth, minHeight: currentRatio.minHeight } : { minWidth: 200, minHeight: 200 };
    };
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement | null>(null);
    const [selectedRatio, setSelectedRatio] = useState<number>(1.91);
    const [selectedRatios, setSelectedRatios] = useState<number[]>([1.91]);
    const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: 0, height: 0 });
    const [cropAreasByRatio, setCropAreasByRatio] = useState<Record<number, CropArea>>({});
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [dragType, setDragType] = useState<'move' | 'resize' | null>(null);
    const [resizeHandle, setResizeHandle] = useState<string | null>(null);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageScale, setImageScale] = useState(1);
    const [imageOffset, setImageOffset] = useState({ x: 0, y: 0 });
    const [compressionQuality, setCompressionQuality] = useState(0.85);
    const [isCropping, setIsCropping] = useState(false);

    // Load image when component mounts or imageFile changes
    useEffect(() => {
        if (imageFile && open) {
            const img = new Image();
            img.onload = () => {
                imageRef.current = img;
                setImageLoaded(true);
            };
            img.src = URL.createObjectURL(imageFile);
        } else {
            // Reset when dialog closes or imageFile changes
            setImageLoaded(false);
            setCropAreasByRatio({});
        }
    }, [imageFile, open]);

    // Calculate initial crop area based on selected ratio
    const calculateInitialCropArea = useCallback((img: HTMLImageElement, forceNew = false) => {
        if (!canvasRef.current) return;

        const canvasWidth = 600; // Use fixed canvas width
        const canvasHeight = 400; // Use fixed canvas height

        // Calculate image display size maintaining aspect ratio
        const imageAspectRatio = img.width / img.height;
        const canvasAspectRatio = canvasWidth / canvasHeight;

        let displayWidth, displayHeight;
        if (imageAspectRatio > canvasAspectRatio) {
            displayWidth = canvasWidth;
            displayHeight = canvasWidth / imageAspectRatio;
        } else {
            displayHeight = canvasHeight;
            displayWidth = canvasHeight * imageAspectRatio;
        }

        const scale = displayWidth / img.width;
        const imageOffsetX = (canvasWidth - displayWidth) / 2;
        const imageOffsetY = (canvasHeight - displayHeight) / 2;

        // Always update image scale and offset (they don't depend on ratio)
        setImageScale(scale);
        setImageOffset({ x: imageOffsetX, y: imageOffsetY });

        // Check if we already have a saved crop area for this ratio
        if (!forceNew && cropAreasByRatio[selectedRatio]) {
            const savedCropArea = cropAreasByRatio[selectedRatio];
            setCropArea(savedCropArea);
            return;
        }

        // Calculate crop area based on selected ratio
        const cropAspectRatio = selectedRatio;
        let cropWidth, cropHeight;

        if (displayWidth / displayHeight > cropAspectRatio) {
            cropHeight = displayHeight;
            cropWidth = cropHeight * cropAspectRatio;
        } else {
            cropWidth = displayWidth;
            cropHeight = cropWidth / cropAspectRatio;
        }

        const cropX = imageOffsetX + (displayWidth - cropWidth) / 2;
        const cropY = imageOffsetY + (displayHeight - cropHeight) / 2;

        const newCropArea = {
            x: cropX,
            y: cropY,
            width: cropWidth,
            height: cropHeight
        };

        setCropArea(newCropArea);

        // Save the new crop area for this ratio
        setCropAreasByRatio(prev => ({
            ...prev,
            [selectedRatio]: newCropArea
        }));
    }, [selectedRatio, cropAreasByRatio]);

    // Redraw canvas
    const redrawCanvas = useCallback(() => {
        if (!canvasRef.current || !imageRef.current || !imageLoaded) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const img = imageRef.current;
        const canvasWidth = 600; // Use fixed canvas width
        const canvasHeight = 400; // Use fixed canvas height

        // Clear canvas
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        // Calculate image display size using stored values
        const imageAspectRatio = img.width / img.height;
        const canvasAspectRatio = canvasWidth / canvasHeight;

        let displayWidth, displayHeight;
        if (imageAspectRatio > canvasAspectRatio) {
            displayWidth = canvasWidth;
            displayHeight = canvasWidth / imageAspectRatio;
        } else {
            displayHeight = canvasHeight;
            displayWidth = canvasHeight * imageAspectRatio;
        }

        const scale = displayWidth / img.width;
        const currentImageOffset = {
            x: (canvasWidth - displayWidth) / 2,
            y: (canvasHeight - displayHeight) / 2
        };

        // Draw image
        ctx.drawImage(img, currentImageOffset.x, currentImageOffset.y, displayWidth, displayHeight);

        // Draw overlay
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Draw crop area
        ctx.clearRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
        ctx.drawImage(img,
            (cropArea.x - currentImageOffset.x) / scale,
            (cropArea.y - currentImageOffset.y) / scale,
            cropArea.width / scale,
            cropArea.height / scale,
            cropArea.x,
            cropArea.y,
            cropArea.width,
            cropArea.height
        );

        // Draw crop border
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 2;
        ctx.strokeRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);

        // Draw corner handles
        const handleSize = 8;
        ctx.fillStyle = "#3b82f6";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;

        // Corner handles
        const handles = [
            { x: cropArea.x - handleSize / 2, y: cropArea.y - handleSize / 2, cursor: 'nw-resize' },
            { x: cropArea.x + cropArea.width - handleSize / 2, y: cropArea.y - handleSize / 2, cursor: 'ne-resize' },
            { x: cropArea.x - handleSize / 2, y: cropArea.y + cropArea.height - handleSize / 2, cursor: 'sw-resize' },
            { x: cropArea.x + cropArea.width - handleSize / 2, y: cropArea.y + cropArea.height - handleSize / 2, cursor: 'se-resize' }
        ];

        handles.forEach(handle => {
            ctx.fillRect(handle.x, handle.y, handleSize, handleSize);
            ctx.strokeRect(handle.x, handle.y, handleSize, handleSize);
        });

        // Edge handles
        const edgeHandles = [
            { x: cropArea.x + cropArea.width / 2 - handleSize / 2, y: cropArea.y - handleSize / 2, cursor: 'n-resize' },
            { x: cropArea.x + cropArea.width / 2 - handleSize / 2, y: cropArea.y + cropArea.height - handleSize / 2, cursor: 's-resize' },
            { x: cropArea.x - handleSize / 2, y: cropArea.y + cropArea.height / 2 - handleSize / 2, cursor: 'w-resize' },
            { x: cropArea.x + cropArea.width - handleSize / 2, y: cropArea.y + cropArea.height / 2 - handleSize / 2, cursor: 'e-resize' }
        ];

        edgeHandles.forEach(handle => {
            ctx.fillRect(handle.x, handle.y, handleSize, handleSize);
            ctx.strokeRect(handle.x, handle.y, handleSize, handleSize);
        });
    }, [cropArea, imageLoaded]);

    // Redraw when crop area or ratio changes
    useEffect(() => {
        if (imageLoaded) {
            redrawCanvas();
        }
    }, [cropArea, selectedRatio, imageLoaded, redrawCanvas]);

    // Handle ratio change for adjustment
    const handleRatioChange = (ratio: string) => {
        const newRatio = parseFloat(ratio);
        const oldRatio = selectedRatio;

        // Save current crop area before switching using functional update
        setCropArea(currentCropArea => {
            if (imageLoaded && currentCropArea.width > 0 && currentCropArea.height > 0) {
                setCropAreasByRatio(prev => ({
                    ...prev,
                    [oldRatio]: currentCropArea
                }));
            }
            return currentCropArea; // Return unchanged
        });

        setSelectedRatio(newRatio);

        // Auto-select this ratio if not already selected
        if (!selectedRatios.includes(newRatio)) {
            setSelectedRatios([...selectedRatios, newRatio]);
        }
    };

    // Handle checkbox change for ratio selection
    const handleRatioCheckboxChange = (ratio: number, checked: boolean) => {
        if (checked) {
            setSelectedRatios([...selectedRatios, ratio]);
        } else {
            setSelectedRatios(selectedRatios.filter(r => r !== ratio));
        }
    };

    // Helper function to update crop area and save it for current ratio
    const updateCropArea = useCallback((newCropArea: CropArea | ((prev: CropArea) => CropArea)) => {
        setCropArea(prev => {
            const updated = typeof newCropArea === 'function' ? newCropArea(prev) : newCropArea;
            // Save to cropAreasByRatio
            setCropAreasByRatio(cropAreas => ({
                ...cropAreas,
                [selectedRatio]: updated
            }));
            return updated;
        });
    }, [selectedRatio]);

    // Restore or calculate crop area when ratio changes
    useEffect(() => {
        if (!imageLoaded || !imageRef.current) return;

        // Check if we have a saved crop area for this ratio
        const savedCropArea = cropAreasByRatio[selectedRatio];
        if (savedCropArea) {
            // Restore saved crop area
            setCropArea(savedCropArea);
        } else {
            // Calculate a new one
            calculateInitialCropArea(imageRef.current, true);
        }
    }, [selectedRatio, imageLoaded, cropAreasByRatio, calculateInitialCropArea]); // React to ratio changes and saved areas

    // Check if click is on resize handle
    const getResizeHandle = (x: number, y: number): string | null => {
        const handleSize = 8;
        const { x: cropX, y: cropY, width, height } = cropArea;

        // Check corner handles
        if (x >= cropX - handleSize / 2 && x <= cropX + handleSize / 2 &&
            y >= cropY - handleSize / 2 && y <= cropY + handleSize / 2) {
            return 'nw'; // northwest
        }
        if (x >= cropX + width - handleSize / 2 && x <= cropX + width + handleSize / 2 &&
            y >= cropY - handleSize / 2 && y <= cropY + handleSize / 2) {
            return 'ne'; // northeast
        }
        if (x >= cropX - handleSize / 2 && x <= cropX + handleSize / 2 &&
            y >= cropY + height - handleSize / 2 && y <= cropY + height + handleSize / 2) {
            return 'sw'; // southwest
        }
        if (x >= cropX + width - handleSize / 2 && x <= cropX + width + handleSize / 2 &&
            y >= cropY + height - handleSize / 2 && y <= cropY + height + handleSize / 2) {
            return 'se'; // southeast
        }

        // Check edge handles
        if (x >= cropX + handleSize / 2 && x <= cropX + width - handleSize / 2 &&
            y >= cropY - handleSize / 2 && y <= cropY + handleSize / 2) {
            return 'n'; // north
        }
        if (x >= cropX + handleSize / 2 && x <= cropX + width - handleSize / 2 &&
            y >= cropY + height - handleSize / 2 && y <= cropY + height + handleSize / 2) {
            return 's'; // south
        }
        if (x >= cropX - handleSize / 2 && x <= cropX + handleSize / 2 &&
            y >= cropY + handleSize / 2 && y <= cropY + height - handleSize / 2) {
            return 'w'; // west
        }
        if (x >= cropX + width - handleSize / 2 && x <= cropX + width + handleSize / 2 &&
            y >= cropY + handleSize / 2 && y <= cropY + height - handleSize / 2) {
            return 'e'; // east
        }

        return null;
    };

    // Mouse event handlers
    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!canvasRef.current) return;

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Check if click is on resize handle
        const handle = getResizeHandle(x, y);
        if (handle) {
            setIsDragging(true);
            setDragType('resize');
            setResizeHandle(handle);
            setDragStart({ x, y });
            return;
        }

        // Check if click is inside crop area for moving
        if (x >= cropArea.x && x <= cropArea.x + cropArea.width &&
            y >= cropArea.y && y <= cropArea.y + cropArea.height) {
            setIsDragging(true);
            setDragType('move');
            setDragStart({ x: x - cropArea.x, y: y - cropArea.y });
        }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDragging || !canvasRef.current || !imageRef.current) return;

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (dragType === 'move') {
            const newX = x - dragStart.x;
            const newY = y - dragStart.y;

            // Use stored image bounds instead of recalculating
            const minX = imageOffset.x;
            const minY = imageOffset.y;
            const maxX = imageOffset.x + (imageRef.current.width * imageScale) - cropArea.width;
            const maxY = imageOffset.y + (imageRef.current.height * imageScale) - cropArea.height;

            updateCropArea(prev => ({
                ...prev,
                x: Math.max(minX, Math.min(maxX, newX)),
                y: Math.max(minY, Math.min(maxY, newY))
            }));
        } else if (dragType === 'resize' && resizeHandle) {
            const deltaX = x - dragStart.x;
            const deltaY = y - dragStart.y;

            updateCropArea(prev => {
                // Get image bounds
                const imageWidth = (imageRef.current?.width || 0) * imageScale;
                const imageHeight = (imageRef.current?.height || 0) * imageScale;
                const imageLeft = imageOffset.x;
                const imageTop = imageOffset.y;
                const imageRight = imageLeft + imageWidth;
                const imageBottom = imageTop + imageHeight;

                // Get minimum size constraints
                const { minWidth: minOutputWidth, minHeight: minOutputHeight } = getMinDimensions();
                const minWidthScaled = minOutputWidth * imageScale;
                const minHeightScaled = minOutputHeight * imageScale;

                const aspectRatio = selectedRatio;
                const newCropArea = { ...prev };

                // Calculate new dimensions based on handle, maintaining aspect ratio
                switch (resizeHandle) {
                    case 'nw': // northwest - adjust top-left corner
                        newCropArea.width = prev.width - deltaX;
                        newCropArea.height = prev.height - deltaY;
                        // Maintain aspect ratio
                        const nwNewRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(nwNewRatio - aspectRatio) > 0.01) {
                            // Use the dimension that changed less
                            const widthChange = Math.abs(deltaX);
                            const heightChange = Math.abs(deltaY);
                            if (widthChange > heightChange) {
                                newCropArea.height = newCropArea.width / aspectRatio;
                            } else {
                                newCropArea.width = newCropArea.height * aspectRatio;
                            }
                        }
                        // Adjust position to keep opposite corner fixed
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                        break;

                    case 'ne': // northeast - adjust top-right corner
                        newCropArea.width = prev.width + deltaX;
                        newCropArea.height = prev.height - deltaY;
                        // Maintain aspect ratio
                        const neNewRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(neNewRatio - aspectRatio) > 0.01) {
                            const widthChange = Math.abs(deltaX);
                            const heightChange = Math.abs(deltaY);
                            if (widthChange > heightChange) {
                                newCropArea.height = newCropArea.width / aspectRatio;
                            } else {
                                newCropArea.width = newCropArea.height * aspectRatio;
                            }
                        }
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                        break;

                    case 'sw': // southwest - adjust bottom-left corner
                        newCropArea.width = prev.width - deltaX;
                        newCropArea.height = prev.height + deltaY;
                        // Maintain aspect ratio
                        const swNewRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(swNewRatio - aspectRatio) > 0.01) {
                            const widthChange = Math.abs(deltaX);
                            const heightChange = Math.abs(deltaY);
                            if (widthChange > heightChange) {
                                newCropArea.height = newCropArea.width / aspectRatio;
                            } else {
                                newCropArea.width = newCropArea.height * aspectRatio;
                            }
                        }
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                        break;

                    case 'se': // southeast - adjust bottom-right corner
                        newCropArea.width = prev.width + deltaX;
                        newCropArea.height = prev.height + deltaY;
                        // Maintain aspect ratio
                        const seNewRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(seNewRatio - aspectRatio) > 0.01) {
                            const widthChange = Math.abs(deltaX);
                            const heightChange = Math.abs(deltaY);
                            if (widthChange > heightChange) {
                                newCropArea.height = newCropArea.width / aspectRatio;
                            } else {
                                newCropArea.width = newCropArea.height * aspectRatio;
                            }
                        }
                        break;

                    case 'n': // north - adjust top edge
                        newCropArea.height = prev.height - deltaY;
                        newCropArea.width = newCropArea.height * aspectRatio;
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                        break;

                    case 's': // south - adjust bottom edge
                        newCropArea.height = prev.height + deltaY;
                        newCropArea.width = newCropArea.height * aspectRatio;
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                        break;

                    case 'w': // west - adjust left edge
                        newCropArea.width = prev.width - deltaX;
                        newCropArea.height = newCropArea.width / aspectRatio;
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                        break;

                    case 'e': // east - adjust right edge
                        newCropArea.width = prev.width + deltaX;
                        newCropArea.height = newCropArea.width / aspectRatio;
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                        break;
                }

                // Ensure minimum size
                if (newCropArea.width < minWidthScaled) {
                    newCropArea.width = minWidthScaled;
                    newCropArea.height = minWidthScaled / aspectRatio;
                    // Adjust position for handles that move opposite edge
                    if (resizeHandle === 'nw' || resizeHandle === 'sw' || resizeHandle === 'w') {
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                    }
                }
                if (newCropArea.height < minHeightScaled) {
                    newCropArea.height = minHeightScaled;
                    newCropArea.width = minHeightScaled * aspectRatio;
                    // Adjust position for handles that move opposite edge
                    if (resizeHandle === 'nw' || resizeHandle === 'ne' || resizeHandle === 'n') {
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                    }
                }

                // Constrain to image bounds - adjust position first
                if (newCropArea.x < imageLeft) {
                    newCropArea.x = imageLeft;
                }
                if (newCropArea.y < imageTop) {
                    newCropArea.y = imageTop;
                }
                if (newCropArea.x + newCropArea.width > imageRight) {
                    newCropArea.x = imageRight - newCropArea.width;
                }
                if (newCropArea.y + newCropArea.height > imageBottom) {
                    newCropArea.y = imageBottom - newCropArea.height;
                }

                // Ensure position is still within bounds after adjustment
                if (newCropArea.x < imageLeft) {
                    newCropArea.x = imageLeft;
                }
                if (newCropArea.y < imageTop) {
                    newCropArea.y = imageTop;
                }

                // If crop area still exceeds bounds, resize it
                const maxAvailableWidth = imageRight - newCropArea.x;
                const maxAvailableHeight = imageBottom - newCropArea.y;

                if (newCropArea.width > maxAvailableWidth) {
                    newCropArea.width = Math.max(minWidthScaled, maxAvailableWidth);
                    newCropArea.height = newCropArea.width / aspectRatio;
                    // If height exceeds bounds after width adjustment, constrain height instead
                    if (newCropArea.height > maxAvailableHeight) {
                        newCropArea.height = Math.max(minHeightScaled, maxAvailableHeight);
                        newCropArea.width = newCropArea.height * aspectRatio;
                        newCropArea.x = Math.min(newCropArea.x, imageRight - newCropArea.width);
                    }
                }

                if (newCropArea.height > maxAvailableHeight) {
                    newCropArea.height = Math.max(minHeightScaled, maxAvailableHeight);
                    newCropArea.width = newCropArea.height * aspectRatio;
                    // If width exceeds bounds after height adjustment, constrain width instead
                    if (newCropArea.width > maxAvailableWidth) {
                        newCropArea.width = Math.max(minWidthScaled, maxAvailableWidth);
                        newCropArea.height = newCropArea.width / aspectRatio;
                        newCropArea.y = Math.min(newCropArea.y, imageBottom - newCropArea.height);
                    }
                }

                // Final bounds check - ensure crop area is completely within image
                const finalX = Math.max(imageLeft, Math.min(newCropArea.x, imageRight - newCropArea.width));
                const finalY = Math.max(imageTop, Math.min(newCropArea.y, imageBottom - newCropArea.height));
                const finalWidth = Math.min(newCropArea.width, imageRight - finalX);
                const finalHeight = Math.min(newCropArea.height, imageBottom - finalY);

                // If dimensions were constrained, recalculate to maintain aspect ratio
                if (finalWidth !== newCropArea.width || finalHeight !== newCropArea.height) {
                    // Use the smaller dimension to calculate the other
                    const widthBasedHeight = finalWidth / aspectRatio;
                    const heightBasedWidth = finalHeight * aspectRatio;

                    if (widthBasedHeight <= finalHeight) {
                        return {
                            x: finalX,
                            y: finalY,
                            width: finalWidth,
                            height: widthBasedHeight
                        };
                    } else {
                        return {
                            x: finalX,
                            y: finalY,
                            width: heightBasedWidth,
                            height: finalHeight
                        };
                    }
                }

                return {
                    x: finalX,
                    y: finalY,
                    width: finalWidth,
                    height: finalHeight
                };
            });

            // Update drag start for continuous dragging
            setDragStart({ x, y });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setDragType(null);
        setResizeHandle(null);
    };

    // Crop and download
    const handleCrop = async () => {
        if (!imageRef.current || !canvasRef.current) return;

        if (selectedRatios.length === 0) {
            toast.error("Please select at least one ratio to crop");
            return;
        }

        setIsCropping(true);

        // Save current crop area before cropping and get all saved crop areas
        const allCropAreas: Record<number, CropArea> = { ...cropAreasByRatio };
        if (imageLoaded && cropArea.width > 0 && cropArea.height > 0) {
            allCropAreas[selectedRatio] = cropArea;
            setCropAreasByRatio(prev => ({
                ...prev,
                [selectedRatio]: cropArea
            }));
        }

        const img = imageRef.current;
        const originalSize = imageFile?.size || 0;

        // Calculate current image display size and scale
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const imageAspectRatio = img.width / img.height;
        const canvasAspectRatio = rect.width / rect.height;

        let displayWidth, displayHeight;
        if (imageAspectRatio > canvasAspectRatio) {
            displayWidth = rect.width;
            displayHeight = rect.width / imageAspectRatio;
        } else {
            displayHeight = rect.height;
            displayWidth = rect.height * imageAspectRatio;
        }

        const scale = displayWidth / img.width;
        const currentImageOffset = {
            x: (rect.width - displayWidth) / 2,
            y: (rect.height - displayHeight) / 2
        };

        try {
            const cropPromises = selectedRatios.map(async (ratio) => {
                // Get saved crop area for this ratio, or calculate a new one if not saved
                let savedCropArea: CropArea;

                if (allCropAreas[ratio]) {
                    // Use saved crop area
                    savedCropArea = allCropAreas[ratio];
                } else {
                    // Calculate new crop area for this ratio (centered, default position)
                    const cropAspectRatio = ratio;
                    let cropWidth, cropHeight;

                    if (displayWidth / displayHeight > cropAspectRatio) {
                        cropHeight = displayHeight;
                        cropWidth = cropHeight * cropAspectRatio;
                    } else {
                        cropWidth = displayWidth;
                        cropHeight = cropWidth / cropAspectRatio;
                    }

                    const cropX = currentImageOffset.x + (displayWidth - cropWidth) / 2;
                    const cropY = currentImageOffset.y + (displayHeight - cropHeight) / 2;

                    savedCropArea = {
                        x: cropX,
                        y: cropY,
                        width: cropWidth,
                        height: cropHeight
                    };
                }

                // Calculate crop dimensions in original image coordinates using saved crop area
                const cropXOriginal = (savedCropArea.x - currentImageOffset.x) / scale;
                const cropYOriginal = (savedCropArea.y - currentImageOffset.y) / scale;
                const cropWidthOriginal = savedCropArea.width / scale;
                const cropHeightOriginal = savedCropArea.height / scale;

                // Create a new canvas for the cropped image
                const cropCanvas = document.createElement('canvas');
                const cropCtx = cropCanvas.getContext('2d');
                if (!cropCtx) throw new Error("Failed to get canvas context");

                // Use the saved crop area directly (it already has the correct aspect ratio)
                const finalCropX = Math.max(0, Math.min(cropXOriginal, img.width - cropWidthOriginal));
                const finalCropY = Math.max(0, Math.min(cropYOriginal, img.height - cropHeightOriginal));
                const finalCropWidth = Math.min(cropWidthOriginal, img.width - finalCropX);
                const finalCropHeight = Math.min(cropHeightOriginal, img.height - finalCropY);

                const adjustedWidth = Math.round(finalCropWidth);
                const adjustedHeight = Math.round(finalCropHeight);

                // Check minimum dimensions
                const currentRatioConfig = ASPECT_RATIOS.find(r => r.ratio === ratio);
                const requiredMinWidth = currentRatioConfig?.minWidth || 200;
                const requiredMinHeight = currentRatioConfig?.minHeight || 200;

                if (adjustedWidth < requiredMinWidth || adjustedHeight < requiredMinHeight) {
                    throw new Error(`Cropped image is too small for ${currentRatioConfig?.name} ratio. Minimum: ${requiredMinWidth}x${requiredMinHeight} pixels.`);
                }

                cropCanvas.width = adjustedWidth;
                cropCanvas.height = adjustedHeight;

                // Draw cropped image at original resolution
                cropCtx.drawImage(
                    img,
                    finalCropX, finalCropY, finalCropWidth, finalCropHeight,
                    0, 0, adjustedWidth, adjustedHeight
                );

                // Convert to blob
                const originalType = imageFile?.type || 'image/jpeg';
                const isOriginalJpeg = originalType === 'image/jpeg' || originalType === 'image/jpg';
                const isLargeFile = originalSize > 5 * 1024 * 1024;

                let outputType: string;
                let quality: number | undefined;

                if (isLargeFile) {
                    // Large files: always use JPEG with compression quality
                    outputType = 'image/jpeg';
                    quality = compressionQuality;
                } else if (isOriginalJpeg) {
                    // Original JPEG: use compression quality (user may have adjusted it)
                    outputType = 'image/jpeg';
                    quality = compressionQuality;
                } else {
                    // Small non-JPEG files: keep as PNG
                    outputType = 'image/png';
                    quality = undefined;
                }

                return new Promise<File>((resolve, reject) => {
                    cropCanvas.toBlob((blob) => {
                        if (!blob) {
                            reject(new Error("Failed to create blob"));
                            return;
                        }

                        const originalName = imageFile?.name || 'image';
                        const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
                        const fileExtension = outputType === 'image/jpeg' ? '.jpg' : '.png';
                        const ratioPrefix = ratio === 1.91 ? '1911_' : ratio === 1 ? '11_' : ratio === 0.8 ? '45_' : '';
                        const croppedFileName = `${ratioPrefix}${nameWithoutExt}${fileExtension}`;

                        const croppedFile = new File([blob], croppedFileName, {
                            type: outputType
                        });

                        resolve(croppedFile);
                    }, outputType, quality);
                });
            });

            const croppedFiles = await Promise.all(cropPromises);

            // Call onCropComplete with all files
            onCropComplete(croppedFiles);

            toast.success(`Successfully cropped ${croppedFiles.length} image(s)!`);
            onOpenChange(false);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An error occurred while cropping the image";
            toast.error(errorMessage);
        } finally {
            setIsCropping(false);
        }
    };

    const handleClose = () => {
        setImageLoaded(false);
        setCropArea({ x: 0, y: 0, width: 0, height: 0 });
        setCropAreasByRatio({});
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Image Editor</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Ratio Selection - Horizontal with checkboxes */}
                    <div>
                        <Label className="mb-4 block">Select ratio to adjust and crop</Label>
                        <div className="grid grid-cols-3 gap-4">
                            {ASPECT_RATIOS.map((ratio) => (
                                <div
                                    key={ratio.ratio}
                                    className={`flex flex-col items-center p-4 border rounded-lg transition-colors ${selectedRatio === ratio.ratio
                                        ? 'border-primary bg-primary/5'
                                        : 'border-gray-300 hover:border-gray-400'
                                        }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleRatioChange(ratio.ratio.toString())}
                                        className={`w-full py-2 px-3 rounded text-sm font-medium transition-colors ${selectedRatio === ratio.ratio
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700'
                                            }`}
                                    >
                                        {ratio.name}
                                    </button>
                                    <div className="mt-3 flex items-center gap-2">
                                        <Checkbox
                                            id={`ratio-checkbox-${ratio.ratio}`}
                                            checked={selectedRatios.includes(ratio.ratio)}
                                            onCheckedChange={(checked) =>
                                                handleRatioCheckboxChange(ratio.ratio, checked as boolean)
                                            }
                                        />
                                        <Label
                                            htmlFor={`ratio-checkbox-${ratio.ratio}`}
                                            className="text-sm cursor-pointer"
                                        >
                                            Crop this ratio
                                        </Label>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Compression Quality for Large Files */}
                    {imageFile && imageFile.size > 5 * 1024 * 1024 && (
                        <div>
                            <Label htmlFor="quality-slider">
                                Compression Quality: {Math.round(compressionQuality * 100)}%
                                <span className="text-sm text-gray-500 ml-2">
                                    (Lower = smaller file size)
                                </span>
                            </Label>
                            <input
                                id="quality-slider"
                                type="range"
                                min="0.1"
                                max="1.0"
                                step="0.05"
                                value={compressionQuality}
                                onChange={(e) => setCompressionQuality(parseFloat(e.target.value))}
                                className="w-full mt-2"
                            />
                            <div className="flex justify-between text-xs text-gray-500 mt-1">
                                <span>Smaller file</span>
                                <span>Better quality</span>
                            </div>
                        </div>
                    )}

                    {/* Canvas */}
                    <div className="flex justify-center">
                        <canvas
                            ref={canvasRef}
                            width={600}
                            height={400}
                            className="border border-gray-300 rounded cursor-move"
                            style={{ cursor: isDragging ? (dragType === 'resize' ? 'grabbing' : 'grabbing') : 'move' }}
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                        />
                    </div>

                    {/* Instructions */}
                    <div className="text-sm text-gray-600 text-center space-y-1">
                        <p>• Click and drag the blue area to move the crop region</p>
                        <p>• Drag the corner/edge handles to resize the crop area</p>
                        <p>• The aspect ratio will be maintained automatically</p>
                        <p className="text-amber-600 font-medium">
                            Minimum size for {ASPECT_RATIOS.find(r => r.ratio === selectedRatio)?.name}: {getMinDimensions().minWidth}x{getMinDimensions().minHeight} pixels
                        </p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={handleClose} disabled={isCropping}>
                        Cancel
                    </Button>
                    <Button onClick={handleCrop} disabled={!imageLoaded || isCropping}>
                        {isCropping ? (
                            <>
                                <Loader2Icon className="h-4 w-4 mr-2 animate-spin" />
                                Cropping...
                            </>
                        ) : (
                            <>
                                <CheckIcon className="h-4 w-4 mr-2" />
                                Crop Image
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
