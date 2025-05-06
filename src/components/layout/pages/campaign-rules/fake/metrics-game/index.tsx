"use client";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { GameMetricsForm } from "./game-metrics-form";
import { GameMetrics } from "@/lib/types-rule";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { randomGameMetrics } from "@/lib/rule-util";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

export const MetricGamePage = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedApp, setSelectedApp] = useState<string>("");
    const [gameMetrics, setGameMetrics] = useState<GameMetrics>(randomGameMetrics());
    const [appList, setAppList] = useState<string[]>([]);
    const [metricsList, setMetricsList] = useState<GameMetrics[]>([]);
    const { getListAppName, getGameMetricsByGameId } = useApiRule();
    const isInitialMount = useRef(true);

    useEffect(() => {
        if (isInitialMount.current) {
            const fetchAppList = async () => {
                try {
                    const apps = await getListAppName();
                    if (apps.length > 0) {
                        setAppList(apps);
                    }
                    else {
                        //fake
                        setAppList(["App 1", "App 2", "App 3"]);
                    }
                } catch (error) {
                    toast.error("Failed to fetch app list");
                }
            };
            fetchAppList();
            isInitialMount.current = false;
        }
    }, []);

    useEffect(() => {
        const fetchGameMetrics = async () => {
            if (!selectedApp) return;
            try {
                const metrics = await getGameMetricsByGameId(selectedApp);
                setMetricsList(metrics);
            } catch (error) {
                console.error('Failed to fetch game metrics:', error);
                toast.error("Failed to fetch game metrics");
            }
        };
        fetchGameMetrics();
    }, [selectedApp]);

    const handleOpenModal = () => {
        if (!selectedApp) {
            toast.error("Please select an app first");
            return;
        }
        setGameMetrics(prev => ({
            ...prev,
            app_name: selectedApp,
        }));
        setIsOpen(true);
    };

    const handleCloseModal = () => {
        setIsOpen(false);
    };

    const handleMetricsChange = (newMetrics: GameMetrics) => {
        setGameMetrics(newMetrics);
    };

    return (
        <div className="container mx-auto py-6 pl-6 pr-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Fake Metrics Game</h1>
            </div>
            <Card>
                <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                        <div className="space-y-2">
                            <Label>Select App</Label>
                            <Select value={selectedApp} onValueChange={setSelectedApp}>
                                <SelectTrigger className="w-[200px]">
                                    <SelectValue placeholder="Select an app" />
                                </SelectTrigger>
                                <SelectContent>
                                    {appList.map((app) => (
                                        <SelectItem key={app} value={app}>
                                            {app}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="mt-6">
                            <Button
                                onClick={handleOpenModal}
                                disabled={!selectedApp}
                            >
                                Fake Metric Game
                            </Button>
                        </div>
                    </div>

                    <Dialog open={isOpen} onOpenChange={setIsOpen}>
                        <DialogContent className="max-w-4xl">
                            <DialogHeader>
                                <DialogTitle>Game Metrics</DialogTitle>
                            </DialogHeader>
                            <GameMetricsForm
                                value={gameMetrics}
                                onChange={handleMetricsChange}
                            />
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>

            {metricsList.length > 0 && (
                <Card>
                    <CardContent className="p-6">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Platform</TableHead>
                                    <TableHead>Country</TableHead>
                                    <TableHead>Rev0</TableHead>
                                    <TableHead>ROAS0</TableHead>
                                    <TableHead>CV0</TableHead>
                                    <TableHead>RR1</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {metricsList.map((metric, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{metric.report_date}</TableCell>
                                        <TableCell>{metric.platform}</TableCell>
                                        <TableCell>{metric.ip2_country_code}</TableCell>
                                        <TableCell>{metric.Rev0}</TableCell>
                                        <TableCell>{metric.ROAS0}</TableCell>
                                        <TableCell>{metric.CV0}</TableCell>
                                        <TableCell>{metric.RR1}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};
