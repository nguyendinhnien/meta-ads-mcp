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
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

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
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  const { getListWorkspaces } = useApiWorkspace();

  useEffect(() => {
    const fetchList = async () => {
      const responseData = await getListWorkspaces({});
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
      } else {
        toast.error("No workspace found");
        const url = `/login`;
        router.push(url);
      }
    };
    if (inited) {
      fetchList();
    }
  }, [inited, workspaceCode]);


  if (!inited) return;

  if (!userInfo) {
    return;
  }

  return (
    <div className="grid min-h-screen grid-rows-[20px_1fr_20px] items-center justify-items-center gap-16 p-8 pb-20 font-[family-name:var(--font-geist-sans)] sm:p-20">
      <main className="row-start-2 flex flex-col items-center gap-8 sm:items-start">
        <Image
          className="rounded-full dark:invert"
          src="/assets/images/zps_icon_square_bg_white2.jpg"
          alt="ZPS logo"
          width={180}
          height={180}
          priority
        />
        <ol className="list-inside list-decimal text-center font-[family-name:var(--font-geist-mono)] text-sm sm:text-left">
          <li className="mb-2">Welcome to UA-Booster</li>
          <li>Choose your App</li>
        </ol>

        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Link
            className="bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]"
            href={`/fb/campaigns/?workspaceCode=${workspaceCode}`}
          >
            Facebook Campaigns
          </Link>
          {/* <Link
            className="bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]"
            href="/dashboard"
          >
            Dashboard - Example
          </Link> */}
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
