"use client";
import { useState, useEffect } from "react";
import { GoogleQueueData } from "@/lib/types-gg";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ClockIcon, InfoIcon, AlertCircleIcon, CheckCircleIcon, XCircleIcon } from "lucide-react";

interface JobLogEntry {
    time: string;
    event: string;
    context: any;
    level: "info" | "success" | "error" | "warning";
}

interface JobLogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    job: GoogleQueueData | null;
}

export const JobLog = ({ open, onOpenChange, job }: JobLogProps) => {
    const [logEntries, setLogEntries] = useState<JobLogEntry[]>([]);
    const [expandedEntries, setExpandedEntries] = useState<Set<number>>(new Set());

    useEffect(() => {
        if (job && job.logs) {
            try {
                const parsedLog = JSON.parse(job.logs);
                setLogEntries(parsedLog);
            } catch (error) {
                console.error("Failed to parse job log:", error);
                setLogEntries([]);
            }
        } else {
            setLogEntries([]);
        }
    }, [job]);

    const toggleExpanded = (index: number) => {
        const newExpanded = new Set(expandedEntries);
        if (newExpanded.has(index)) {
            newExpanded.delete(index);
        } else {
            newExpanded.add(index);
        }
        setExpandedEntries(newExpanded);
    };

    const getLevelIcon = (level: string) => {
        switch (level) {
            case "success":
                return <CheckCircleIcon className="h-4 w-4 text-green-500" />;
            case "error":
                return <XCircleIcon className="h-4 w-4 text-red-500" />;
            case "warning":
                return <AlertCircleIcon className="h-4 w-4 text-yellow-500" />;
            default:
                return <InfoIcon className="h-4 w-4 text-blue-500" />;
        }
    };

    const getLevelBadgeVariant = (level: string) => {
        switch (level) {
            case "success":
                return "default";
            case "error":
                return "destructive";
            case "warning":
                return "secondary";
            default:
                return "outline";
        }
    };

    const getLevelColor = (level: string) => {
        switch (level) {
            case "success":
                return "bg-green-100 text-green-800 border-green-200";
            case "error":
                return "bg-red-100 text-red-800 border-red-200";
            case "warning":
                return "bg-yellow-100 text-yellow-800 border-yellow-200";
            default:
                return "bg-blue-100 text-blue-800 border-blue-200";
        }
    };

    const formatContext = (context: any) => {
        if (!context || Object.keys(context).length === 0) {
            return <span className="text-muted-foreground italic">No context data</span>;
        }

        return (
            <div className="space-y-2">
                {Object.entries(context).map(([key, value], idx) => (
                    <div key={idx} className="border-l-2 border-gray-200 pl-3">
                        <div className="font-medium text-sm text-gray-700 mb-1">{key}:</div>
                        {typeof value === "string" ? (
                            <div className="text-sm">
                                {key === "message" || key === "trace" ? (
                                    <pre className="whitespace-pre-wrap text-xs bg-gray-50 p-2 rounded border overflow-x-auto">
                                        {value}
                                    </pre>
                                ) : (
                                    <span className="text-gray-600">{value}</span>
                                )}
                            </div>
                        ) : (
                            <pre className="text-xs bg-gray-50 p-2 rounded border overflow-x-auto">
                                {JSON.stringify(value, null, 2)}
                            </pre>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    const formatTime = (timeString: string) => {
        try {
            const date = new Date(timeString);
            return date.toLocaleString("vi-VN", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
            });
        } catch {
            return timeString;
        }
    };

    if (!job) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-full max-w-[80vw] lg:max-w-[70vw] max-h-[90vh] overflow-y-auto p-6 dark:border-gray-500">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ClockIcon className="h-5 w-5" />
                        Job Log - {job.queue}
                    </DialogTitle>
                    <DialogDescription>
                        Detailed execution log for job {job.jobClass} (ID: {job.id})
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Job Summary */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                                <div className="font-medium text-gray-600">Status</div>
                                <Badge
                                    variant={getLevelBadgeVariant(job.status)}
                                    className={getLevelColor(job.status)}
                                >
                                    {job.status}
                                </Badge>
                            </div>
                            <div>
                                <div className="font-medium text-gray-600">Attempts</div>
                                <div className="text-gray-900">{job.attempts}</div>
                            </div>
                            <div>
                                <div className="font-medium text-gray-600">Created</div>
                                <div className="text-gray-900">{formatTime(job.createdAt)}</div>
                            </div>
                            <div>
                                <div className="font-medium text-gray-600">Updated</div>
                                <div className="text-gray-900">{formatTime(job.updatedAt)}</div>
                            </div>
                        </div>
                    </div>

                    {/* Log Entries */}
                    <div className="border rounded-lg">
                        <div className="bg-gray-50 px-4 py-2 border-b">
                            <h3 className="font-medium">Execution Timeline ({logEntries.length} entries)</h3>
                        </div>

                        <ScrollArea className="h-96">
                            <div className="p-4 space-y-3">
                                {logEntries.length === 0 ? (
                                    <div className="text-center text-muted-foreground py-8">
                                        No log entries available
                                    </div>
                                ) : (
                                    logEntries.map((entry, index) => (
                                        <div key={index} className="border rounded-lg p-3 hover:bg-gray-50">
                                            <div className="flex items-start gap-3">
                                                <div className="flex-shrink-0 mt-1">
                                                    {getLevelIcon(entry.level)}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <Badge
                                                            variant={getLevelBadgeVariant(entry.level)}
                                                            className={getLevelColor(entry.level)}
                                                        >
                                                            {entry.level.toUpperCase()}
                                                        </Badge>
                                                        <span className="font-medium text-gray-900">{entry.event}</span>
                                                        <span className="text-sm text-gray-500 ml-auto">
                                                            {formatTime(entry.time)}
                                                        </span>
                                                    </div>

                                                    {Object.keys(entry.context).length > 0 && (
                                                        <div className="mt-2">
                                                            <button
                                                                onClick={() => toggleExpanded(index)}
                                                                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                                            >
                                                                {expandedEntries.has(index) ? "Hide" : "Show"} Context
                                                            </button>

                                                            {expandedEntries.has(index) && (
                                                                <div className="mt-2 pt-2 border-t">
                                                                    {formatContext(entry.context)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </ScrollArea>
                    </div>

                    {/* Raw Log Data */}
                    <div className="border rounded-lg">
                        <div className="bg-gray-50 px-4 py-2 border-b">
                            <h3 className="font-medium">Raw Log Data</h3>
                        </div>
                        <div className="p-4">
                            <div className="w-full overflow-x-auto">
                                <pre className="text-xs bg-gray-50 p-3 rounded border whitespace-pre-wrap break-words">
                                    {job.logs ? (() => {
                                        try {
                                            const parsed = JSON.parse(job.logs);
                                            return JSON.stringify(parsed, null, 2);
                                        } catch {
                                            return job.logs;
                                        }
                                    })() : "No log data available"}
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}; 