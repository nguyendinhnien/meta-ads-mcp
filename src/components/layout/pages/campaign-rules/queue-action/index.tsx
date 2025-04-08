"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import Select from "react-select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
    DialogTrigger
} from "@/components/ui/dialog";

// 👇 Fake Data
const fakeData = Array.from({ length: 5 }, (_, i) => ({
    product_name: `Product ${i + 1}`,
    product_code: `P-${i + 1}`,
    plan_code: `PL-${i + 1}`,
    platform: "Facebook",
    campaign_type: "Awareness",
    app_code: `App-${i + 1}`,
    target_code: `Target-${i + 1}`,
    date_created: "2025-04-08",
    is_youtube: i % 2 === 0,
    country_code: "US",
    is_appsflyer: i % 2 === 1,
    is_active: true,
    is_campaign_budget: false,
    note: `Note ${i + 1}`,
    objective: "Conversions",
    primary_attribution: "Install",
    budget_remaining: 1000 * (i + 1),
    buying_type: "Auction",
    status: "Pending",
    enabled: true,
    id: `id-${i + 1}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
}));

type OptionType = {
    value: string;
    label: string;
};

const QueueActions: React.FC = () => {
    const [selected, setSelected] = useState<any | null>(null);
    const [open, setOpen] = useState(false);

    const handleApprove = (row: any) => {
        console.log("Approved", row.id);
    };

    const handleReject = (row: any) => {
        console.log("Rejected", row.id);
    };

    const handleShowDetail = (row: any) => {
        setSelected(row);
        setOpen(true);
    };

    return (
        <div className="container mx-auto py-6">
            <div className="mb-6 space-y-4">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">Queue Actions</h1>
                </div>
            </div>
            <table className="min-w-full text-sm border rounded-xl overflow-hidden">
                <thead className="bg-gray-100 text-left">
                    <tr>
                        <th className="px-4 py-2">Product</th>
                        <th className="px-4 py-2">Platform</th>
                        <th className="px-4 py-2">Country</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2">Test</th>
                        <th className="px-4 py-2">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {fakeData.map((row) => (
                        <tr key={row.id} className="border-t">
                            <td className="px-4 py-2">{row.product_name}</td>
                            <td className="px-4 py-2">{row.platform}</td>
                            <td className="px-4 py-2">{row.country_code}</td>
                            <td className="px-4 py-2">{row.status}</td>
                            <td className="px-4 py-2 space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleReject(row)}
                                >
                                    Reject
                                </Button>
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleApprove(row)}
                                >
                                    Approve
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleShowDetail(row)}
                                >
                                    Show Detail
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Modal with Detail */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Campaign Detail</DialogTitle>
                        <DialogDescription>View full campaign data</DialogDescription>
                    </DialogHeader>

                    <div className="grid grid-cols-2 gap-4 text-sm max-h-[60vh] overflow-y-auto">
                        {selected &&
                            Object.entries(selected).map(([key, value]) => (
                                <div key={key}>
                                    <span className="font-medium">{key}:</span>{" "}
                                    <span className="text-gray-600">
                                        {String(value)}
                                    </span>
                                </div>
                            ))}
                    </div>

                    <DialogFooter className="pt-4">
                        <DialogClose asChild>
                            <Button variant="outline">Close</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default QueueActions;
