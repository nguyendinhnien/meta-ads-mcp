"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { NavMainKnowledge } from "@/components/nav-main-knowledge";
import { NavUser } from "@/components/nav-user";
import Image from "next/image";
import * as React from "react";
import Link from "next/link";

const AppSidebarKnowledge = ({
  ...props
}: React.ComponentProps<typeof Sidebar>) => {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <Link href={`/`} className="flex items-center gap-2">
          <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
            <Image
              src="/assets/images/zps_icon_square.png"
              alt="ZPS"
              width={32}
              height={32}
            />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{`${
              process.env.NEXT_PUBLIC_ENVIRONMENT != "production"
                ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-"
                : ""
            }UA-Booster`}</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMainKnowledge />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
};

export default React.memo(AppSidebarKnowledge);
