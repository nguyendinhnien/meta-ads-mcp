"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiSearch, FiUpload, FiFilter, FiGrid, FiList, FiPlay, FiClock } from "react-icons/fi";

export const VideoLibrary = () => {
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState('');

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                            placeholder="Tìm kiếm video..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10 w-80"
                        />
                    </div>
                    <Button variant="outline" size="sm">
                        <FiFilter className="h-4 w-4 mr-2" />
                        Bộ lọc
                    </Button>
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        variant={viewMode === 'grid' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                    >
                        <FiGrid className="h-4 w-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'list' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                    >
                        <FiList className="h-4 w-4" />
                    </Button>
                    <Button>
                        <FiUpload className="h-4 w-4 mr-2" />
                        Tải lên
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {/* Placeholder videos - replace with actual data */}
                {Array.from({ length: 6 }).map((_, index) => (
                    <Card key={index} className="overflow-hidden hover:shadow-lg transition-shadow">
                        <div className="aspect-video bg-gray-200 flex items-center justify-center relative">
                            <div className="text-gray-500 text-sm">Video {index + 1}</div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-white bg-opacity-80 rounded-full p-2">
                                    <FiPlay className="h-6 w-6 text-gray-700" />
                                </div>
                            </div>
                        </div>
                        <CardContent className="p-3">
                            <div className="text-sm font-medium">video_{index + 1}.mp4</div>
                            <div className="text-xs text-gray-500 flex items-center space-x-2">
                                <FiClock className="h-3 w-3" />
                                <span>00:30</span>
                                <span>•</span>
                                <span>15.2 MB</span>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="text-center text-gray-500 py-8">
                Chưa có video nào được tải lên
            </div>
        </div>
    );
}; 