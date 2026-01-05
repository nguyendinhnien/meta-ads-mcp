"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { useApiExport } from "@/lib/hooks/use-api-export";


export const ConfigurationForm = () => {

  const { isLoading, exportQueue } = useApiExport();


  const handleQueueExport = async () => {
    const response = await exportQueue(); // Fix bug
    if (response.result !== "success") {
      toast.error("Failed to export");
    } else {
      toast.success("Export queued successfully");
    }
  };

  return (
    <div className="p-4 w-full">
      <div className="flex justify-center">
        <Card className="w-[500px]">
          <CardHeader>
            <CardTitle>Export Data</CardTitle>
            <CardDescription>Manage your system data.</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <Button onClick={handleQueueExport} disabled={isLoading}>
                <DownloadIcon className="mr-2 h-4 w-4" />
                Queue Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
