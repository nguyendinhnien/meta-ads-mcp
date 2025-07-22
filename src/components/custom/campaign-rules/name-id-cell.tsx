"use client";

import { cn } from "@/lib/utils";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

export interface NameIdCellProps {
  name: string;
  id: string;
  maxLength?: number;
  className?: string;
}

function NameIdCell({ name = "", id = "", maxLength = 50, className, ...props }: NameIdCellProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const truncateText = (text: string, maxLen: number): string => {
    if (!text) return "";
    return text.length > maxLen ? text.substring(0, maxLen) + "..." : text;
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const CopyButton = ({
    text,
    field,
    size = 12,
  }: {
    text: string;
    field: string;
    size?: number;
  }) => (
    <button
      onClick={(e) => {
        e.stopPropagation();
        copyToClipboard(text, field);
      }}
      className="ml-1 rounded p-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:bg-gray-100"
      title={`Copy ${field}`}
    >
      {copiedField === field ? (
        <CheckIcon size={size} className="text-green-600" />
      ) : (
        <CopyIcon size={size} className="text-gray-500" />
      )}
    </button>
  );

  return (
    <div className={cn(className)} {...props}>
      {/* Name Row */}
      <div className="group flex items-center" hidden={!name}>
        <div
          className="cursor-pointer font-medium whitespace-nowrap"
          title={name?.length > maxLength ? name : ""}
          onClick={() => copyToClipboard(name, "name")}
        >
          {truncateText(name, maxLength)}
        </div>
        <CopyButton text={name} field="name" />
      </div>

      {/* ID Row */}
      <div className="group flex items-center" hidden={!id}>
        <div
          className="text-muted-foreground cursor-pointer text-xs font-normal whitespace-nowrap"
          title={id?.length > maxLength ? `ID: ${id}` : ""}
          onClick={() => copyToClipboard(id, "id")}
        >
          ID: {truncateText(id, maxLength - 4)} {/* -4 for "ID: " prefix */}
        </div>
        <CopyButton text={id} field="id" />
      </div>
    </div>
  );
}

NameIdCell.displayName = "NameIdCell";
export default NameIdCell;
