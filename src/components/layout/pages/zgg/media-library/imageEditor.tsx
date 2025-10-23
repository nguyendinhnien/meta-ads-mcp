"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { RotateCcwIcon, DownloadIcon, CheckIcon } from "lucide-react";
import { toast } from "sonner";

interface ImageEditorProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    imageFile: File | null;
    onCropComplete: (croppedFile: File) => void;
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
    const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: 0, height: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [dragType, setDragType] = useState<'move' | 'resize' | null>(null);
    const [resizeHandle, setResizeHandle] = useState<string | null>(null);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageScale, setImageScale] = useState(1);
    const [imageOffset, setImageOffset] = useState({ x: 0, y: 0 });
    const [compressionQuality, setCompressionQuality] = useState(0.85);

    // Load image when component mounts or imageFile changes
    useEffect(() => {
        if (imageFile && open) {
            const img = new Image();
            img.onload = () => {
                imageRef.current = img;
                setImageLoaded(true);
                calculateInitialCropArea(img);
            };
            img.src = URL.createObjectURL(imageFile);
        }
    }, [imageFile, open]);

    // Calculate initial crop area based on selected ratio
    const calculateInitialCropArea = useCallback((img: HTMLImageElement) => {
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

        // Update all states at once to avoid multiple re-renders
        setImageScale(scale);
        setImageOffset({ x: imageOffsetX, y: imageOffsetY });
        setCropArea({
            x: cropX,
            y: cropY,
            width: cropWidth,
            height: cropHeight
        });
    }, [selectedRatio]);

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

    // Handle ratio change
    const handleRatioChange = (ratio: string) => {
        const newRatio = parseFloat(ratio);
        setSelectedRatio(newRatio);
    };

    // Recalculate crop area when ratio changes
    useEffect(() => {
        if (imageRef.current && imageLoaded) {
            calculateInitialCropArea(imageRef.current);
        }
    }, [selectedRatio, imageLoaded, calculateInitialCropArea]);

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

            setCropArea(prev => ({
                ...prev,
                x: Math.max(minX, Math.min(maxX, newX)),
                y: Math.max(minY, Math.min(maxY, newY))
            }));
        } else if (dragType === 'resize' && resizeHandle) {
            const deltaX = x - dragStart.x;
            const deltaY = y - dragStart.y;

            setCropArea(prev => {
                const newCropArea = { ...prev };
                const aspectRatio = selectedRatio;

                // Calculate new dimensions based on handle
                switch (resizeHandle) {
                    case 'nw': // northwest
                        newCropArea.x = Math.max(imageOffset.x, prev.x + deltaX);
                        newCropArea.y = Math.max(imageOffset.y, prev.y + deltaY);
                        newCropArea.width = prev.width - deltaX;
                        newCropArea.height = prev.height - deltaY;
                        // Maintain aspect ratio for corner handles
                        const nwRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(nwRatio - aspectRatio) > 0.01) {
                            // Adjust width to maintain aspect ratio
                            newCropArea.width = newCropArea.height * aspectRatio;
                            newCropArea.x = prev.x + prev.width - newCropArea.width;
                        }
                        break;
                    case 'ne': // northeast
                        newCropArea.y = Math.max(imageOffset.y, prev.y + deltaY);
                        newCropArea.width = prev.width + deltaX;
                        newCropArea.height = prev.height - deltaY;
                        // Maintain aspect ratio for corner handles
                        const neRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(neRatio - aspectRatio) > 0.01) {
                            // Adjust width to maintain aspect ratio
                            newCropArea.width = newCropArea.height * aspectRatio;
                        }
                        break;
                    case 'sw': // southwest
                        newCropArea.x = Math.max(imageOffset.x, prev.x + deltaX);
                        newCropArea.width = prev.width - deltaX;
                        newCropArea.height = prev.height + deltaY;
                        // Maintain aspect ratio for corner handles
                        const swRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(swRatio - aspectRatio) > 0.01) {
                            // Adjust width to maintain aspect ratio
                            newCropArea.width = newCropArea.height * aspectRatio;
                            newCropArea.x = prev.x + prev.width - newCropArea.width;
                        }
                        break;
                    case 'se': // southeast
                        newCropArea.width = prev.width + deltaX;
                        newCropArea.height = prev.height + deltaY;
                        // Maintain aspect ratio for corner handles
                        const seRatio = newCropArea.width / newCropArea.height;
                        if (Math.abs(seRatio - aspectRatio) > 0.01) {
                            // Adjust width to maintain aspect ratio
                            newCropArea.width = newCropArea.height * aspectRatio;
                        }
                        break;
                    case 'n': // north
                        newCropArea.y = Math.max(imageOffset.y, prev.y + deltaY);
                        newCropArea.height = prev.height - deltaY;
                        // For edge handles, maintain aspect ratio by adjusting width
                        newCropArea.width = newCropArea.height * aspectRatio;
                        // Adjust x position to keep the opposite edge in place
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                        break;
                    case 's': // south
                        newCropArea.height = prev.height + deltaY;
                        // For edge handles, maintain aspect ratio by adjusting width
                        newCropArea.width = newCropArea.height * aspectRatio;
                        break;
                    case 'w': // west
                        newCropArea.x = Math.max(imageOffset.x, prev.x + deltaX);
                        newCropArea.width = prev.width - deltaX;
                        // For edge handles, maintain aspect ratio by adjusting height
                        newCropArea.height = newCropArea.width / aspectRatio;
                        // Adjust y position to keep the opposite edge in place
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                        break;
                    case 'e': // east
                        newCropArea.width = prev.width + deltaX;
                        // For edge handles, maintain aspect ratio by adjusting height
                        newCropArea.height = newCropArea.width / aspectRatio;
                        break;
                }

                // Constrain to image bounds while maintaining aspect ratio
                const imageWidth = (imageRef.current?.width || 0) * imageScale;
                const imageHeight = (imageRef.current?.height || 0) * imageScale;
                const maxWidth = imageOffset.x + imageWidth - newCropArea.x;
                const maxHeight = imageOffset.y + imageHeight - newCropArea.y;

                // Check if crop area is outside image bounds
                const isOutsideLeft = newCropArea.x < imageOffset.x;
                const isOutsideTop = newCropArea.y < imageOffset.y;
                const isOutsideRight = newCropArea.x + newCropArea.width > imageOffset.x + imageWidth;
                const isOutsideBottom = newCropArea.y + newCropArea.height > imageOffset.y + imageHeight;

                // Adjust position if outside bounds
                if (isOutsideLeft) {
                    newCropArea.x = imageOffset.x;
                }
                if (isOutsideTop) {
                    newCropArea.y = imageOffset.y;
                }
                if (isOutsideRight) {
                    newCropArea.x = imageOffset.x + imageWidth - newCropArea.width;
                }
                if (isOutsideBottom) {
                    newCropArea.y = imageOffset.y + imageHeight - newCropArea.height;
                }

                // If crop area is still outside bounds after position adjustment, resize it
                const finalMaxWidth = imageOffset.x + imageWidth - newCropArea.x;
                const finalMaxHeight = imageOffset.y + imageHeight - newCropArea.y;

                // Calculate current scale
                const currentScale = imageScale;

                // Ensure minimum size constraints (for output image, not scaled crop area)
                const { minWidth: minOutputWidth, minHeight: minOutputHeight } = getMinDimensions();
                const minWidthConstraint = minOutputWidth * currentScale;
                const minHeightConstraint = minOutputHeight * currentScale;

                if (newCropArea.width > finalMaxWidth) {
                    // Check if we can maintain minimum size
                    if (finalMaxWidth >= minWidthConstraint) {
                        newCropArea.width = finalMaxWidth;
                        newCropArea.height = finalMaxWidth / aspectRatio;
                    } else {
                        // If we can't maintain minimum size, keep current size and adjust position
                        newCropArea.width = minWidthConstraint;
                        newCropArea.height = minHeightConstraint;
                        // Adjust position to keep within bounds
                        if (newCropArea.x + newCropArea.width > imageOffset.x + imageWidth) {
                            newCropArea.x = imageOffset.x + imageWidth - newCropArea.width;
                        }
                    }
                }
                if (newCropArea.height > finalMaxHeight) {
                    // Check if we can maintain minimum size
                    if (finalMaxHeight >= minHeightConstraint) {
                        newCropArea.height = finalMaxHeight;
                        newCropArea.width = finalMaxHeight * aspectRatio;
                    } else {
                        // If we can't maintain minimum size, keep current size and adjust position
                        newCropArea.height = minHeightConstraint;
                        newCropArea.width = minWidthConstraint;
                        // Adjust position to keep within bounds
                        if (newCropArea.y + newCropArea.height > imageOffset.y + imageHeight) {
                            newCropArea.y = imageOffset.y + imageHeight - newCropArea.height;
                        }
                    }
                }

                // Recalculate final max values after adjustments
                const finalMaxWidthAfterAdjust = imageOffset.x + imageWidth - newCropArea.x;
                const finalMaxHeightAfterAdjust = imageOffset.y + imageHeight - newCropArea.y;

                // Check which dimension is constrained (using final values)
                const widthConstrained = newCropArea.width > finalMaxWidthAfterAdjust;
                const heightConstrained = newCropArea.height > finalMaxHeightAfterAdjust;

                if (widthConstrained && heightConstrained) {
                    // Both dimensions are constrained, use the more restrictive one
                    const widthBasedHeight = finalMaxWidthAfterAdjust / aspectRatio;
                    const heightBasedWidth = finalMaxHeightAfterAdjust * aspectRatio;

                    if (widthBasedHeight <= finalMaxHeightAfterAdjust) {
                        newCropArea.width = finalMaxWidthAfterAdjust;
                        newCropArea.height = widthBasedHeight;
                    } else {
                        newCropArea.width = heightBasedWidth;
                        newCropArea.height = finalMaxHeightAfterAdjust;
                    }

                    // Adjust position for corner handles after constraint
                    if (resizeHandle === 'nw' || resizeHandle === 'sw' || resizeHandle === 'w') {
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                    }
                    if (resizeHandle === 'nw' || resizeHandle === 'ne' || resizeHandle === 'n') {
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                    }
                } else if (widthConstrained) {
                    // Width is constrained, adjust height
                    newCropArea.width = finalMaxWidthAfterAdjust;
                    newCropArea.height = finalMaxWidthAfterAdjust / aspectRatio;

                    // Adjust position for handles that need it
                    if (resizeHandle === 'nw' || resizeHandle === 'sw' || resizeHandle === 'w') {
                        newCropArea.x = prev.x + prev.width - newCropArea.width;
                    }
                } else if (heightConstrained) {
                    // Height is constrained, adjust width
                    newCropArea.height = finalMaxHeightAfterAdjust;
                    newCropArea.width = finalMaxHeightAfterAdjust * aspectRatio;

                    // Adjust position for handles that need it
                    if (resizeHandle === 'nw' || resizeHandle === 'ne' || resizeHandle === 'n') {
                        newCropArea.y = prev.y + prev.height - newCropArea.height;
                    }
                }

                // Ensure minimum size while maintaining aspect ratio (for output image)
                const { minWidth: minOutputWidthFinal, minHeight: minOutputHeightFinal } = getMinDimensions();
                const minWidth = Math.max(50, minOutputWidthFinal * currentScale);
                const minHeight = Math.max(50 / aspectRatio, minOutputHeightFinal * currentScale);

                if (newCropArea.width < minWidth) {
                    newCropArea.width = minWidth;
                    newCropArea.height = minWidth / aspectRatio;
                }
                if (newCropArea.height < minHeight) {
                    newCropArea.height = minHeight;
                    newCropArea.width = minHeight * aspectRatio;
                }

                return newCropArea;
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
    const handleCrop = () => {
        if (!imageRef.current || !canvasRef.current) return;

        const img = imageRef.current;

        // Create a new canvas for the cropped image
        const cropCanvas = document.createElement('canvas');
        const cropCtx = cropCanvas.getContext('2d');
        if (!cropCtx) return;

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

        // Calculate crop dimensions in original image coordinates
        const cropX = (cropArea.x - currentImageOffset.x) / scale;
        const cropY = (cropArea.y - currentImageOffset.y) / scale;
        const cropWidth = cropArea.width / scale;
        const cropHeight = cropArea.height / scale;

        // Set canvas size to crop dimensions (in original image size)
        // Round to ensure integer dimensions and maintain aspect ratio
        const finalWidth = Math.round(cropWidth);
        const finalHeight = Math.round(cropHeight);

        // Ensure aspect ratio is maintained by adjusting one dimension if needed
        const targetAspectRatio = selectedRatio;
        const currentAspectRatio = finalWidth / finalHeight;

        const adjustedWidth = finalWidth;
        let adjustedHeight = finalHeight;

        if (Math.abs(currentAspectRatio - targetAspectRatio) > 0.01) {
            // Adjust height to maintain aspect ratio
            adjustedHeight = Math.round(finalWidth / targetAspectRatio);
        }

        // Check minimum dimensions for the selected ratio
        const { minWidth: requiredMinWidth, minHeight: requiredMinHeight } = getMinDimensions();

        if (adjustedWidth < requiredMinWidth || adjustedHeight < requiredMinHeight) {
            toast.error(`Cropped image is too small. Minimum dimensions for ${ASPECT_RATIOS.find(r => r.ratio === selectedRatio)?.name} ratio: ${requiredMinWidth}x${requiredMinHeight} pixels. Current: ${adjustedWidth}x${adjustedHeight} pixels.`);
            return;
        }

        cropCanvas.width = adjustedWidth;
        cropCanvas.height = adjustedHeight;

        console.log('Crop dimensions:', {
            original: { width: cropWidth, height: cropHeight },
            rounded: { width: finalWidth, height: finalHeight },
            adjusted: { width: adjustedWidth, height: adjustedHeight },
            targetRatio: targetAspectRatio,
            finalRatio: adjustedWidth / adjustedHeight
        });

        // Draw cropped image at original resolution
        cropCtx.drawImage(
            img,
            cropX, cropY, cropWidth, cropHeight,
            0, 0, adjustedWidth, adjustedHeight
        );

        // Convert to blob and create file
        // Determine output format based on original file type and size
        const originalType = imageFile?.type || 'image/jpeg';
        const originalSize = imageFile?.size || 0;
        const isOriginalJpeg = originalType === 'image/jpeg' || originalType === 'image/jpg';
        const isLargeFile = originalSize > 5 * 1024 * 1024; // 5MB threshold

        console.log('Original file:', {
            type: imageFile?.type,
            size: `${(originalSize / 1024 / 1024).toFixed(2)}MB`,
            isJpeg: isOriginalJpeg,
            isLarge: isLargeFile
        });

        // Smart format selection for optimal file size
        let outputType: string;
        let quality: number | undefined;

        if (isOriginalJpeg) {
            // Original is JPEG - keep as JPEG with high quality
            outputType = 'image/jpeg';
            quality = 0.9;
        } else if (isLargeFile) {
            // Large PNG file - convert to JPEG for much smaller size
            outputType = 'image/jpeg';
            quality = compressionQuality; // Use user-selected quality
        } else {
            // Small PNG file - keep as PNG
            outputType = 'image/png';
            quality = undefined;
        }

        cropCanvas.toBlob((blob) => {
            if (blob) {
                // Remove old extension from filename
                const originalName = imageFile?.name || 'image';
                const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
                // let nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');

                // // Remove "cropped_" prefix and any existing ratio suffix if it already exists
                // if (nameWithoutExt.startsWith('cropped_')) {
                //     // Remove "cropped_" prefix (8 characters)
                //     nameWithoutExt = nameWithoutExt.substring(8);

                //     // Remove existing ratio suffix if present (e.g., "1911_", "11_", "45_")
                //     nameWithoutExt = nameWithoutExt.replace(/^(1911|11|45)_/, '');
                // }

                // // Create ratio suffix based on selected ratio
                // let ratioSuffix = '';
                // if (selectedRatio === 1.91) {
                //     ratioSuffix = '1911';
                // } else if (selectedRatio === 1) {
                //     ratioSuffix = '11';
                // } else if (selectedRatio === 0.8) {
                //     ratioSuffix = '45';
                // }

                // Use appropriate file extension based on output type
                const fileExtension = outputType === 'image/jpeg' ? '.jpg' : '.png';
                const croppedFileName = `${nameWithoutExt}${fileExtension}`;

                const croppedFile = new File([blob], croppedFileName, {
                    type: outputType
                });

                // Log file size comparison
                const croppedSize = croppedFile.size;
                const sizeReduction = ((originalSize - croppedSize) / originalSize * 100).toFixed(1);
                const sizeIncrease = ((croppedSize - originalSize) / originalSize * 100).toFixed(1);

                console.log('Cropped file:', {
                    type: outputType,
                    size: `${(croppedSize / 1024 / 1024).toFixed(2)}MB`,
                    change: croppedSize < originalSize ?
                        `-${sizeReduction}% smaller` :
                        `+${sizeIncrease}% larger`
                });

                onCropComplete(croppedFile);

                const sizeInfo = croppedSize < originalSize ?
                    ` (${sizeReduction}% smaller)` :
                    ` (${sizeIncrease}% larger)`;
                toast.success(`Image cropped successfully! (${outputType.toUpperCase()})${sizeInfo}`);
                onOpenChange(false);
            }
        }, outputType, quality);
    };

    const handleClose = () => {
        setImageLoaded(false);
        setCropArea({ x: 0, y: 0, width: 0, height: 0 });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Image Editor</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Ratio Selection */}
                    <div>
                        <Label htmlFor="ratio-select">Aspect Ratio</Label>
                        <Select value={selectedRatio.toString()} onValueChange={handleRatioChange}>
                            <SelectTrigger id="ratio-select">
                                <SelectValue placeholder="Select aspect ratio" />
                            </SelectTrigger>
                            <SelectContent>
                                {ASPECT_RATIOS.map((ratio) => (
                                    <SelectItem key={ratio.ratio} value={ratio.ratio.toString()}>
                                        {ratio.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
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
                    <Button variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleCrop} disabled={!imageLoaded}>
                        <CheckIcon className="h-4 w-4 mr-2" />
                        Crop Image
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
