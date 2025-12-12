"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useKeys } from "@/providers/keys-provider";

interface ContentGeneratorProps {
    workspaceCode: string;
    adAccountId: string;
    formData: {
        headlines: string[];
        descriptions: string[];
    };
    onApplyContent: (content: string, field: 'headlines' | 'descriptions') => void;
}

export const ContentGenerator: React.FC<ContentGeneratorProps> = ({
    workspaceCode,
    adAccountId,
    formData,
    onApplyContent
}) => {
    const { keys } = useKeys();
    // Content generation states
    const [contentType, setContentType] = useState("all");
    const [contentPrompt, setContentPrompt] = useState("");
    const [selectedLanguage, setSelectedLanguage] = useState("");
    const [generatedContent, setGeneratedContent] = useState<any>(null);
    const [translatedContent, setTranslatedContent] = useState<any>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [filteredLanguageOptions, setFilteredLanguageOptions] = useState<any>([]);
    const [contentTranslationLanguage, setContentTranslationLanguage] = useState<string>("none");
    // Get language options
    const languageOptions = keys?.googleLanguages || [];
    useEffect(() => {
        setFilteredLanguageOptions(languageOptions);
    }, []);
    const { generateContent, translateContent } = useApiGGAsset();

    const handleTranslateContent = useCallback(async () => {
        if (!contentTranslationLanguage || contentTranslationLanguage === "none") {
            return;
        }
        if (!generatedContent) {
            return;
        }
        const result = await translateContent({
            workspaceCode,
            adAccountId,
            content: JSON.stringify(generatedContent),
            language: contentTranslationLanguage,
        });
        if (result && result.success) {
            setTranslatedContent(result.data);
            toast.success("Content translated successfully!");
        } else {
            toast.error("No content translated");
        }
    }, [contentTranslationLanguage, generatedContent, workspaceCode, adAccountId, translateContent]);

    useEffect(() => {
        if (contentTranslationLanguage && contentTranslationLanguage !== "none" && generatedContent) {
            handleTranslateContent();
        }
    }, [contentTranslationLanguage, generatedContent]);

    const handleGenerateContent = async () => {
        if (!contentPrompt.trim()) {
            toast.error("Please enter a prompt");
            return;
        }

        if (!workspaceCode.trim()) {
            toast.error("Missing workspace code");
            return;
        }

        if (!selectedLanguage) {
            toast.error("Please select a language");
            return;
        }

        // Get language label from selected language ID
        const selectedLang = languageOptions.find(lang => lang.value === selectedLanguage);
        if (!selectedLang) {
            toast.error("Invalid language selection");
            return;
        }

        setIsGenerating(true);
        try {
            const result = await generateContent({
                workspaceCode,
                adAccountId,
                contentType,
                prompt: contentPrompt.trim(),
                language: selectedLang.label, // Use language label instead of ID
            });

            if (result && result.success) {
                setGeneratedContent(result.data);
                setTranslatedContent(null); // Clear translation when new content is generated
                toast.success("Content generated successfully!");
            } else {
                toast.error("No content generated");
            }
        } catch (error) {
            console.error("Error generating content:", error);
            toast.error("Failed to generate content");
        } finally {
            setIsGenerating(false);
        }
    };

    const getLengthColor = (length: number, maxLength: number) => {
        if (length > maxLength) {
            return 'text-red-600'; // Over limit
        } else {
            return 'text-green-600'; // OK
        }
    };

    const applyGeneratedContent = (content: string, field: 'headlines' | 'descriptions') => {
        const maxItems = field === 'headlines' ? 5 : 5; // Both have max 5 items
        const currentItems = formData[field];

        // Check if content already exists (case-insensitive)
        const isDuplicate = currentItems.some(item =>
            item.trim().toLowerCase() === content.trim().toLowerCase()
        );

        if (isDuplicate) {
            toast.error(`This ${field.slice(0, -1)} already exists in the ${field} section`);
            return;
        }

        // Find first empty field to fill
        const firstEmptyIndex = currentItems.findIndex(item => item.trim() === '');

        if (firstEmptyIndex !== -1) {
            // Fill the first empty field
            onApplyContent(content, field);
            toast.success(`Generated ${field.slice(0, -1)} applied to empty field`);
        } else if (currentItems.length < maxItems) {
            // Append new item if not at maximum
            onApplyContent(content, field);
            toast.success(`Generated ${field.slice(0, -1)} appended to ${field}`);
        } else {
            // Already at maximum
            toast.error(`${field.charAt(0).toUpperCase() + field.slice(1)} section is full (maximum ${maxItems} items)`);
        }
    };

    return (
        <div className="space-y-4">
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="content-type" className="text-sm font-medium">Content Type</Label>
                        <Select value={contentType} onValueChange={setContentType}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select content type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Headlines & Descriptions</SelectItem>
                                <SelectItem value="headlines">Headlines</SelectItem>
                                <SelectItem value="descriptions">Descriptions</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <Label htmlFor="language" className="text-sm font-medium">Language</Label>
                        <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select language" />
                            </SelectTrigger>
                            <SelectContent>
                                <div className="p-2 border-b">
                                    <Input
                                        placeholder="Search languages..."
                                        className="h-8 text-sm"
                                        onChange={(e) => {
                                            const searchTerm = e.target.value.toLowerCase();
                                            if (searchTerm === '') {
                                                setFilteredLanguageOptions(languageOptions);
                                            } else {
                                                const filtereds = languageOptions.filter(lang =>
                                                    lang.label.toLowerCase().startsWith(searchTerm)
                                                );
                                                setFilteredLanguageOptions(filtereds);
                                            }
                                        }}
                                    />
                                </div>
                                {filteredLanguageOptions.map((lang: any) => (
                                    <SelectItem key={lang.value} value={lang.value}>
                                        {lang.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div>
                    <Label htmlFor="content-prompt" className="text-sm font-medium">Prompt</Label>
                    <Textarea
                        id="content-prompt"
                        placeholder="Describe what kind of content you want to generate..."
                        className="min-h-[100px]"
                        value={contentPrompt}
                        onChange={(e) => setContentPrompt(e.target.value)}
                    />
                </div>

                <Button
                    className="w-full"
                    onClick={handleGenerateContent}
                    disabled={isGenerating || !contentPrompt.trim() || !selectedLanguage}
                >
                    {isGenerating ? "Generating..." : "Generate Content"}
                </Button>

                {/* Generated Content Display */}
                {generatedContent && (
                    <div className="space-y-4 mt-6 p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between">
                            <h3 className="font-medium text-gray-900">Generated Content</h3>
                            <Select value={contentTranslationLanguage} onValueChange={setContentTranslationLanguage}>
                                <SelectTrigger className="w-[200px]">
                                    <SelectValue placeholder="Filter" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No translation</SelectItem>
                                    <SelectItem value="english">Translate to English</SelectItem>
                                    <SelectItem value="vietnamese">Translate to Vietnamese</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {generatedContent.headlines && generatedContent.headlines.length > 0 && (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium text-gray-700">Headlines</Label>
                                {generatedContent.headlines.map((headline: string, index: number) => {
                                    const isDuplicate = formData.headlines.some(item =>
                                        item.trim().toLowerCase() === headline.trim().toLowerCase()
                                    );
                                    const translatedHeadline = translatedContent?.headlines?.[index];
                                    return (
                                        <div key={index} className="flex flex-col p-2 bg-white rounded border">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-gray-800 flex-1">{headline}</span>
                                                <div className="flex items-center gap-2 ml-2">
                                                    <span className={`text-xs ${getLengthColor(headline.length, 30)}`}>
                                                        {headline.length} / 30
                                                    </span>
                                                    <Button
                                                        size="sm"
                                                        variant={isDuplicate ? "ghost" : "outline"}
                                                        onClick={() => applyGeneratedContent(headline, 'headlines')}
                                                        disabled={isDuplicate}
                                                    >
                                                        {isDuplicate ? "Applied" : "Apply"}
                                                    </Button>
                                                </div>
                                            </div>
                                            {translatedHeadline && contentTranslationLanguage !== "none" && (
                                                <div className="mt-1 pt-1 border-t border-gray-200">
                                                    <span className="text-xs text-gray-600">{translatedHeadline}</span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {generatedContent.descriptions && generatedContent.descriptions.length > 0 && (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium text-gray-700">Descriptions</Label>
                                {generatedContent.descriptions.map((description: string, index: number) => {
                                    const isDuplicate = formData.descriptions.some(item =>
                                        item.trim().toLowerCase() === description.trim().toLowerCase()
                                    );
                                    const translatedDescription = translatedContent?.descriptions?.[index];
                                    return (
                                        <div key={index} className="flex flex-col p-2 bg-white rounded border">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-gray-800 flex-1">{description}</span>
                                                <div className="flex items-center gap-2 ml-2">
                                                    <span className={`text-xs ${getLengthColor(description.length, 90)}`}>
                                                        {description.length} / 90
                                                    </span>
                                                    <Button
                                                        size="sm"
                                                        variant={isDuplicate ? "ghost" : "outline"}
                                                        onClick={() => applyGeneratedContent(description, 'descriptions')}
                                                        disabled={isDuplicate}
                                                    >
                                                        {isDuplicate ? "Applied" : "Apply"}
                                                    </Button>
                                                </div>
                                            </div>
                                            {translatedDescription && contentTranslationLanguage !== "none" && (
                                                <div className="mt-1 pt-1 border-t border-gray-200">
                                                    <span className="text-xs text-gray-600">{translatedDescription}</span>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
