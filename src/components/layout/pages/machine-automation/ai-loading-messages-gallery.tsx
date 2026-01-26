"use client";

import { useState, useEffect } from "react";
import { SparklesIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const aiLoadingMessages = [
  "✨ Crafting creative concepts...",
  "🎨 Generating unique creative ideas...",
  "🧠 Building innovative strategies...",
  "💡 Designing creative solutions...",
  "🚀 Creating your content structure...",
  "🎯 Optimizing creative outputs...",
  "🔮 Exploring creative opportunities...",
  "⚡ Processing creative elements...",
  "🌟 Developing compelling concepts...",
  "🎭 Generating creative variations...",
  "📊 Average generation time: 30-45 seconds",
  "☕ Quality creativity takes time...",
  "🎪 Preparing creative content for you...",
  "🔄 Almost ready, finalizing creativity...",
];

export function AILoadingMessagesGenerate() {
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
