"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { UploadIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

interface DrawerUploadCreativeProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUpload: (data: any) => void;
}

export const DrawerUploadCreative: React.FC<DrawerUploadCreativeProps> = ({
    open,
    onOpenChange,
    onUpload
}) => {
    const [uploadData, setUploadData] = useState({
        name: "",
        description: "",
        files: [] as File[]
    });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        setUploadData(prev => ({
            ...prev,
            files: [...prev.files, ...files]
        }));
    };

    const removeFile = (index: number) => {
        setUploadData(prev => ({
            ...prev,
            files: prev.files.filter((_, i) => i !== index)
        }));
    };

    const handleSubmit = () => {
        if (!uploadData.name.trim()) {
            toast.error("Please enter a name");
            return;
        }
        if (uploadData.files.length === 0) {
            toast.error("Please select at least one file");
            return;
        }

        onUpload(uploadData);
        toast.success("Upload successful!");
        
        // Reset form
        setUploadData({
            name: "",
            description: "",
            files: []
        });
    };

    const handleClose = () => {
        setUploadData({
            name: "",
            description: "",
            files: []
        });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Upload Creative Assets</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="name">Name</Label>
                        <Input
                            id="name"
                            placeholder="Enter creative name"
                            value={uploadData.name}
                            onChange={(e) => setUploadData(prev => ({ ...prev, name: e.target.value }))}
                        />
                    </div>
                    
                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            placeholder="Enter description (optional)"
                            value={uploadData.description}
                            onChange={(e) => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                        />
                    </div>
                    
                    <div>
                        <Label>Files</Label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
                            <div className="mt-4">
                                <Input
                                    type="file"
                                    multiple
                                    accept="image/*,video/*"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="file-upload"
                                />
                                <Label htmlFor="file-upload" className="cursor-pointer">
                                    <span className="text-sm font-medium text-blue-600 hover:text-blue-500">
                                        Click to upload
                                    </span>
                                    <span className="text-sm text-gray-500"> or drag and drop</span>
                                </Label>
                                <p className="text-xs text-gray-500 mt-1">
                                    Images, videos up to 10MB
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    {/* File List */}
                    {uploadData.files.length > 0 && (
                        <div className="space-y-2">
                            <Label>Selected Files ({uploadData.files.length})</Label>
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                                {uploadData.files.map((file, index) => (
                                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                        <span className="text-sm truncate flex-1">{file.name}</span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeFile(index)}
                                            className="ml-2"
                                        >
                                            <XIcon className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                
                <DialogFooter>
                    <Button variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit}>
                        Upload
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 