import { AssetConfig } from "@/lib/types";
import React, { useState, useMemo } from "react";

// type Asset = {
//   id: string;
//   name: string;
//   tags: string[];
// };

type AssetTagEditorProps = {
  selectedAssets: AssetConfig[];
  onAddAssets: (updated: AssetConfig[], tagToChanged: string) => void;
  onRemoveAssets: (updated: AssetConfig[], tagToChanged: string) => void;

};

const AssetTagEditor: React.FC<AssetTagEditorProps> = ({
  selectedAssets,
  onAddAssets,
  onRemoveAssets,
}) => {
  const [inputValue, setInputValue] = useState("");

  // Tìm tag chung giữa các asset
  const commonTags = useMemo(() => {
    if (selectedAssets.length === 0) return [];
    return selectedAssets
      .map((a) => a.tags.map((t) => t.toLowerCase()))
      .reduce((acc, tags) => acc.filter((t) => tags.includes(t)));
  }, [selectedAssets]);
//   console.log("commonTags", commonTags);

  // Thêm tag vào tất cả asset
  const addTag = (tag: string) => {
    const cleaned = tag.trim().toLowerCase();
    if (!cleaned) return;

    // const updated = selectedAssets.map((asset) => ({
    //   ...asset,
    //   tags: asset.tags.includes(cleaned)
    //     ? asset.tags
    //     : [...asset.tags, cleaned],
    // }));
    onAddAssets(selectedAssets,tag);
    setInputValue("");
  };

  // Xóa tag khỏi tất cả asset
  const removeTag = (tagToRemove: string) => {
    // const updated = selectedAssets.map((asset) => ({
    //   ...asset,
    //   tags: asset.tags.filter((t) => t.toLowerCase() !== tagToRemove),
    // }));
    onRemoveAssets(selectedAssets,tagToRemove);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag(inputValue);
    }
  };

  return (
    <div >
      {/* <h3 className="font-bold mb-2">Chỉnh sửa tag cho các asset đã chọn</h3> */}

      {/* Hiển thị các tag chung */}
      <div className="flex flex-wrap items-center border px-2 py-1 rounded mb-2 min-h-[48px]">
        {commonTags.map((tag) => (
          <span
            key={tag}
            className="border px-2 py-1 mr-2 mb-1 rounded-sm flex items-center"
          >
            {tag}
            <button
              onClick={() => removeTag(tag)}
              className="ml-1 text-gray-500 font-bold"
            >
              ×
            </button>
          </span>
        ))}

        <input
          type="text"
          className="flex-1 min-w-[100px] p-1 outline-none"
          placeholder="Thêm tag mới..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
    </div>
  );
};

export default AssetTagEditor;
