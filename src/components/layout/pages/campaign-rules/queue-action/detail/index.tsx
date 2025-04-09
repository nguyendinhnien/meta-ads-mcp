"use client";
import { useEffect, useState } from "react";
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

export default function QueueActionDetail() {
    const searchParams = useSearchParams();
    const id = searchParams.get('id');
    const { getActionPendingById, actionResponsePending } = useApiRule();
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [data, setData] = useState<ActionPendingData | null>(null);

    const fetchActionPending = async () => {
        if (!id) return;

        setIsLoading(true);
        try {
            const response = await getActionPendingById(id);
            setData(response);
        } catch (error) {
            console.error("Failed to fetch action pending:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async () => {
        if (!id) return;

        setIsProcessing(true);
        try {
            await actionResponsePending(id, {
                approved: true,
                approver_info: "Approved via UI"
            });
            toast.success("Action approved successfully");
            await fetchActionPending(); // Refresh data
        } catch (error) {
            console.error("Failed to approve action:", error);
            toast.error("Failed to approve action");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReject = async () => {
        if (!id) return;

        setIsProcessing(true);
        try {
            await actionResponsePending(id, {
                approved: false,
                approver_info: "Rejected via UI"
            });
            toast.success("Action rejected successfully");
            await fetchActionPending(); // Refresh data
        } catch (error) {
            console.error("Failed to reject action:", error);
            toast.error("Failed to reject action");
        } finally {
            setIsProcessing(false);
        }
    };

    useEffect(() => {
        fetchActionPending();
    }, [id]);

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
        <div className="container mx-auto py-6">
            <Card>
                <CardHeader>
                    <CardTitle>Action Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="font-medium">Action Type:</span>
                            <span className="ml-2">{data.action_type}</span>
                        </div>
                        <div>
                            <span className="font-medium">Target Type:</span>
                            <span className="ml-2">{data.target_type}</span>
                        </div>
                        <div>
                            <span className="font-medium">Status:</span>
                            <span className="ml-2">{data.status}</span>
                        </div>
                        <div>
                            <span className="font-medium">Requested At:</span>
                            <span className="ml-2">
                                {new Date(data.requested_at).toLocaleString()}
                            </span>
                        </div>
                        {Object.entries(data).map(([key, value]) => {
                            if (key === 'action_type' || key === 'target_type' ||
                                key === 'status' || key === 'requested_at') {
                                return null;
                            }
                            return (
                                <div key={key} className="col-span-2">
                                    <span className="font-medium">{key}:</span>
                                    <span className="ml-2 break-all">
                                        {typeof value === 'object'
                                            ? JSON.stringify(value, null, 2)
                                            : String(value)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-6 flex justify-end space-x-2">
                        <Button
                            variant="outline"
                            onClick={handleReject}
                            disabled={data.status !== 'pending_approval'}
                        >
                            Reject
                        </Button>
                        <Button
                            variant="default"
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

