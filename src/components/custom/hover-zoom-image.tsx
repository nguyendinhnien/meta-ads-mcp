// Popover/hover card integration + zoom out effect
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"; // or Hover Card
import Image from "next/image";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { cn } from "@/lib/utils";

export default function HoverZoomImage({ width, height, src, alt, hideHover }: { width: number, height: number, src: string, alt: string, hideHover?: boolean }) {
  // return if empty src
  if (!src) {
    return <div className="w-[30px] h-[30px] bg-gray-200 flex items-center justify-center rounded-lg"></div>;
  }
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <div className={cn("group inline-block rounded-lg", hideHover && "pointer-events-none")} style={{ width: `${width}px`, height: `${height}px`, overflow: 'hidden' }}>
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className={cn("transition-transform duration-300 group-hover:scale-90 rounded-lg shadow-md", hideHover && "group-hover:scale-100")}

          />
        </div>
      </HoverCardTrigger>
      <HoverCardContent className="w-fit">
        <img
          src={src}
          alt={alt}
          className="max-w-48 max-h-48 rounded-lg shadow-xl"
        />
      </HoverCardContent>
    </HoverCard>
  );
}
