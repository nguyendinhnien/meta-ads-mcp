"use client";
import { useEffect, useState, Suspense, useRef } from "react";

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { EyeIcon, PlusIcon, XIcon, Loader2Icon, CheckCircle2Icon, SlashIcon, EditIcon, LightbulbIcon, SettingsIcon, DatabaseIcon, Trash2Icon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign, truncateName } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { AssetBrowser } from "../campaign-manage/asset-browser";
import { CreateQueue } from "@/components/layout/pages/campaign-manage/create-queue";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import HoverZoomImage from "@/components/custom/hover-zoom-image";

import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

import { useKeys } from "@/providers/keys-provider";
import { AssetConfig, CampaignConfig, DataConfigCreatorAdset, QueueGroupConfig } from "@/lib/types";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { createHash } from 'crypto';

export const MachineCreatorSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {


  const searchParams = useSearchParams();

  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const { keys, setKeys } = useKeys();

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);

    // Show modal choose campaigns first time if no campaigns
    /* if (dataConfig?.campaigns?.length == 0) {
      setIsCampaignModalOpen(true);
    } */

  }, [inited]);

  if (!inited) return;

  const isLoading = false;

  return (
    <>
      {isLoading ? (
        <></>
      ) : (
        <>
          <div className="flex flex-col h-full justify-between">
            <div>
              <Header />

              <div className="p-3 light:bg-gray-50">
                test

              </div>
            </div>

          </div>
        </>
      )}


    </>
  );
}
