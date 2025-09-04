"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Edit2Icon, PlusIcon, TrashIcon, ImageIcon } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { DrawerCreative } from "./drawerCreative";

// Step 3: Ad Creative
export const AdCreative: React.FC<{ onDataChange: (data: any) => void; initialData?: any; validationErrors?: string[] }> = ({ onDataChange, initialData, validationErrors = [] }) => {
    const [creativeList, setCreativeList] = useState<any[]>(initialData?.creativeList || []);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingCreative, setEditingCreative] = useState<any>(null);
    const [drawerMode, setDrawerMode] = useState<'add' | 'edit'>('add');

    const handleSubmitCreative = (newData: any) => {
        if (drawerMode === 'edit' && editingCreative) {
            // Update existing creative
            const updatedList = creativeList.map(item =>
                item.id === editingCreative.id ? newData : item
            );
            setCreativeList(updatedList);
            onDataChange({ creativeList: updatedList });
        } else {
            // Add new creative
            const updatedList = [...creativeList, newData];
            setCreativeList(updatedList);
            onDataChange({ creativeList: updatedList });
        }
    };

    const handleRemoveCreative = (id: string) => {
        const updatedList = creativeList.filter(item => item.id !== id);
        setCreativeList(updatedList);
        onDataChange({ creativeList: updatedList });
    };

    const handleEditCreative = (creative: any) => {
        setEditingCreative(creative);
        setDrawerMode('edit');
        setDrawerOpen(true);
    };

    const handleOpenDrawerNew = () => {
        setEditingCreative(null);
        setDrawerMode('add');
        setDrawerOpen(true);
    };

    const isFieldError = (fieldName: string) => validationErrors.includes(fieldName);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
                <Label className={isFieldError("Ad Creative") ? "text-destructive" : ""}>
                    Ad Creative {isFieldError("Ad Creative") && <span className="text-destructive">*</span>}
                </Label>
                <Button variant="outline" onClick={handleOpenDrawerNew}>
                    <PlusIcon className="w-4 h-4" /> Create Creative
                </Button>
            </div>
            {isFieldError("Ad Creative") && (
                <p className="text-sm text-destructive mb-2">At least one creative configuration is required</p>
            )}

            {/* Creative Table */}
            <div className="mt-6">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Ad Group Name</TableHead>
                            <TableHead>Headlines</TableHead>
                            <TableHead>Descriptions</TableHead>
                            <TableHead>Images</TableHead>
                            <TableHead>Videos</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {creativeList.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center">No creative configurations added</TableCell>
                            </TableRow>
                        ) : (
                            creativeList.map((item, index) => (
                                <TableRow key={item.id}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>{item.adGroupName}</TableCell>
                                    <TableCell>
                                        <div className="max-w-xs">
                                            {item.headlines?.slice(0, 2).map((headline: string, i: number) => (
                                                <div key={i} className="text-sm truncate" title={headline}>
                                                    {headline}
                                                </div>
                                            ))}
                                            {item.headlines?.length > 2 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{item.headlines.length - 2} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="max-w-xs">
                                            {item.descriptions?.slice(0, 1).map((desc: string, i: number) => (
                                                <div key={i} className="text-sm truncate" title={desc}>
                                                    {desc}
                                                </div>
                                            ))}
                                            {item.descriptions?.length > 1 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{item.descriptions.length - 1} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {item.images?.length > 0 ? (
                                                item.images.slice(0, 3).map((imageData: any, imgIndex: number) => {
                                                    // Handle both old and new format
                                                    const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;
                                                    const imageUrl = typeof imageData === 'string' ? null : imageData.url;

                                                    return (
                                                        <TooltipProvider key={imgIndex}>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                                                        {imageUrl ? (
                                                                            <img
                                                                                src={imageUrl}
                                                                                alt={`Image ${imgIndex + 1}`}
                                                                                className="w-full h-full object-cover"
                                                                                onError={(e) => {
                                                                                    e.currentTarget.style.display = 'none';
                                                                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                                                                }}
                                                                            />
                                                                        ) : null}
                                                                        <div className={`w-full h-full flex items-center justify-center text-center text-xs text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                                                            <div>
                                                                                <ImageIcon className="w-4 h-4 mx-auto mb-1" />
                                                                                <span className="text-[8px] leading-none">
                                                                                    {resourceName && resourceName.length > 8 ? resourceName.substring(0, 8) + '...' : resourceName || 'No name'}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top" className="max-w-xs bg-white">
                                                                    <div className="text-center">
                                                                        {imageUrl && (
                                                                            <div className="mt-2">
                                                                                <img
                                                                                    src={imageUrl}
                                                                                    alt={`Preview ${imgIndex + 1}`}
                                                                                    className="max-w-[500px] max-h-[500px] object-cover rounded border"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    );
                                                })
                                            ) : (
                                                <div className="text-sm text-muted-foreground">No images</div>
                                            )}
                                            {item.images?.length > 3 && (
                                                <div className="w-12 h-12 bg-gray-200 rounded border flex items-center justify-center">
                                                    <span className="text-xs font-medium text-gray-600">
                                                        +{item.images.length - 3}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-sm">
                                            {item.videos?.length || 0} videos
                                        </div>
                                    </TableCell>
                                    <TableCell className="pl-0">
                                        <div className="flex justify-end items-center gap-3">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleEditCreative(item)}>
                                                            <Edit2Icon className="w-1 h-1" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Edit</TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button size="icon" variant="ghost" className="w-4 h-4" onClick={() => handleRemoveCreative(item.id)}>
                                                            <TrashIcon className="w-1 h-1" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Remove</TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <DrawerCreative
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                onSubmit={handleSubmitCreative}
                editData={editingCreative}
                mode={drawerMode}
            />
        </div>
    );
};
