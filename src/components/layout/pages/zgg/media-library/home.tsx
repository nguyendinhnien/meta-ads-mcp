"use client";

import { Suspense, useState } from "react";
import { Header } from "./header";
import { ImageLibrary } from "./imageLibrary";
import { VideoLibrary } from "./videoLibrary";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const GGMediaLibrarySection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

function MainComponent() {
    return (
        <>
            <Header />
            <div className="p-6">
                <Tabs defaultValue="image" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="image">Hình ảnh</TabsTrigger>
                        <TabsTrigger value="video">Video</TabsTrigger>
                    </TabsList>
                    <TabsContent value="image" className="mt-6">
                        <ImageLibrary />
                    </TabsContent>
                    <TabsContent value="video" className="mt-6">
                        <VideoLibrary />
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
};