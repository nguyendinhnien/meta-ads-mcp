"use client";

import { useState, useEffect } from "react";
import { SparklesIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const aiLoadingMessages = [
  "✨ Generating creative ideas for you...",
  "🎨 AI is crafting unique concepts...",
  "🧠 Analyzing your inputs and style preferences...",
  "💡 Brainstorming innovative strategies...",
  "🚀 Building your creative tree structure...",
  "🎯 Optimizing ideas for maximum impact...",
  "🔮 Exploring creative possibilities...",
  "⚡ Processing visual references...",
  "🌟 Designing compelling narratives...",
  "🎭 Generating diverse creative angles...",
  "📊 Average generation time: 40-75 seconds",
  "☕ Great ideas take time to brew...",
  "🎪 Preparing something amazing for you...",
  "🔄 Almost there, finalizing concepts...",
];

export function AILoadingMessages() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false);

      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % aiLoadingMessages.length);
        setIsVisible(true);
      }, 500);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      <SparklesIcon className="w-12 h-12 text-primary/50 animate-pulse" />
      <div className="h-8 flex items-center justify-center">
        <p
          className={cn(
            "text-lg transition-all duration-500 ease-in-out",
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          )}
        >
          {aiLoadingMessages[currentIndex]}
        </p>
      </div>

    </div>
  );
}
