"use client";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useKeys } from "@/providers/keys-provider";
import AvatarCircles from "@/components/ui/avatar-circles";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Item } from "@/components/layout/pages/workspace/Item";
import { TaskConfig } from "@/lib/types";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  restrictToVerticalAxis,
  restrictToWindowEdges
} from '@dnd-kit/modifiers';

export const BoardCampaigns = ({ id }: { id: string }) => {
  const { keys, setKeys } = useKeys();

  const avatarUrls = [
    "https://avatars.githubusercontent.com/u/16860528",
    "https://avatars.githubusercontent.com/u/20110627",
    "https://avatars.githubusercontent.com/u/106103625",
    "https://avatars.githubusercontent.com/u/59228569",
  ];

  const [items, setItems] = useState([1, 2, 3]);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: any) {
    const { active, over } = event;

    if (active.id !== over.id) {
      setItems((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }

    setActiveId(null);
  }
  const [activeId, setActiveId] = useState<number | null>(null);

  function handleDragStart(event: any) {
    setActiveId(event.active.id);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart} onDragEnd={handleDragEnd}
      modifiers={[restrictToVerticalAxis, restrictToWindowEdges]}
    >
      <div className="flex flex-1 flex-row gap-4 mx-4 mb-4 p-4 min-h-[100vh] rounded-xl bg-muted/30 md:min-h-min">
        <div className="w-[280px]">
          <div className="px-4 py-2 rounded-lg bg-yellow-50 shadow-sm">New</div>
          <div className="flex flex-col gap-4 mt-4">
            <SortableContext
              items={items}
              strategy={verticalListSortingStrategy}
            >
              <Item
                id={1}
                item={
                  {
                    title: "Gửi database của tool zpAssets",
                    displayName: "@quangdn3",
                    avatar: "https://github.com/shadcn.png",
                    date_str: "12 - 14 Nov (3d)",
                  } as TaskConfig
                }
              />
              <Item
                id={2}
                item={
                  {
                    title:
                      "Tạo nơi lưu trữ và download video mp4 cho sếp YenBT",
                    displayName: "@quangdn3",
                    avatar: "https://github.com/shadcn.png",
                    date_str: "10 - 24 Nov (12d)",
                  } as TaskConfig
                }
              />
            </SortableContext>
          </div>
        </div>
        <div className="w-[280px]">
          <div className="px-4 py-2 rounded-lg bg-emerald-50 shadow-sm">
            Planed
          </div>
          <div className="flex flex-col gap-4 mt-4">
            <Item
              id={3}
              item={
                {
                  title: "[DataLog] Tạo bitool-hn2.zingplay.com cho BITool",
                  displayName: "@quangdn3",
                  avatar: "https://github.com/shadcn.png",
                  date_str: "20 - 24 Nov (4d)",
                } as TaskConfig
              }
            />
          </div>
        </div>
        <div className="w-[280px]">
          <div className="px-4 py-2 rounded-lg bg-emerald-50 shadow-sm">
            In progress
          </div>
          <div className="flex flex-col gap-4 mt-4">
            <Item
              id={4}
              item={
                {
                  title: "ACL webpay game TrucoPro",
                  displayName: "@quangdn3",
                  avatar: "https://github.com/shadcn.png",
                  date_str: "20 - 24 Nov (4d)",
                } as TaskConfig
              }
            />
          </div>
        </div>
        <div className="w-[280px]">
          <div className="px-4 py-2 rounded-lg bg-emerald-50 shadow-sm">
            In review
          </div>
          <div className="flex flex-col gap-4 mt-4">
            <Item
              id={5}
              item={
                {
                  title: "Post Happy new year 2024 - Round 2",
                  displayName: "@quangdn3",
                  avatar: "https://github.com/shadcn.png",
                  date_str: "20 - 24 Nov (4d)",
                } as TaskConfig
              }
            />
          </div>
        </div>
        <div className="w-[280px]">
          <div className="px-4 py-2 rounded-lg bg-purple-50 shadow-sm">
            Completed
          </div>
          <div className="flex flex-col gap-4 mt-4">
            <Item
              id={6}
              item={
                {
                  title: "Mua vật tư cuối năm",
                  displayName: "@quangdn3",
                  avatar: "https://github.com/shadcn.png",
                  date_str: "20 - 24 Nov (4d)",
                } as TaskConfig
              }
            />
          </div>
        </div>
      </div>
      {/* <DragOverlay>
        {activeId ? (
          <Item
          id={6}
          item={
            {
              title: "Mua vật tư cuối năm",
              displayName: "@quangdn3",
              avatar: "https://github.com/shadcn.png",
              date_str: "20 - 24 Nov (4d)",
            } as TaskConfig
          }
        />
        ): null}
      </DragOverlay> */}
    </DndContext>
  );
  /* return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
      <div className="grid auto-rows-min gap-4 md:grid-cols-3">
        <div className="aspect-video rounded-xl bg-muted/50" />
        <div className="aspect-video rounded-xl bg-muted/50" />
        <div className="aspect-video rounded-xl bg-muted/50" />
      </div>
      <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min" />
    </div>
  ); */
};
