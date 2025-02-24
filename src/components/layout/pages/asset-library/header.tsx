"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { Separator } from "@/components/ui/separator";
import { useSearchParams } from "next/navigation";
import { FileAssetConfig } from "@/lib/types";
import UploadSection from "./upload-section";

export const Header = () => {
  const { isLoading, createAsset } = useApiAsset();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const workspaceCode = params.get("workspaceCode") ?? "";

  const handleChangeStatus = (status: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("status", status);
    window.history.pushState({}, "", url.toString());
  };

  const handleCreateAsset = async (files: FileAssetConfig[]) => {
    await Promise.all(
      files.map(async (file) => {
        await createAsset(workspaceCode, file);
      }),
    );

    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("rand", Math.random().toString());
    window.history.pushState({}, "", url.toString());
  };

  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hiddenX md:blockX">
                  <BreadcrumbLink href={`/fb/campaigns/?workspaceCode=${workspaceCode}`}>
                    Facebook Ad
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Asset Library</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
      </div>
      <div className="mb-4 flex items-center gap-2 px-4">
        <div>Filter:</div>
        <Select defaultValue={"all"} onValueChange={handleChangeStatus}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="all" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
        <UploadSection
          workspaceCode={workspaceCode}
          disabled={isLoading}
          multiple={true}
          filesExist={[]}
          onSave={(files) => handleCreateAsset(files)}
        />
      </div>
    </header>
  );
};
