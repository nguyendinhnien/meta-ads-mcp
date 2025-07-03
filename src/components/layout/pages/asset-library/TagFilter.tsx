"use client";
import React, { useState, useRef, useMemo } from "react";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty, CommandGroup } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { XIcon, TagIcon, CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = {
  id: number;
  title: string;
  tags: string[];
};

const items: Item[] = [
  { id: 1, title: "React cơ bản", tags: ["react", "frontend"] },
  { id: 2, title: "TypeScript nâng cao", tags: ["typescript", "frontend"] },
  { id: 3, title: "Thiết kế UI", tags: ["design", "ux"] },
  { id: 4, title: "Node.js backend", tags: ["nodejs", "backend"] },
];

const knownTags = Array.from(
  new Set(items.flatMap((item) => item.tags.map((tag) => tag.toLowerCase())))
);

export type TagFilterProps = {
  value?: string[];
  onTagChanged?: (tags: string[]) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

const TagFilter: React.FC<TagFilterProps> = ({
  value,
  onTagChanged,
  placeholder = "Filter by tag...",
  className,
  disabled,
}) => {
  const [internalTags, setInternalTags] = useState<string[]>([]);
  const filterTags = value ?? internalTags;
  const setFilterTags = (tags: string[]) => {
    if (!value) setInternalTags(tags);
    onTagChanged?.(tags);
  };

  const [inputValue, setInputValue] = useState("");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Memoized suggestions
  const suggestions = useMemo(
    () =>
      knownTags.filter(
        (tag) =>
          tag.includes(inputValue.toLowerCase()) &&
          !filterTags.includes(tag)
      ),
    [inputValue, filterTags]
  );

  // Add tag (from input or suggestion)
  const addTag = (tag: string) => {
    const cleaned = tag.trim().toLowerCase();
    if (!cleaned || filterTags.includes(cleaned)) return;
    setFilterTags([...filterTags, cleaned]);
    setInputValue("");
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  // Remove tag
  const removeTag = (tagToRemove: string) => {
    const updated = filterTags.filter((tag) => tag !== tagToRemove);
    setFilterTags(updated);
  };

  // Keyboard support
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      addTag(inputValue);
    }
    if (
      e.key === "Backspace" &&
      !inputValue &&
      filterTags.length > 0
    ) {
      removeTag(filterTags[filterTags.length - 1]);
    }
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      // Focus first suggestion
      setTimeout(() => {
        document
          .getElementById("tagfilter-popover-list")
          ?.querySelector<HTMLElement>('[role="option"]')
          ?.focus();
      }, 0);
    }
  };

  // Focus management
  const handleInputClick = () => {
    if (!disabled) setPopoverOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  // Accessibility: close menu on blur, but allow click on menu
  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setTimeout(() => {
      if (
        !document.activeElement ||
        !document
          .getElementById("tagfilter-popover-list")
          ?.contains(document.activeElement)
      ) {
        setPopoverOpen(false);
      }
    }, 100);
  };

  return (
    <div className={cn("w-full max-w-lg", className)} aria-disabled={disabled}>
      <div
        className={cn(
          "flex flex-wrap items-center border px-2 py-1 rounded min-h-[38px] bg-white dark:bg-zinc-900 transition-colors",
          disabled
            ? "opacity-60 pointer-events-none"
            : "hover:border-blue-400 focus-within:border-blue-500"
        )}
        tabIndex={-1}
      >
        <TagIcon className="text-gray-400 mr-2 shrink-0" size={18} />
        {filterTags.map((tag) => (
          <span
            key={tag}
            className="rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 px-2 py-1 flex items-center mr-2 mb-1 text-xs font-medium"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="ml-1 text-gray-500 hover:text-red-500"
              tabIndex={-1}
              aria-label={`Remove tag ${tag}`}
            >
              <XIcon size={14} />
            </button>
          </span>
        ))}

        <Popover open={false} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <input
              ref={inputRef}
              type="text"
              className={cn(
                "flex-1 min-w-[100px] p-1 outline-none bg-transparent text-sm",
                "placeholder:text-gray-400 dark:placeholder:text-zinc-500"
              )}
              placeholder={placeholder}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onClick={handleInputClick}
              onFocus={handleInputClick}
              onBlur={handleInputBlur}
              disabled={disabled}
              autoComplete="off"
              aria-label="Tag filter input"
            />
          </PopoverTrigger>
          <PopoverContent
            className="w-[220px] max-h-60 overflow-y-auto p-0"
            align="start"
            sideOffset={4}
          >
            <Command>
              <CommandInput
                ref={inputRef}
                value={inputValue}
                onValueChange={setInputValue}
                placeholder="Tìm hoặc thêm tag..."
                className="h-9"
                autoFocus
              />
              <CommandList id="tagfilter-popover-list">
                <CommandEmpty>
                  <span className="block px-3 py-2 text-gray-500 text-sm">
                    Không có tag phù hợp. Nhấn <kbd>Enter</kbd> để thêm mới.
                  </span>
                </CommandEmpty>
                <CommandGroup>
                  {suggestions.map((tag) => (
                    <CommandItem
                      key={tag}
                      value={tag}
                      onSelect={() => addTag(tag)}
                      className="cursor-pointer flex items-center"
                    >
                      {tag}
                      {filterTags.includes(tag) && (
                        <CheckIcon className="ml-2 w-4 h-4 text-blue-500" />
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
};

export default TagFilter;