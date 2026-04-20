"use client";
import { useEffect, Suspense, useState } from "react";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation"; // For Client
import version from "../../version.json";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { WorkspaceConfig } from "@/lib/types";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { cn } from "@/lib/utils";
import BlurText from "@/components/reactBits/BlurText";
import WorkspaceSwitcher from "@/components/custom/workspace-switcher";
import { FeaturesConst } from "@/constants/build-config";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";

export default function Home() {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
}

function MainComponent() {
  const { keys, setKeys } = useKeys();
  const router = useRouter();
  const params = useSearchParams();
  const { signOut } = useApiAuthentication();

  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const workspaceCode = params.get("workspaceCode") ?? "";
  const userInfo = keys?.userInfo;
  const currentWorkspace = keys?.workspace;

  useEffect(() => {
    // Redirect if not authenticated
    if (!userInfo) {
      router.push("/login");
    }
  }, [router, keys]);



  const [inited, setInited] = useState(false);
  const [primaryGoogleAdAccount, setPrimaryGoogleAdAccount] = useState<string>("");
  const [primaryFacebookAdAccount, setPrimaryFacebookAdAccount] = useState<string>("");

  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  const { getListWorkspaces } = useApiWorkspace();

  useEffect(() => {
    const fetchList = async () => {
      const responseData = await getListWorkspaces({ position: "team" });

      if (responseData?.result == "error") {
        signOut();
        router.push("/login");
      }

      const listWorkspace = responseData?.workspaces
        ? responseData?.workspaces.filter((workspace: WorkspaceConfig) => workspace.isActive)
        : [];

      // sort workspace with name
      listWorkspace.sort((a: WorkspaceConfig, b: WorkspaceConfig) =>
        a.name === b.name ? 0 : a.name < b.name ? -1 : 1,
      );

      let workspace: WorkspaceConfig;
      if (workspaceCode === "") {

        if (currentWorkspace?.workspaceCode) {
          workspace = listWorkspace.find(
            (workspace: WorkspaceConfig) => workspace.workspaceCode === currentWorkspace?.workspaceCode,
          );
        } else {
          workspace = listWorkspace[0];
        }
      } else {
        workspace = listWorkspace.find(
          (workspace: WorkspaceConfig) => workspace.workspaceCode === workspaceCode,
        );
      }
      if (workspace) {
        setKeys((prevKeys) => ({
          ...prevKeys,
          workspace,
        }));
        const url = new URL(window.location.href);
        url.searchParams.set("workspaceCode", workspace.workspaceCode);
        window.history.pushState({}, "", url.toString());

        setPrimaryGoogleAdAccount(workspace.manageAdAccounts.find((adAccount) => adAccount.type === "google")?.id ?? "");
        setPrimaryFacebookAdAccount(workspace.manageAdAccounts.find((adAccount) => adAccount.type === "facebook")?.id ?? "");
      } else {
        // toast.error("No workspace found, please contact Admin to assign you a workspace");
        // const url = `/login`;
        // router.push(url);
      }
    };
    if (inited) {
      fetchList();
    }
  }, [inited, workspaceCode]);

  const handleSignOut = () => {
    signOut();
    router.push("/login");
  };


  if (!inited) return;

  if (!userInfo) {
    return;
  }

  return (
    <div className="grid min-h-screen grid-rows-[20px_1fr_20px] items-center justify-items-center gap-16 p-8 pb-20 font-[family-name:var(--font-geist-sans)] sm:p-20">
      <main className="row-start-2 flex flex-col justify-center items-center gap-8 sm:items-center text-center sm:text-left">
        <div className="w-full flex justify-center">
          <Image
            className="rounded-full dark:invert"
            src="/assets/images/zps_icon_square_bg_white2.jpg"
            alt="ZPS logo"
            width={180}
            height={180}
            priority
          />
        </div>
        {/* <ol className="list-inside list-decimal text-center font-[family-name:var(--font-geist-mono)] text-sm sm:text-left">
          <li className="mb-2">Welcome to UA-Booster</li>
          <li>Choose your App</li>
        </ol> */}
        <div className="text-xl font-bold text-center">
          <BlurText
            text="Welcome to UA Booster"
            delay={150}
            animateBy="words"
            direction="top"
            className="text-2xl mb-8 text-center"
          />
        </div>
        <div>
          <WorkspaceSwitcher />
        </div>

        <div className="w-full flex flex-row justify-center items-center gap-4">

          {(workspaceCode && primaryFacebookAdAccount != "") ? <Button asChild className={cn("bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]")}>
            <Link
              href={`/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${primaryFacebookAdAccount}`}
            >
              Facebook Ads
            </Link>
          </Button> :
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className={cn(!workspaceCode && "opacity-20", "bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]")}>
                    Facebook Ads
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>You don&apos;t have any workspaces assigned</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>}

          {(workspaceCode && primaryGoogleAdAccount != "") ? <Button asChild className={cn("bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]")}>
            <Link
              href={`/gg/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${primaryGoogleAdAccount}`}
            >
              Google Ads
            </Link>
          </Button> :
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className={cn(!workspaceCode && "opacity-20", "bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]")}>
                    Google Ads
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>You don&apos;t have any workspaces assigned</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>}

          {workspaceCode && primaryFacebookAdAccount ? (
            <Button asChild className={cn("bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]")}>
              <Link href={`/chat?workspaceCode=${workspaceCode}&adAccountId=${primaryFacebookAdAccount}`}>
                Open UA Companion
              </Link>
            </Button>
          ) : null}

          {FeaturesConst.creatorMachine &&
            <Link
              className="bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]"
              href={`/machine/session/?workspaceCode=${workspaceCode}&adAccountId=${primaryFacebookAdAccount}`}
            >
              Machine Creator
            </Link>}
          {(userInfo && userInfo.permission?.admin > 0) && (<Link
            className="bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]"
            href="/admin/workspaces/"
          >
            Admin Panel
          </Link>)}

        </div>
        <div>
          <Button variant={"outline"} onClick={handleSignOut}>Logout</Button>
        </div>
      </main>
      <footer className="row-start-3 flex flex-col flex-wrap items-center justify-center gap-2">
        ©{new Date().getFullYear()} ZingPlay. All rights reserved.
        <small>
          Version: {version.major}.{version.minor}.{version.revision}
        </small>
        {/* <a
          className="flex items-center gap-2 hover:underline hover:underline-offset-4"
          href="https://zingplay.com"
          target="_blank"
        >
          <Image
            aria-hidden
            src="/globe.svg"
            alt="Globe icon"
            width={16}
            height={16}
          />
          Go to zingplay.com →
        </a> */}
      </footer>
    </div>
  );
}
