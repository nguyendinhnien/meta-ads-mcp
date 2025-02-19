import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TaskConfig } from "@/lib/types";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useEffect, useRef } from "react";

export const Item = ({ item, id }: { item: TaskConfig; id: number }) => {

  // Get current height of the item
  const [height, setHeight] = useState(0);
  const divRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = divRef.current;
    if (node) {
      setHeight(node.getBoundingClientRect().height);
    }
  }, []);

  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });
  const style = {
    //  CSS.Transform làm cho item bị to/nhỏ dẹp ra nên dùng Translate
    // transform: CSS.Transform.toString(transform),
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <div className="py-3 px-4 rounded-lg border bg-card text-card-foreground transition shadow-xs hover:shadow-lg cursor-pointer">
        <div>{item.title}</div>
        <div className="flex gap-2 items-center justify-between mt-2">
          <Avatar className="w-7 h-7">
            <AvatarImage src={item.avatar} alt={item.displayName} />
            <AvatarFallback></AvatarFallback>
          </Avatar>
          <div className="text-sm text-slate-400">{item.date_str}</div>
        </div>
      </div>
    </div>
  );
};
