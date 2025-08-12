// components/queue-actions/QueueActionsTable.tsx
import NameIdCell from "@/components/custom/campaign-rules/name-id-cell";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { TargetPending } from "@/lib/types-rule";
import { formatTimeRemainingTo } from "../utils/queue-actions-utils";

export interface QueueActionsTableProps {
    data: TargetPending[];
    targetType: string;
    onActionClick: (row: TargetPending) => void;
}

function QueueActionsTable({ data, targetType, onActionClick }: QueueActionsTableProps) {
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="">Campaign</TableHead>
                        <TableHead className="">Ad Set</TableHead>
                        <TableHead className="w-1/12">Requested At</TableHead>
                        <TableHead className="w-1/12">Remain time</TableHead>
                        <TableHead className="w-1/12">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((row, index) => (
                        <TableRow key={`${row.target_id}-${index}`}>
                            <TableCell>
                                <NameIdCell maxLength={80} name={row.campaign_name ?? ""} id={row.campaign_id ?? ""} />
                            </TableCell>
                            <TableCell>
                                <NameIdCell maxLength={80} name={row.adset_name ?? ""} id={row.adset_id ?? ""} />
                            </TableCell>
                            <TableCell>{row.date}</TableCell>
                            <TableCell>
                                {row.pending_action_expires_at
                                    ? formatTimeRemainingTo(row.pending_action_expires_at)
                                    : "No pending actions"
                                }
                            </TableCell>
                            <TableCell className="space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onActionClick(row)}
                                >
                                    Actions
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

QueueActionsTable.displayName = "QueueActionsTable";
export default QueueActionsTable;