"use client";
import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import type { ActionPendingData } from "@/lib/types-rule";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { toast } from "sonner";
import { AlertTriangle, ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function QueueActionDetail() {
    const searchParams = useSearchParams();
    const id = searchParams.get('id');
    const { getActionPendingById, actionResponsePending } = useApiRule();
    const [isLoading, setIsLoading] = useState(true);
    const [data, setData] = useState<ActionPendingData | null>(null);
    const [isTechnicalExpanded, setIsTechnicalExpanded] = useState(false);

    // Track if a fetch is in progress to prevent duplicate calls
    const isFetchingRef = useRef(false);

    const fetchActionPending = async () => {
        if (!id || isFetchingRef.current) return;

        isFetchingRef.current = true;
        setIsLoading(true);

        try {
            const response = await getActionPendingById(id);
            setData(response);
        } catch (error) {
            console.error("Failed to fetch action pending:", error);
        } finally {
            setIsLoading(false);
            isFetchingRef.current = false;
        }
    };

    const handleApprove = async () => {
        if (!id) return;

        try {
            const res = await actionResponsePending(id, {
                approved: true,
                approver_info: "Approved via UI"
            });
            toast.success(res["message"]);
            // Update the local state directly instead of making another API call
            setData(prevData => {
                if (!prevData) return null;
                return {
                    ...prevData,
                    status: 'approved',
                    approved_at: new Date().toISOString()
                };
            });
        } catch (error) {
            console.error("Failed to approve action:", error);
            toast.error("Failed to approve action");
        }
    };

    const handleReject = async () => {
        if (!id) return;

        try {
            const res = await actionResponsePending(id, {
                approved: false,
                approver_info: "Rejected via UI"
            });
            toast.success(res["message"]);
            // Update the local state directly instead of making another API call
            setData(prevData => {
                if (!prevData) return null;
                return {
                    ...prevData,
                    status: 'rejected',
                    approved_at: new Date().toISOString()
                };
            });
        } catch (error) {
            console.error("Failed to reject action:", error);
            toast.error("Failed to reject action");
        }
    };

    // Format value for display - Convert objects to strings and handle different types
    const formatValue = (value: any): string => {
        if (value === null || value === undefined) {
            return 'null';
        }
        if (typeof value === 'object') {
            return JSON.stringify(value, null, 2);
        }
        return String(value);
    };

    // Fetch data only when the component mounts or id changes
    useEffect(() => {
        // Reset loading state and fetch data when ID changes
        if (id) {
            // Reset the data when ID changes to show loading state
            setData(null);
            setIsLoading(true);
            // Add a small delay to ensure we don't have race conditions
            fetchActionPending();
        }
    }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

    // Lấy trạng thái badge dựa trên status
    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending_approval':
                return (
                    <Badge variant="outline" className="bg-orange-100 text-orange-700 border-orange-300 flex items-center gap-1">
                        {status}
                    </Badge>
                );
            case 'approved':
                return <Badge variant="outline" className="bg-green-100 text-green-700 border-green-300">{status}</Badge>;
            case 'rejected':
                return <Badge variant="outline" className="bg-red-100 text-red-700 border-red-300">{status}</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    // Lọc ra các trường cơ bản để hiển thị ở phần đầu
    const basicFields = ['action_type', 'target_type', 'status', 'requested_at'];

    // Lọc ra các trường ID 
    const idFields = ['id', 'target_id', 'rule_id'];

    // Lọc ra các trường kỹ thuật còn lại
    const technicalFields = Object.entries(data || {})
        .filter(([key]) =>
            !basicFields.includes(key) &&
            !idFields.includes(key) &&
            key !== 'request_data' &&
            key !== 'trigger_context'
        );

    if (!id) {
        return <div className="flex justify-center items-center h-64">No ID provided</div>;
    }

    if (isLoading) {
        return <div className="flex justify-center items-center h-64">Loading...</div>;
    }

    if (!data) {
        return <div className="flex justify-center items-center h-64">Action not found</div>;
    }

    return (
        <div className="container py-4 mx-4">
            <Card>
                <CardHeader className="border-b">
                    <CardTitle>Action Details</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {/* Main Information */}
                    <div className="p-6 border-b">
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <div className="text-sm mb-1">Game</div>
                                <div className="text-blue-900 font-semibold">{data.target_name}</div>
                            </div>
                            <div>
                                <div className="text-sm mb-1">Action Type</div>
                                <div className="text-blue-900 font-semibold">{data.action_type}</div>
                            </div>
                            <div>
                                <div className="text-sm mb-1">Target Type</div>
                                <div className="text-blue-900 font-semibold">{data.target_type}</div>
                            </div>
                            <div>
                                <div className="text-sm mb-1">Status</div>
                                <div>{getStatusBadge(data.status)}</div>
                            </div>
                            <div>
                                <div className="text-sm mb-1">Requested At</div>
                                <div className="text-gray-600 italic">
                                    {new Date(data.requested_at).toLocaleString()}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Details */}
                    <div className="p-6 border-b">
                        <h3 className="text-md font-medium mb-4">Details</h3>
                        <div className="space-y-3">
                            {idFields.map(field => {
                                if (!data[field as keyof ActionPendingData]) return null;
                                return (
                                    <div key={field} className="flex">
                                        <div className="w-1/4 text-sm font-medium capitalize">
                                            {field.replace('_', ' ')}:
                                        </div>
                                        <div className="w-3/4 text-sm text-gray-500">
                                            {String(data[field as keyof ActionPendingData])}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Technical Data */}
                    <div className="p-6 border-b">
                        <div
                            className="flex justify-between items-center cursor-pointer mb-4 hover:bg-gray-50 dark:hover:bg-gray-800 p-2 rounded-md transition-colors duration-200"
                            onClick={() => setIsTechnicalExpanded(!isTechnicalExpanded)}
                            aria-expanded={isTechnicalExpanded}
                            role="button"
                        >
                            <h3 className="text-md font-medium">Technical Data</h3>
                            <div className="flex items-center text-blue-600">
                                <span className="text-sm mr-2">
                                    {isTechnicalExpanded ? 'Collapse' : 'Expand'}
                                </span>
                                {isTechnicalExpanded ?
                                    <ChevronDown size={18} /> :
                                    <ChevronRight size={18} />
                                }
                            </div>
                        </div>

                        <div
                            className={`overflow-hidden transition-all duration-300 ease-in-out ${isTechnicalExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
                                }`}
                        >
                            <div className="space-y-6 pt-2">
                                {/* Request Data */}
                                {data.request_data && (
                                    <div>
                                        <h4 className="text-sm font-medium mb-2">Request Data:</h4>
                                        <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md">
                                            <ul className="list-disc pl-5 space-y-1">
                                                {Object.entries(data.request_data).map(([key, value]) => (
                                                    <li key={key} className="text-sm">
                                                        <span className="capitalize">{key.replace(/_/g, ' ')}</span>: {formatValue(value)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {/* Trigger Context */}
                                {data.trigger_context && (
                                    <div>
                                        <h4 className="text-sm font-medium mb-2">Trigger Context:</h4>
                                        <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md">
                                            <ul className="list-disc pl-5 space-y-1">
                                                {Object.entries(data.trigger_context).map(([key, value]) => (
                                                    <li key={key} className="text-sm">
                                                        <span className="capitalize">{key.replace(/_/g, ' ')}</span>: {formatValue(value)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {/* Other Technical Fields */}
                                {technicalFields.length > 0 && (
                                    <div className="space-y-2">
                                        {technicalFields.map(([key, value]) => (
                                            <div key={key} className="flex">
                                                <div className="w-1/3 text-sm font-medium capitalize">
                                                    {key.replace(/_/g, ' ')}:
                                                </div>
                                                <div className="w-2/3 text-sm break-all whitespace-pre-wrap">
                                                    {formatValue(value)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="p-6 flex justify-end space-x-3">
                        <Button
                            variant="destructive"
                            onClick={handleReject}
                            disabled={data.status !== 'pending_approval'}
                        >
                            Reject
                        </Button>
                        <Button
                            variant="default"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={handleApprove}
                            disabled={data.status !== 'pending_approval'}
                        >
                            Approve
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}