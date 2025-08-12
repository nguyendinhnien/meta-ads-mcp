"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { cn, collectLog, formatCurrency, formatDateTime } from "@/lib/utils";
import { useState, useEffect } from "react";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
// import { useRouter } from "next/navigation"; // For Client

import { useApiActivity } from "@/lib/hooks/use-api-activity";
import { ActivityConfig, PageConfig } from "@/lib/types";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const ListActivities = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();

  const { isLoading, isError, getListActivities, } = useApiActivity();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const gameId = params.get("gameId") ?? "";
  const type = params.get("type") ?? "";
  const member = params.get("member") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const idQueueGroup = parseInt(params.get("id_queue_group") ?? "0");

  const limit = parseInt(params.get("limit") ?? "20");
  const userInfo = keys.userInfo;

  const orderBy = "created_time";
  const orderType = "desc";

  const [activities, setActivities] = useState<ActivityConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);

  useEffect(() => {
    if (!userInfo || !workspaceCode) return;

    const fetchList = async () => {
      const responseData = await getListActivities({
        workspaceCode,
        page,
        search,
        member,
        from,
        to,
        gameId,
        type,
        limit,
        idQueueGroup,
        orderBy,
        orderType,
      });
      if (responseData?.error) {
        // Force logout if error
        document.location.href = "/login";
        return;
      }
      const activities = responseData?.activities ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* activities.sort((a: PageConfig, b: PageConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setActivities(activities);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_APP",
    });
  }, [rand, page, idQueueGroup, search, gameId, type, member, from, to, workspaceCode]);

  const handlePage = (e: any, type: string) => {
    e.preventDefault();
    let newPage = page;
    if (type == "next") {
      newPage = newPage + 1;
    } else {
      newPage = newPage - 1;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };

  const viewActivity = (activity: ActivityConfig) => {
    if (['submit_commands', 'submit_group_queue', 'group_queue_cancelled', 'group_queue_approved', 'group_queue_approved_l1', 'group_queue_approved_l2', 'group_queue_rejected'].includes(activity.actionCode)) {
      return (
        <div>
          Group queue
        </div>
      );
    } else if (['create_campaign'].includes(activity.actionCode)) {
      return (
        <div>
          Campaign created
        </div>
      );
    } else if (['update_campaign'].includes(activity.actionCode)) {
      return (
        <div>
          Campaign updated
        </div>
      );
    } else if (['create_adset'].includes(activity.actionCode)) {
      return (
        <div>
          Ad set created
        </div>
      );
    } else if (['update_adset'].includes(activity.actionCode)) {
      return (
        <div>
          Ad set updated
        </div>
      );
    } else if (['delete_adset'].includes(activity.actionCode)) {
      return (
        <div>
          Ad set deleted
        </div>
      );

    } else if (['create_ad'].includes(activity.actionCode)) {
      return (
        <div>
          Ad created
        </div>
      );
    } else if (['update_ad'].includes(activity.actionCode)) {
      return (
        <div>
          Ad updated
        </div>
      );
    } else if (['delete_ad'].includes(activity.actionCode)) {
      return (
        <div>
          Ad deleted
        </div>
      );
    } else {
      return (
        <div>
          {activity.actionCode}
        </div>
      );
    }
  }




  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]"></TableHead>
              <TableHead className="w-[150px]">Activity</TableHead>
              <TableHead className="w-[200px]">Activity details</TableHead>
              <TableHead>Items changed</TableHead>
              <TableHead className="w-[140px]">Changed by</TableHead>
              <TableHead className="w-[160px]">Created at</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError && (
              <TableRow>
                <TableCell colSpan={6} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}
            {isLoading && activities.length == 0 && (
              <TableRow>
                <TableCell colSpan={6} className="p-10 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && activities.length == 0 && (
              <TableRow>
                <TableCell colSpan={6} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {activities.map((activity, index) => (
              <TableRow key={index}>

                <TableCell >{(activity.idActivity)}</TableCell>
                <TableCell >{viewActivity(activity)}</TableCell>
                <TableCell >
                  {/* {JSON.stringify(activity.activityDetails)} */}
                  {viewDetails(activity)}

                </TableCell>
                <TableCell >
                  {/* {JSON.stringify(activity.itemChanged)} */}
                  {viewItemChanged(workspaceCode, activity)}
                </TableCell>
                <TableCell >
                  {activity.user?.username}
                </TableCell>
                <TableCell >
                  {formatDateTime(activity.createdTime)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={6}>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page == 1 && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "next")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

    </div>
  );
};


export const viewItemChanged = (workspaceCode: string, activity: ActivityConfig) => {

  const txt = [];
  const itemChanged = activity.itemChanged;
  const activityDetails = activity.activityDetails;
  if (activity.actionCode && activity.actionCode.toLowerCase().includes("campaign")) {
    if (itemChanged?.campaign_id) {
      const url = `https://adsmanager.facebook.com/adsmanager/manage/campaigns/edit/standalone?act=${activity.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${itemChanged.campaign_id}&current_step=0`;
      txt.push(
        <>
          <div>
            <Button variant="link" className="p-0 h-0" asChild>
              <Link href={url} target="_blank">
                <span>{activityDetails.name ?? activity.campaignName}</span>
              </Link>
            </Button>

          </div>
          <div>
            Campaign ID:{" "}
            <span className="font-bold">{itemChanged.campaign_id}</span>
          </div>
        </>
      );

    }
  } else if (activity.actionCode && activity.actionCode.toLowerCase().includes("adset")) {
    if (itemChanged?.adset_id) {
      const url = `https://adsmanager.facebook.com/adsmanager/manage/adsets/edit/standalone?act=${activity.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_adset_ids=${itemChanged.adset_id}&current_step=0`;
      txt.push(
        <>
          <div>
            <Button variant="link" className="p-0 h-0" asChild>
              <Link href={url} target="_blank">
                <span>{activityDetails.name ?? activity.adsetName}</span>
              </Link>
            </Button>
          </div>
          <div>
            Ad Set ID:{" "}
            <span className="font-bold">{itemChanged.adset_id}</span>
          </div>
        </>
      );
    }
  } else if (activity.actionCode && activity.actionCode.toLowerCase().includes("ad")) {
    if (itemChanged?.ad_id) {
      const url = `https://adsmanager.facebook.com/adsmanager/manage/ads/edit/standalone?act=${activity.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_ad_ids=${itemChanged.ad_id}&current_step=0`;
      txt.push(
        <>
          <div>
            <Button variant="link" className="p-0 h-0" asChild>
              <Link href={url} target="_blank">
                <span>{activityDetails.name ?? activity.adName}</span>
              </Link>
            </Button>

          </div>
          <div>
            Ad ID:{" "}
            <span className="font-bold">{itemChanged.ad_id}</span>
          </div>
        </>
      );
    }
  } else if (activity.actionCode && activity.actionCode.toLowerCase().includes("group_queue")) {
    if (itemChanged?.id_queue_group) {
      // const url = `/fb/activities/?workspaceCode=${workspaceCode}&adAccountId=${activity.adAccountId}&id_queue_group=${itemChanged.id_queue_group}`;
      txt.push(
        <>
          <div>
            <span>Group ID: {itemChanged.id_queue_group}</span>
            {/* <Button variant="link" className="p-0 h-0" asChild>
              <Link href={url} target="_blank">
                <span>Group ID: {itemChanged.id_queue_group}</span>
              </Link>
            </Button> */}

          </div>
        </>
      );
    }
  }
  if (activityDetails?.rejected_reason) {
    txt.push(
      <>
        <div>
          Rejected reason:{" "}
          <span className="font-bold">{activityDetails.rejected_reason}</span>
        </div>
      </>
    );
  }
  return (
    <div>
      {txt.map((item, index) => (
        <div key={index}>
          {item}
        </div>
      ))}
    </div>
  );
}

export const viewDetails = (activity: ActivityConfig) => {
    const txt = [];
    const details = activity.activityDetails;
    if (details?.old_data) {
      if (details.old_data?.name) {
        txt.push(
          <>
            Changed name from:{" "}
            <span className="font-bold">{details.old_data.name}</span>
          </>
        );
      }
      if (details.old_data?.status) {
        txt.push(
          <>
            From:{" "}
            <span className="font-bold">{details.old_data.status}</span>
          </>
        );
      }
      if (details?.status) {
        txt.push(
          <>
            {" "}to{" "}
            <span className="font-bold">{details.status}</span>
          </>
        );
      }
      if (details.old_data?.daily_budget && details?.daily_budget) {
        txt.push(
          <>
            From:{" "}
            <span className="font-bold">
              {formatCurrency(details.old_data.daily_budget)}
            </span>
          </>
        );
      }
      if (details?.daily_budget) {
        txt.push(
          <>
            {" "}to{" "}
            <span className="font-bold">
              {formatCurrency(details.daily_budget)}
            </span>
          </>
        );
      }
      if (details?.name) {
        txt.push(
          <>
            {" "} to{" "}
            <span className="font-bold">{details.name}</span>
          </>
        );
      }


    } else {
      if (activity.actionCode && activity.actionCode.toLowerCase().includes("create")) {
        txt.push(`---`);
      } else {
        /* if (details?.name) {
          txt.push(
            <>
              Name:{" "}
              <span className="font-bold">{details.name}</span>
            </>
          );
        } */
        /* if (details?.status) {
          txt.push(
            <>
              Status:{" "}
              <span className="font-bold">{details.status}</span>
            </>
          );
        } */
        /* if (details?.daily_budget) {
          txt.push(
            <>
              Daily budget:{" "}
              <span className="font-bold">
                {formatCurrency(details.daily_budget)}
              </span>
            </>
          );
        } */
      }
    }

    if (activity.actionCode.toLowerCase().includes("approved_l1")) {
      txt.push(`Approved L1`);
    } else if (activity.actionCode.toLowerCase().includes("approved_l2")) {
      txt.push(`Approved L2`);
    } else if (activity.actionCode.toLowerCase().includes("approved")) {
      txt.push(`Approved`);
    } else if (activity.actionCode.toLowerCase().includes("submit")) {
      txt.push(`Submitted`);
    } else if (activity.actionCode.toLowerCase().includes("rejected")) {
      txt.push(`Rejected`);
    } else if (activity.actionCode.toLowerCase().includes("cancelled")) {
      txt.push(`Cancelled`);
    }

    return (
      <div className="text-sm">
        {txt.map((item, index) => (
          <span key={index}>
            {item}
          </span>
        ))}
      </div>
    );
}