"use client"

/**
 * Toast Job Process Component
 * 
 * This component is used to monitor and display the status of jobs in the Google Ads queue.
 * - Automatically updates status every 1 second
 * - Automatically hides when job is completed (done/completed) or failed
 * - Has a retry mechanism with maximum 3 attempts when API fetch fails
 * 
 * Usage - Using useJobMonitor hook (recommended):
 * ```tsx
 * const { startMonitoring } = useJobMonitor()
 * 
 * // When updating campaigns/ad groups
 * const handleUpdate = async () => {
 *   const response = await updateGGCampaign(workspaceCode, data)
 *   
 *   if (response?.job_id) {
 *     startMonitoring(response.job_id, workspaceCode, adAccountId, {
 *       onComplete: (job) => {
 *         toast.success('Update completed!')
 *         refreshList()
 *       },
 *       onFailed: (job) => {
 *         toast.error('Update failed!')
 *       }
 *     })
 *   }
 * }
 * ```
 */

import { toast } from "sonner"
import { formatGGQueue } from "@/lib/utils"
import { GoogleQueueData } from "@/lib/types-gg"
import { viewGGQueueApi } from "@/lib/api-gg"

// Job processing steps
const JOB_STEPS = [
    { key: "pending", label: "Pending" },
    { key: "validating", label: "Validating" },
    { key: "syncing", label: "Syncing" },
    { key: "fetching", label: "Fetching" },
    { key: "verifying", label: "Verifying" },
    { key: "done", label: "Done" },
]

// Get step index based on status
const getStepIndex = (status: string): number => {
    const normalizedStatus = status.toLowerCase()
    const index = JOB_STEPS.findIndex(step => step.key === normalizedStatus)
    return index >= 0 ? index : 0
}

// Get progress percentage
const getProgress = (status: string): number => {
    const stepIndex = getStepIndex(status)
    return ((stepIndex + 1) / JOB_STEPS.length) * 100
}

// Format status label
const formatStatusLabel = (status: string): string => {
    const normalizedStatus = status.toLowerCase()
    const step = JOB_STEPS.find(s => s.key === normalizedStatus)
    return step?.label || status.charAt(0).toUpperCase() + status.slice(1)
}

// Hook to use the component more easily
export function useJobMonitor() {
    const startMonitoring = (
        jobId: string,
        workspaceCode: string,
        adAccountId?: string,
        callbacks?: {
            onComplete?: (job: GoogleQueueData) => void
            onFailed?: (job: GoogleQueueData) => void
        }
    ) => {
        console.log('[Job Monitor] Starting monitoring for job:', jobId)

        let toastId: string | number | null = null
        let intervalId: NodeJS.Timeout | null = null
        let attempts = 0
        const MAX_ATTEMPTS = 3
        const POLLING_INTERVAL = 2000

        const fetchJobStatus = async () => {
            try {
                const response = await viewGGQueueApi({
                    workspaceCode,
                    adAccountId,
                    jobId,
                })

                if (response?.data) {
                    const jobData = formatGGQueue(response.data[0])
                    attempts = 0 // Reset attempts on successful fetch

                    // Get status from jobData
                    const status = jobData.status.toLowerCase()
                    const isFailed = status === "failed" || status === "cancelled"
                    const progress = getProgress(status)
                    const statusLabel = formatStatusLabel(status)

                    // Create compact UI
                    const toastContent = (
                        <div className="flex flex-col gap-2 rounded-lg border bg-background p-3 shadow-lg w-[320px]">
                            <div className="flex items-center justify-between">
                                <p className="font-medium text-sm">
                                    Job #{jobData.id}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Attempt: {jobData.attempts}
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <p className={`text-xs font-medium ${isFailed
                                    ? "text-red-500"
                                    : status === "done" || status === "completed"
                                        ? "text-green-500"
                                        : "text-blue-500"
                                    }`}>
                                    {statusLabel}
                                </p>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                    className={`h-full transition-all duration-300 ${isFailed
                                        ? "bg-red-500"
                                        : status === "done" || status === "completed"
                                            ? "bg-green-500"
                                            : "bg-blue-500"
                                        }`}
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>
                    )

                    if (toastId) {
                        toast.custom((t) => toastContent, {
                            id: toastId,
                            duration: Infinity,
                            position: "bottom-center",
                        })
                    } else {
                        toastId = toast.custom((t) => toastContent, {
                            duration: Infinity,
                            position: "bottom-center",
                        })
                    }

                    // Check if job is done or failed
                    if (status === "done" || status === "completed") {
                        if (intervalId) clearInterval(intervalId)
                        // Wait 2 seconds before dismissing
                        setTimeout(() => {
                            if (toastId) toast.dismiss(toastId)
                        }, 2000)
                        callbacks?.onComplete?.(jobData)
                    } else if (status === "failed" || status === "cancelled") {
                        if (intervalId) clearInterval(intervalId)
                        // Wait 2 seconds before dismissing
                        setTimeout(() => {
                            if (toastId) toast.dismiss(toastId)
                        }, 2000)
                        callbacks?.onFailed?.(jobData)
                    }
                }
            } catch (error) {
                console.error("Error fetching job status:", error)
                attempts++

                if (attempts >= MAX_ATTEMPTS) {
                    if (intervalId) clearInterval(intervalId)
                    if (toastId) {
                        toast.error(`Failed to fetch job #${jobId} status`, {
                            id: toastId,
                            description: `Maximum retry attempts (${MAX_ATTEMPTS}) reached`,
                            duration: 5000,
                        })
                    }
                }
            }
        }

        // Initial fetch
        fetchJobStatus()

        // Set up polling
        intervalId = setInterval(() => {
            fetchJobStatus()
        }, POLLING_INTERVAL)
    }

    return {
        startMonitoring,
    }
}

