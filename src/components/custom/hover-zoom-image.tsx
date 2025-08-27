// Popover/hover card integration + zoom out effect
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"; // or Hover Card
import Image from "next/image";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

export default function HoverZoomImage({ width, height, src, alt }:{width: number, height: number, src: string, alt: string}) {
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <div className="group inline-block rounded-lg" style={{ width: `${width}px`, height: `${height}px`, overflow: 'hidden' }}>
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className="transition-transform duration-300 group-hover:scale-90 rounded-lg shadow-md"

          />
        </div>
      </HoverCardTrigger>
      <HoverCardContent className="w-fit">
        <img
          src={src}
          alt={alt}
          className="w-48 h-auto rounded-lg shadow-xl"
        />
      </HoverCardContent>
    </HoverCard>
  );
}
