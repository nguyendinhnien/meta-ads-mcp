"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AccountSelector } from "@/components/layout/pages/campaigns/account-selector";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export const Header = () => {

  const { keys } = useKeys();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspace = keys.workspace;
  const adAccountsFull = keys.adAccounts ?? [];
  const adAccounts = workspace?.manageAdAccounts ?? [];
  const defaultAdAccountId = adAccounts?.[0].id ?? "";

  const adAccountId = params.get("adAccountId") ?? "";

  const handleChangeAdAccount = (adAccountId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", adAccountId);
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
                  <BreadcrumbLink href="#">{`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-" : ""}`}Facebook Ad</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Campaign Creator</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            {/* <AccountSelector
              adAccounts={adAccounts}
              adAccountsFull={adAccountsFull}
              handleChangeAdAccount={handleChangeAdAccount}
              defaultAdAccountId={adAccountId ?? defaultAdAccountId}
            /> */}
          </div>
        </div>
      </div>
    </header>
  );
};
