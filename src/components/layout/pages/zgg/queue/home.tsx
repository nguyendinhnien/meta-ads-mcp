"use client";
import { useEffect, useState, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";
import { useApiGGQueue } from "@/lib/hooks/use-api-gg-queue";
import { GoogleQueueData } from "@/lib/types-gg";
import { collectLog, formatDateTime } from "@/lib/utils";
import { JobLog } from "./job-log";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronsLeftIcon,
    ChevronsRightIcon,
    RefreshCwIcon,
    InfoIcon,
    ClockIcon,
    CheckCircleIcon,
    XCircleIcon,
    AlertCircleIcon,
    RotateCcwIcon,
} from "lucide-react";
import { Header } from "./header";

export const GGQueueSection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

function MainComponent() {
    const { keys } = useKeys();
    const { isLoading, isError, getListGGQueue, retryGGQueue } = useApiGGQueue();
    const searchParams = useSearchParams();
    const [params, setParams] = useState(new URLSearchParams(searchParams));

    // Sync state with URL on external changes (e.g., browser back button)
    useEffect(() => {
        setParams(new URLSearchParams(searchParams));
    }, [searchParams]);

    const workspaceCode = params.get("workspaceCode") ?? "";
    const adAccountId = params.get("adAccountId") ?? "";
    const page = parseInt(params.get("page") ?? "1");
    const search = params.get("search") ?? "";
    const status = params.get("status") ?? "";
    const from = params.get("from") ?? "";
    const to = params.get("to") ?? "";
    const action = params.get("action") ?? "";
    const limit = parseInt(params.get("limit") ?? "10");
    const userInfo = keys.userInfo;

    const [queueJobs, setQueueJobs] = useState<GoogleQueueData[]>([]);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [totalRecords, setTotalRecords] = useState<number>(0);
    const [selectedJob, setSelectedJob] = useState<GoogleQueueData | null>(null);
    const [isJobLogOpen, setIsJobLogOpen] = useState(false);
    const [refreshCountdown, setRefreshCountdown] = useState<number>(0);
    const [shouldAutoRefresh, setShouldAutoRefresh] = useState<boolean>(false);
    const [isRetryAlertOpen, setIsRetryAlertOpen] = useState(false);
    const [jobToRetry, setJobToRetry] = useState<GoogleQueueData | null>(null);

    const getListGGQueueRef = useRef(getListGGQueue);

    // Update the ref when getListGGQueue changes
    useEffect(() => {
        getListGGQueueRef.current = getListGGQueue;
    }, [getListGGQueue]);

    const fetchQueueJobs = useCallback(async () => {
        if (!workspaceCode) return;

        const responseData = await getListGGQueueRef.current({
            workspaceCode,
            adAccountId,
            page,
            limit,
            search,
            status,
            from,
            to,
            action,
        });

        const jobs = responseData?.jobs ?? [];
        const totalPages = responseData?.totalPages ?? 0;
        const totalRecords = responseData?.totalRecords ?? 0;

        setQueueJobs(jobs);
        setTotalPages(totalPages);
        setTotalRecords(totalRecords);

        // Check if there are any jobs that need auto-refresh
        const hasActiveJobs = jobs.some((job: GoogleQueueData) =>
            job.status.toLowerCase() !== 'done' &&
            job.status.toLowerCase() !== 'failed' &&
            job.status.toLowerCase() !== 'cancelled'
        );
        setShouldAutoRefresh(hasActiveJobs);
    }, [workspaceCode, adAccountId, page, limit, search, status, from, to, action]);

    useEffect(() => {
        if (!userInfo || !workspaceCode) return;

        fetchQueueJobs();

        // Collection logs
        collectLog({
            userCode: userInfo.userCode,
            log_action: "LIST_GG_QUEUE",
            adAccountId,
        });
    }, [workspaceCode, adAccountId, page, limit, search, status, from, to, userInfo, fetchQueueJobs]);

    // Auto-refresh timer effect
    useEffect(() => {
        if (!shouldAutoRefresh) {
            setRefreshCountdown(0);
            return;
        }

        // Set initial countdown
        setRefreshCountdown(5);

        const countdownInterval = setInterval(() => {
            setRefreshCountdown(prev => {
                if (prev <= 1) {
                    // Time to refresh
                    fetchQueueJobs();
                    return 5; // Reset to 5 seconds
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            clearInterval(countdownInterval);
        };
    }, [shouldAutoRefresh, fetchQueueJobs]);

    // Update URL when parameters change
    useEffect(() => {
        const url = new URL(window.location.href);
        url.searchParams.set("page", page.toString());
        url.searchParams.set("search", search);
        url.searchParams.set("from", from);
        url.searchParams.set("to", to);
        url.searchParams.set("status", status);
        url.searchParams.set("workspaceCode", workspaceCode);
        url.searchParams.set("adAccountId", adAccountId);
        url.searchParams.set("limit", limit.toString());
        url.searchParams.set("action", action);
        window.history.pushState({}, "", url.toString());
    }, [adAccountId, page, search, from, to, status, workspaceCode, limit, action]);

    const handlePage = (e: any, newPage: number) => {
        e.preventDefault();
        const url = new URL(window.location.href);
        url.searchParams.set("page", newPage.toString());
        window.history.pushState({}, "", url.toString());
    };

    const handleLimit = (newLimit: number) => {
        const url = new URL(window.location.href);
        url.searchParams.set("page", "1");
        url.searchParams.set("limit", newLimit.toString());
        window.history.pushState({}, "", url.toString());
    };

    const handleViewJobLog = (job: GoogleQueueData) => {
        setSelectedJob(job);
        setIsJobLogOpen(true);
    };

    const handleRetryJob = (job: GoogleQueueData) => {
        setJobToRetry(job);
        setIsRetryAlertOpen(true);
    };

    const confirmRetryJob = async () => {
        if (!jobToRetry) return;

        try {
            await retryGGQueue({
                workspaceCode,
                adAccountId,
                jobId: jobToRetry.id.toString(),
            });
            // After successful retry, refresh the list
            await fetchQueueJobs();
        } catch (error) {
            console.error("Error retrying job:", error);
        } finally {
            setIsRetryAlertOpen(false);
            setJobToRetry(null);
        }
    };

    const getStatusBadgeVariant = (status: string) => {
        switch (status.toLowerCase()) {
            case "pending":
                return "secondary";
            case "running":
                return "default";
            case "completed":
                return "default";
            case "failed":
                return "destructive";
            case "cancelled":
                return "outline";
            default:
                return "secondary";
        }
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case "pending":
                return "bg-yellow-100 text-yellow-800";
            case "running":
                return "bg-blue-100 text-blue-800";
            case "completed":
                return "bg-green-100 text-green-800";
            case "failed":
                return "bg-red-100 text-red-800";
            case "cancelled":
                return "bg-gray-100 text-gray-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status.toLowerCase()) {
            case "pending":
                return <ClockIcon className="h-4 w-4" />;
            case "running":
                return <RefreshCwIcon className="h-4 w-4 animate-spin" />;
            case "completed":
                return <CheckCircleIcon className="h-4 w-4" />;
            case "failed":
                return <XCircleIcon className="h-4 w-4" />;
            case "cancelled":
                return <AlertCircleIcon className="h-4 w-4" />;
            default:
                return <ClockIcon className="h-4 w-4" />;
        }
    };

    const formatPayload = (payload: string) => {
        try {
            const parsed = JSON.parse(payload);
            return JSON.stringify(parsed, null, 2);
        } catch {
            return payload;
        }
    };

    return (
        <>
            <AlertDialog open={isRetryAlertOpen} onOpenChange={setIsRetryAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Retry Job</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to retry this job?
                            {jobToRetry && (
                                <div className="mt-4 space-y-2 text-sm">
                                    <div>
                                        <span className="font-semibold">Job ID:</span> {jobToRetry.id}
                                    </div>
                                    <div>
                                        <span className="font-semibold">Job Class:</span> {jobToRetry.jobClass}
                                    </div>
                                    <div className="mt-4 text-muted-foreground">
                                        This will queue the job for execution again.
                                    </div>
                                </div>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmRetryJob}>
                            Retry Job
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <JobLog
                open={isJobLogOpen}
                onOpenChange={setIsJobLogOpen}
                job={selectedJob}
            />

            <Header />
            <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
                <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
                    <div className="flex items-center justify-between mb-4">
                        {/* <h2 className="text-2xl font-bold">Google Ads Queue</h2> */}
                        <Button
                            onClick={fetchQueueJobs}
                            disabled={isLoading}
                            variant="outline"
                            size="sm"
                        >
                            <RefreshCwIcon className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                            {shouldAutoRefresh && refreshCountdown > 0
                                ? `Refresh (${refreshCountdown})`
                                : 'Refresh'
                            }
                        </Button>
                    </div>

                    <ScrollArea className="w-full rounded-md border pb-2">
                        <Table className="table-fixedx">
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Job ID</TableHead>
                                    <TableHead>Queue ID</TableHead>
                                    <TableHead>Job Class</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Attempts</TableHead>
                                    <TableHead>Author</TableHead>
                                    <TableHead>Available At</TableHead>
                                    <TableHead>Reserved At</TableHead>
                                    <TableHead>Done At</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isError && (
                                    <TableRow>
                                        <TableCell colSpan={9} className="p-10 text-center text-red-500">
                                            Error fetching data
                                        </TableCell>
                                    </TableRow>
                                )}

                                {isLoading && queueJobs.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={9} className="p-10 text-center">
                                            <div className="flex items-center justify-center">
                                                <RefreshCwIcon className="h-6 w-6 animate-spin mr-2" />
                                                Loading...
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}

                                {!isLoading && queueJobs.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={9} className="p-10 text-center text-muted-foreground">
                                            No queue jobs found
                                        </TableCell>
                                    </TableRow>
                                )}

                                {queueJobs.map((job) => (
                                    <TableRow key={job.id}>
                                        <TableCell className="font-mono text-sm">
                                            {String(job.id).padStart(5, '0')}
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {job.queue}
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">{job.jobClass}</div>
                                            <div className="text-xs text-muted-foreground max-w-xs truncate">
                                                {job.payload}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={getStatusBadgeVariant(job.status)}
                                                className={`${getStatusColor(job.status)} flex items-center gap-1`}
                                            >
                                                {getStatusIcon(job.status)}
                                                {job.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-center">
                                                <Badge variant="outline">
                                                    {job.attempts}
                                                </Badge>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {job.author}
                                        </TableCell>
                                        <TableCell>
                                            {job.availableAt ? formatDateTime(job.availableAt) : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {job.reservedAt ? formatDateTime(job.reservedAt) : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {job.doneAt ? formatDateTime(job.doneAt) : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {formatDateTime(job.createdAt)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    title="View Job Log"
                                                    onClick={() => handleViewJobLog(job)}
                                                >
                                                    <InfoIcon className="h-4 w-4" />
                                                </Button>
                                                {job.status.toLowerCase() === 'failed' && !job.retryId && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        title="Retry Job"
                                                        onClick={() => handleRetryJob(job)}
                                                    >
                                                        <RotateCcwIcon className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {job.status.toLowerCase() === 'failed' && job.retryId && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        title={`This job has been retried by Job ID: ${job.retryId}`}
                                                        className="cursor-help"
                                                        onClick={(e) => e.preventDefault()}
                                                    >
                                                        <CheckCircleIcon className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>

                    {/* Pagination */}
                    <div className="flex justify-end mt-4">
                        <div className="items-between flex w-full gap-8 lg:w-fit">
                            <div className="hidden items-center gap-2 lg:flex">
                                <Label htmlFor="rows-per-page" className="text-sm font-medium">
                                    Rows per page
                                </Label>
                                <Select
                                    value={limit.toString()}
                                    onValueChange={(value) => handleLimit(Number(value))}
                                >
                                    <SelectTrigger className="w-20" id="rows-per-page">
                                        <SelectValue placeholder={10} />
                                    </SelectTrigger>
                                    <SelectContent side="top">
                                        {[10, 20, 30, 40, 50].map((pageSize) => (
                                            <SelectItem key={pageSize} value={`${pageSize}`}>
                                                {pageSize}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex w-fit items-center justify-center text-sm font-medium">
                                Page {page} of {totalPages}
                            </div>

                            <div className="ml-auto flex items-center gap-2 lg:ml-0">
                                <Button
                                    variant="outline"
                                    className="hidden h-8 w-8 p-0 lg:flex"
                                    onClick={(e) => handlePage(e, 1)}
                                    disabled={page === 1}
                                >
                                    <span className="sr-only">Go to first page</span>
                                    <ChevronsLeftIcon />
                                </Button>
                                <Button
                                    variant="outline"
                                    className="size-8"
                                    size="icon"
                                    onClick={(e) => handlePage(e, page - 1)}
                                    disabled={page === 1}
                                >
                                    <span className="sr-only">Go to previous page</span>
                                    <ChevronLeftIcon />
                                </Button>
                                <Button
                                    variant="outline"
                                    className="size-8"
                                    size="icon"
                                    onClick={(e) => handlePage(e, page + 1)}
                                    disabled={totalPages === page}
                                >
                                    <span className="sr-only">Go to next page</span>
                                    <ChevronRightIcon />
                                </Button>
                                <Button
                                    variant="outline"
                                    className="hidden size-8 lg:flex"
                                    size="icon"
                                    onClick={(e) => handlePage(e, totalPages)}
                                    disabled={totalPages === page}
                                >
                                    <span className="sr-only">Go to last page</span>
                                    <ChevronsRightIcon />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}