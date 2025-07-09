import { useState, forwardRef, useImperativeHandle, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";

import { cn, formatCurrency, formatDateTime, formatNameCampaign } from "@/lib/utils";
import { PageConfig, AppConfig, CountryConfig, GameConfig, QueueGroupConfig, WorkspaceConfig } from "@/lib/types";
import { ArrowRightIcon, BadgeCheckIcon, BadgeIcon, ExternalLinkIcon, InfoIcon, Loader2Icon, ThumbsDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { viewItemChanged, viewDetails } from "../activities/list";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApiActivity } from "@/lib/hooks/use-api-activity";

import { FeaturesConst } from "@/constants/build-config";
import { toast } from "sonner";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface InfoModalProps {
  handleOpenCheck: (workspace: WorkspaceConfig | undefined) => void;
  workspaceSelect?: WorkspaceConfig;
  pages: PageConfig[];
  apps: AppConfig[];
}

export const CheckPageAppModal = ({
  handleOpenCheck,
  workspaceSelect,
  pages,
  apps,
}: InfoModalProps) => {

  // Get history
  const { isLoading, isError, getCheckAppPage, } = useApiCampaign();
  const pagesSelected = workspaceSelect?.managePages || [];
  const appsSelected = workspaceSelect?.manageApps || [];
  const [adAccountId, setAdAccountId] = useState(workspaceSelect?.manageAdAccounts?.[0]?.id || "");
  const [pagesStatus, setPagesStatus] = useState<{ id: string; status: string; message: string }[]>([]);
  const [appsStatus, setAppsStatus] = useState<{ id: string; status: string; message: string }[]>([]);

  const handleCheck = async () => {
    if (!workspaceSelect) {
      toast.error("Please select a workspace to check.");
      return;
    }

    setPagesStatus([]); // Reset status before checking
    setAppsStatus([]); // Reset status before checking

    if (!workspaceSelect.managePages || workspaceSelect.managePages.length === 0) {
      toast.error("No pages to check.");
    } else {
      try {
        const results = await Promise.all(
          workspaceSelect.managePages.map(async (pageId) => {
            const response = await getCheckAppPage({
              workspaceCode: workspaceSelect.workspaceCode,
              adAccountId: adAccountId,
              type: "page",
              id: pageId,
            });
            return { pageId, response };
          })
        );

        results.forEach(({ pageId, response }) => {
          if (response.result === "success") {
            setPagesStatus((prev) => [...prev, { id: pageId, status: "success", message: response?.data?.message ?? "Page checked successfully." }]);
          } else {
            let message = response?.data?.message ?? "Failed to check page.";
            if (response?.data?.error) {
              message = response.data.error.message || message;
            }
            console.log("response.data", response.data);
            setPagesStatus((prev) => [...prev, { id: pageId, status: "failed", message }]);
          }
        });

        const failed = results.filter(r => r.response.result !== "success");
        if (failed.length > 0) {
          toast.error(`${failed.length} page(s) failed to check.`);
        } else {
          toast.success("All pages checked successfully.");
        }
      } catch (error) {
        console.error("Error checking pages:", error);
        toast.error("Failed to check pages.");
      }
    }

    // Check apps
    if (!workspaceSelect.manageApps || workspaceSelect.manageApps.length === 0) {
      toast.error("No apps to check.");
    } else {
      try {
        const results = await Promise.all(
          workspaceSelect.manageApps.map(async (appId) => {
            const response = await getCheckAppPage({
              workspaceCode: workspaceSelect.workspaceCode,
              adAccountId: adAccountId,
              type: "app",
              id: appId,
            });
            return { appId, response };
          })
        );

        results.forEach(({ appId, response }) => {
          if (response.result === "success") {
            setAppsStatus((prev) => [...prev, { id: appId, status: "success", message: response?.data?.message ?? "App checked successfully." }]);
          } else {
            setAppsStatus((prev) => [...prev, { id: appId, status: "failed", message: response?.data?.message ?? "Failed to check app." }]);
          }
        });

        const failed = results.filter(r => r.response.result !== "success");
        if (failed.length > 0) {
          toast.error(`${failed.length} page(s) failed to check.`);
        } else {
          toast.success("All pages checked successfully.");
        }
      } catch (error) {
        console.error("Error checking pages:", error);
        toast.error("Failed to check pages.");
      }
    }
  }

  const handleSelectAccount = (value: string) => {
    setAdAccountId(value);
  };

  const sortPages = [
    // Selected pages in the order of pagesSelected
    ...pagesSelected
      .map((selectedId) => pages.find((page) => page.pageId === selectedId))
      .filter((page): page is PageConfig => !!page)
      .sort((a, b) => a.name.localeCompare(b.name)),
  ];

  const sortApps = [
    // Selected apps in the order of appsSelected
    ...appsSelected
      .map((selectedId) => apps.find((app) => (app.applicationId === selectedId || app.appCode === selectedId)))
      .filter((app): app is AppConfig => !!app)
      .sort((a, b) => a.name.localeCompare(b.name)),
  ];

  return (
    <Dialog open={workspaceSelect ? true : false} onOpenChange={(open) => { if (!open) handleOpenCheck(undefined); }}>
      <DialogContent
        className="max-h-8/10  mx-auto w-full sm:max-w-full p-0 md:max-w-9/10 lg:max-w-9/10 xl:max-w-9/10 flex flex-col items-start"
      >
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>Check Permission</DialogTitle>
          <DialogDescription>
            Check permission of this workspace with app and page.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-start gap-2 px-4 overflow-auto w-full">
          <div className="w-full">
            <div className="flex items-center justify-between mb-2">
              <div className="h2 ml-2 font-bold">
                Pages
              </div>
              <div className="flex items-center gap-2">
                <Select value={adAccountId} onValueChange={handleSelectAccount}>
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="" />
                  </SelectTrigger>
                  <SelectContent>
                    {workspaceSelect?.manageAdAccounts?.map((adAccount) => (
                      <SelectItem key={adAccount.id} value={adAccount.id}>
                        {adAccount.name} ({adAccount.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size={"sm"}
                  variant="default"
                  className="ml-2"
                  onClick={handleCheck}
                >Check All</Button>
              </div>

            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">Page Id</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortPages.map((page) => {

                  const pageStatus = pagesStatus?.find(status => status.id === page.pageId);

                  return <TableRow key={page.pageCode}>
                    <TableCell className="font-medium">{page.pageId}</TableCell>
                    <TableCell>{page.name}</TableCell>
                    <TableCell className="h-12">
                      <div className="flex justify-end ">
                        {isLoading && <Loader2Icon className="animate-spin" />}
                        {pageStatus ? (
                          <div className="flex gap-2 items-center justify-end">
                            {pageStatus.status != "success" && <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size={"sm"}><InfoIcon/></Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{pageStatus.message}</p>
                              </TooltipContent>
                            </Tooltip>}

                            {pageStatus.status === "success" ? (
                              <Badge
                                variant="secondary"
                                className="bg-blue-500 text-white dark:bg-blue-600"
                              >
                                <BadgeCheckIcon />
                                {pageStatus.status}
                              </Badge>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="bg-red-500 text-white dark:bg-red-600"
                              >
                                <ThumbsDownIcon />
                                {pageStatus.status}
                              </Badge>
                            )}
                          </div>
                        ) : <></>}
                      </div>
                    </TableCell>
                  </TableRow>
                })}
              </TableBody>
            </Table>
            <div className="h2 mt-4 ml-2 font-bold">
              Apps
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">App Id</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortApps.map((app) => {

                  const appStatus = appsStatus?.find(status => status.id === app.applicationId || status.id === app.appCode);

                  return <TableRow key={app.appCode}>
                    <TableCell className="font-medium">{app.applicationId}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {app.platform === "iOS" ? (
                          <AppleIcon size={18} />
                        ) : app.platform === "Android" ? (
                          <GoogleIcon size={18} />
                        ) : null}
                        {app.name}
                      </div>
                    </TableCell>
                    <TableCell className="h-12">
                      <div className="flex justify-end ">
                        {isLoading && <Loader2Icon className="animate-spin" />}
                        {appStatus ? (
                          <div className="flex gap-2 items-center justify-end">
                            {appStatus.status != "success" && <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size={"sm"}><InfoIcon/></Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{appStatus.message}</p>
                              </TooltipContent>
                            </Tooltip>}

                            {appStatus.status === "success" ? (
                              <Badge
                                variant="secondary"
                                className="bg-blue-500 text-white dark:bg-blue-600"
                              >
                                <BadgeCheckIcon />
                                {appStatus.status}
                              </Badge>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="bg-red-500 text-white dark:bg-red-600"
                              >
                                <ThumbsDownIcon />
                                {appStatus.status}
                              </Badge>
                            )}
                          </div>
                        ) : <></>}
                      </div>
                    </TableCell>
                  </TableRow>;
                })}

              </TableBody>
            </Table>
          </div>
        </div>
        <DialogFooter className="pb-6 px-6 flex justify-between w-full">

        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

CheckPageAppModal.displayName = 'CheckPageAppModal';

