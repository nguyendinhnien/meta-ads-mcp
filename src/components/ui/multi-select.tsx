"use client";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { CheckIcon, SearchIcon } from "lucide-react";

export type MultiSelectOption = { label: string; value: string };

export interface MultiSelectProps {
    options: MultiSelectOption[];
    values: string[];
    onChange: (selected: string[]) => void;
    placeholder?: string;
    className?: string;
    renderValue?: (selected: string[]) => React.ReactNode;
    dropdownClassName?: string;
    optionRender?: (props: { option: MultiSelectOption; checked: boolean }) => React.ReactNode;
    searchPlaceholder?: string;
    maxDisplayItems?: number;
    showAsTags?: boolean;
    // Batch selections and only commit via onChange when the dropdown closes.
    // Avoids one refetch per toggle when onChange triggers data loading.
    applyOnClose?: boolean;
}

const sameSet = (a: string[], b: string[]) => {
    if (a.length !== b.length) return false;
    const sb = new Set(b);
    return a.every((v) => sb.has(v));
};

export const MultiSelect: React.FC<MultiSelectProps> = ({
    options,
    values,
    onChange,
    placeholder = "Select...",
    className = "",
    renderValue,
    dropdownClassName = "",
    optionRender,
    searchPlaceholder = "Search...",
    maxDisplayItems = 3,
    showAsTags = false,
    applyOnClose = false,
}) => {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);
    const [pendingValues, setPendingValues] = useState<string[] | null>(null);
    const [appliedPhase, setAppliedPhase] = useState<"idle" | "visible" | "fading">("idle");

    const effectiveValues = applyOnClose && pendingValues !== null ? pendingValues : values;
    const hasPendingChanges =
        applyOnClose && pendingValues !== null && !sameSet(pendingValues, values);

    useEffect(() => {
        if (appliedPhase === "idle") return;
        const delay = appliedPhase === "visible" ? 1000 : 500;
        const next = appliedPhase === "visible" ? "fading" : "idle";
        const t = setTimeout(() => setAppliedPhase(next), delay);
        return () => clearTimeout(t);
    }, [appliedPhase]);

    useEffect(() => {
        if (!open) return;
        const handleClick = (e: MouseEvent) => {
            if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [open]);

    // Snapshot on open; commit-or-discard on close.
    useEffect(() => {
        if (!applyOnClose) return;
        if (open) {
            setPendingValues(values);
            return;
        }
        if (pendingValues !== null) {
            if (!sameSet(pendingValues, values)) {
                onChange(pendingValues);
                setAppliedPhase("visible");
            }
            setPendingValues(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, applyOnClose]);

    const handleToggle = () => setOpen((prev) => !prev);

    const handleSelect = (value: string) => {
        if (applyOnClose) {
            setPendingValues((prev) => {
                const base = prev ?? values;
                return base.includes(value)
                    ? base.filter((v) => v !== value)
                    : [...base, value];
            });
            return;
        }
        if (values.includes(value)) {
            onChange(values.filter((v) => v !== value));
        } else {
            onChange([...values, value]);
        }
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (applyOnClose && open) {
            setPendingValues([]);
            return;
        }
        onChange([]);
    };

    const filteredOptions = useMemo(() => {
        if (!search.trim()) return options;
        return options.filter((option) =>
            option.label.toLowerCase().includes(search.trim().toLowerCase())
        );
    }, [options, search]);

    const selectedOptions = useMemo(() => {
        return options.filter((option) => effectiveValues.includes(option.value));
    }, [options, effectiveValues]);

    const renderSelectedValues = () => {
        if (!effectiveValues.length) {
            return <span className="text-muted-foreground">{placeholder}</span>;
        }

        if (renderValue) {
            return renderValue(effectiveValues);
        }

        if (applyOnClose) {
            const noun = placeholder && placeholder !== "Select..."
                ? placeholder.toLowerCase()
                : "items";
            return (
                <span className="truncate text-foreground">
                    {effectiveValues.length} {noun} selected
                </span>
            );
        }

        if (showAsTags) {
            const displayItems = selectedOptions.slice(0, maxDisplayItems);
            const remainingCount = selectedOptions.length - maxDisplayItems;

            return (
                <div className="flex flex-wrap gap-1 items-center">
                    {displayItems.map((option) => (
                        <span
                            key={option.value}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-primary/10 text-primary rounded-md border"
                        >
                            {option.label}
                            <button
                                type="button"
                                className="hover:text-destructive focus:outline-none"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelect(option.value);
                                }}
                                aria-label={`Remove ${option.label}`}
                            >
                                ×
                            </button>
                        </span>
                    ))}
                    {remainingCount > 0 && (
                        <span className="text-xs text-muted-foreground">
                            +{remainingCount} more
                        </span>
                    )}
                </div>
            );
        }

        // Fallback to original text display
        const displayText = selectedOptions.map((o) => o.label).join(", ");
        return <span className="truncate">{displayText}</span>;
    };

    return (
        <div className={cn("relative", className)} ref={containerRef}>
            {appliedPhase !== "idle" && (
                <div
                    role="status"
                    aria-live="polite"
                    className={cn(
                        "pointer-events-none absolute left-full top-1 z-10 ml-2 flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 shadow-sm transition-opacity duration-500",
                        appliedPhase === "fading" ? "opacity-0" : "opacity-100"
                    )}
                >
                    <CheckIcon className="h-3 w-3" />
                    Applied
                </div>
            )}
            <div
                tabIndex={0}
                role="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                className={cn(
                    "relative flex w-full items-start justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer min-h-[2.5rem]",
                    open && "ring-2 ring-primary",
                    showAsTags && !applyOnClose && effectiveValues.length > 0 && "py-2"
                )}
                onClick={handleToggle}
                onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleToggle();
                    }
                }}
            >
                {hasPendingChanges && (
                    <span
                        aria-hidden
                        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] rounded-b-md bg-primary"
                    />
                )}
                <div className="flex-1 min-w-0">
                    {renderSelectedValues()}
                </div>
                <span className="ml-2 flex items-center gap-1 flex-shrink-0">
                    {effectiveValues.length > 0 && (
                        <span
                            className="text-muted-foreground hover:text-destructive focus:outline-none cursor-pointer"
                            onClick={e => {
                                e.stopPropagation();
                                handleClear(e as any);
                            }}
                            tabIndex={0}
                            aria-label="Clear selection"
                            onKeyDown={e => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.stopPropagation();
                                    handleClear(e as any);
                                }
                            }}
                            role="button"
                        >
                            ×
                        </span>
                    )}
                    <svg
                        className={cn("w-4 h-4 transition-transform", open && "rotate-180")}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                    >
                        <path d="M19 9l-7 7-7-7" />
                    </svg>
                </span>
            </div>
            {open && (
                <div
                    className={cn(
                        "absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg max-h-72 overflow-y-auto p-1",
                        dropdownClassName
                    )}
                >
                    <div className="flex items-center gap-2 px-2 py-2 sticky top-0 bg-popover z-10">
                        <SearchIcon className="w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full bg-transparent outline-none text-sm py-1"
                            autoFocus
                        />
                    </div>
                    <ul tabIndex={-1} role="listbox">
                        {filteredOptions.length === 0 && (
                            <li className="px-3 py-2 text-sm text-muted-foreground">No options</li>
                        )}
                        {filteredOptions.map((option) => {
                            const checked = effectiveValues.includes(option.value);
                            return (
                                <li
                                    key={option.value}
                                    className={cn(
                                        "flex cursor-pointer select-none items-center gap-2 rounded px-3 py-2 text-sm hover:bg-accent",
                                        checked && "bg-accent"
                                    )}
                                    onClick={() => handleSelect(option.value)}
                                    role="option"
                                    aria-selected={checked}
                                >
                                    {optionRender ? (
                                        optionRender({ option, checked })
                                    ) : (
                                        <>
                                            <span className="flex-1">{option.label}</span>
                                            {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                                        </>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                    {applyOnClose && (
                        <div className="sticky bottom-0 mt-1 flex items-center gap-1.5 border-t bg-popover px-3 py-2 text-[11px] text-muted-foreground">
                            <CheckIcon className="h-3 w-3" />
                            Apply on close
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
