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

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { formatGGQueue } from "@/lib/utils"
import { GoogleQueueData } from "@/lib/types-gg"
import {
    CheckCircleIcon,
    XCircleIcon,
    RefreshCwIcon,
    AlertCircleIcon,
    ClockIcon,
} from "lucide-react"
import { useApiGGQueue } from "@/lib/hooks/use-api-gg-queue"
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

// Get step icon
const getStepIcon = (step: string, currentStatus: string, isFailed: boolean) => {
    const normalizedStatus = currentStatus.toLowerCase()
    const stepIndex = getStepIndex(step)
    const currentIndex = getStepIndex(normalizedStatus)

    if (isFailed) {
        if (stepIndex === currentIndex) {
            return <XCircleIcon className="h-4 w-4" />
        } else if (stepIndex < currentIndex) {
            return <CheckCircleIcon className="h-4 w-4" />
        } else {
            return <ClockIcon className="h-4 w-4" />
        }
    }

    if (step === "done" && normalizedStatus === "done") {
        return <CheckCircleIcon className="h-4 w-4" />
    }

    if (stepIndex < currentIndex) {
        return <CheckCircleIcon className="h-4 w-4" />
    } else if (stepIndex === currentIndex) {
        return <RefreshCwIcon className="h-4 w-4 animate-spin" />
    } else {
        return <ClockIcon className="h-4 w-4" />
    }
}

// Get step color
const getStepColor = (step: string, currentStatus: string, isFailed: boolean) => {
    const normalizedStatus = currentStatus.toLowerCase()
    const stepIndex = getStepIndex(step)
    const currentIndex = getStepIndex(normalizedStatus)

    if (isFailed && stepIndex === currentIndex) {
        return "text-red-500"
    }

    if (stepIndex < currentIndex || (step === "done" && normalizedStatus === "done")) {
        return "text-green-500"
    } else if (stepIndex === currentIndex) {
        return "text-blue-500"
    } else {
        return "text-gray-400"
    }
}

interface ToastJobProcessProps {
    jobId: string
    workspaceCode: string
    adAccountId?: string
    onComplete?: (job: GoogleQueueData) => void
    onFailed?: (job: GoogleQueueData) => void
}

export function ToastJobProcess({
    jobId,
    workspaceCode,
    adAccountId,
    onComplete,
    onFailed,
}: ToastJobProcessProps) {
    const { isLoading, isError, viewGGQueue } = useApiGGQueue();
    const [job, setJob] = useState<GoogleQueueData | null>(null)
    const [attempts, setAttempts] = useState(0)
    const [isMonitoring, setIsMonitoring] = useState(true)
    const toastIdRef = useRef<string | number | null>(null)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)

    const MAX_ATTEMPTS = 3
    const POLLING_INTERVAL = 1000 // 1 second

    const fetchJobStatus = async () => {
        try {
            const response = await viewGGQueue({
                workspaceCode,
                adAccountId,
                jobId,
            })

            if (response) {
                const jobData = formatGGQueue(response)
                setJob(jobData)
                setAttempts(0) // Reset attempts on successful fetch

                // Update toast with current status
                updateToast(jobData)

                // Check if job is done or failed
                console.log(jobData.status);
                const status = jobData.status.toLowerCase()
                if (status === "done" || status === "completed") {
                    handleComplete(jobData)
                } else if (status === "failed" || status === "cancelled") {
                    handleFailed(jobData)
                }
            }
        } catch (error) {
            console.error("Error fetching job status:", error)
            setAttempts((prev) => prev + 1)

            if (attempts + 1 >= MAX_ATTEMPTS) {
                handleMaxAttemptsReached()
            }
        }
    }

    const updateToast = (jobData: GoogleQueueData) => {
        const status = jobData.status.toLowerCase()
        const isFailed = status === "failed" || status === "cancelled"

        const toastContent = (
            <div className="flex flex-col gap-3 rounded-lg border bg-background p-4 shadow-lg min-w-[720px]">
                <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">
                        Processing Job #{jobData.id}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Attempt: {jobData.attempts}
                    </p>
                </div>

                {/* Horizontal Stepper */}
                <div className="flex items-center justify-between px-2">
                    {JOB_STEPS.map((step, index) => (
                        <div key={step.key} className="flex items-center">
                            {/* Step Circle */}
                            <div className="flex flex-col items-center min-w-[70px]">
                                <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${getStepColor(step.key, status, isFailed)
                                    } ${getStepIndex(status) === index || (step.key === "done" && status === "done")
                                        ? "border-current bg-current/10"
                                        : getStepIndex(status) > index
                                            ? "border-current bg-current/10"
                                            : "border-gray-300 bg-transparent"
                                    }`}>
                                    {getStepIcon(step.key, status, isFailed)}
                                </div>
                                <p className={`text-xs mt-1 text-center whitespace-nowrap ${getStepColor(step.key, status, isFailed)}`}>
                                    {step.label}
                                </p>
                            </div>

                            {/* Connector Line */}
                            {index < JOB_STEPS.length - 1 && (
                                <div className={`h-0.5 w-16 mx-1 ${getStepIndex(status) > index || (status === "done" && index === JOB_STEPS.length - 2)
                                    ? "bg-green-500"
                                    : "bg-gray-300"
                                    }`} />
                            )}
                        </div>
                    ))}
                </div>

                {isFailed && jobData.logs && (
                    <p className="text-xs text-red-500 mt-1">
                        Error: {jobData.logs}
                    </p>
                )}
            </div>
        )

        if (toastIdRef.current) {
            toast.custom((t) => toastContent, {
                id: toastIdRef.current,
                duration: Infinity,
                position: "top-center",
            })
        } else {
            toastIdRef.current = toast.custom((t) => toastContent, {
                duration: Infinity,
                position: "top-center",
            })
        }
    }

    const getStatusMessage = (jobData: GoogleQueueData): string => {
        const status = jobData.status.toLowerCase()
        switch (status) {
            case "pending":
                return `Job #${jobData.id} is pending...`
            case "validating":
                return `Validating job #${jobData.id}...`
            case "syncing":
                return `Syncing job #${jobData.id}...`
            case "fetching":
                return `Fetching data for job #${jobData.id}...`
            case "verifying":
                return `Verifying job #${jobData.id}...`
            case "running":
                return `Processing job #${jobData.id}...`
            case "completed":
            case "done":
                return `Job #${jobData.id} completed successfully!`
            case "failed":
                return `Job #${jobData.id} failed`
            case "cancelled":
                return `Job #${jobData.id} was cancelled`
            default:
                return `Job #${jobData.id}: ${status}`
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "pending":
                return (
                    <div className="text-yellow-500">
                        <ClockIcon className="h-5 w-5" />
                    </div>
                )
            case "validating":
            case "syncing":
            case "fetching":
            case "verifying":
            case "running":
                return (
                    <div className="text-blue-500">
                        <RefreshCwIcon className="h-5 w-5 animate-spin" />
                    </div>
                )
            case "completed":
            case "done":
                return (
                    <div className="text-green-500">
                        <CheckCircleIcon className="h-5 w-5" />
                    </div>
                )
            case "failed":
                return (
                    <div className="text-red-500">
                        <XCircleIcon className="h-5 w-5" />
                    </div>
                )
            case "cancelled":
                return (
                    <div className="text-gray-500">
                        <AlertCircleIcon className="h-5 w-5" />
                    </div>
                )
            default:
                return (
                    <div className="text-gray-500">
                        <RefreshCwIcon className="h-5 w-5" />
                    </div>
                )
        }
    }

    const handleComplete = (jobData: GoogleQueueData) => {
        setIsMonitoring(false)

        // Wait 2 seconds before dismissing
        setTimeout(() => {
            if (toastIdRef.current) {
                toast.dismiss(toastIdRef.current)
            }
        }, 2000)

        if (onComplete) {
            onComplete(jobData)
        }
    }

    const handleFailed = (jobData: GoogleQueueData) => {
        setIsMonitoring(false)

        // Wait 2 seconds before dismissing
        setTimeout(() => {
            if (toastIdRef.current) {
                toast.dismiss(toastIdRef.current)
            }
        }, 2000)

        if (onFailed) {
            onFailed(jobData)
        }
    }

    const handleMaxAttemptsReached = () => {
        setIsMonitoring(false)

        if (toastIdRef.current) {
            toast.error(`Failed to fetch job #${jobId} status`, {
                id: toastIdRef.current,
                description: `Maximum retry attempts (${MAX_ATTEMPTS}) reached`,
                duration: 5000,
            })
        }
    }

    useEffect(() => {
        if (!isMonitoring || !workspaceCode || !jobId) {
            return
        }

        // Initial fetch
        fetchJobStatus()

        // Set up polling
        intervalRef.current = setInterval(() => {
            fetchJobStatus()
        }, POLLING_INTERVAL)

        // Cleanup
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current)
            }
        }
    }, [jobId, workspaceCode, adAccountId, isMonitoring])

    // Cleanup toast on unmount
    useEffect(() => {
        return () => {
            if (toastIdRef.current) {
                toast.dismiss(toastIdRef.current)
            }
        }
    }, [])

    return null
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

                    // Get status, message and icon from jobData
                    const status = jobData.status.toLowerCase()
                    const isFailed = status === "failed" || status === "cancelled"
                    console.log(status);
                    // Create stepper UI
                    const toastContent = (
                        <div className="flex flex-col gap-3 rounded-lg border bg-background p-4 shadow-lg min-w-[720px]">
                            <div className="flex items-center justify-between">
                                <p className="font-medium text-sm">
                                    Processing Job #{jobData.id}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Attempt: {jobData.attempts}
                                </p>
                            </div>

                            {/* Horizontal Stepper */}
                            <div className="flex items-center justify-between px-2">
                                {JOB_STEPS.map((step, index) => (
                                    <div key={step.key} className="flex items-center">
                                        {/* Step Circle */}
                                        <div className="flex flex-col items-center min-w-[70px]">
                                            <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${getStepColor(step.key, status, isFailed)
                                                } ${getStepIndex(status) === index || (step.key === "done" && status === "done")
                                                    ? "border-current bg-current/10"
                                                    : getStepIndex(status) > index
                                                        ? "border-current bg-current/10"
                                                        : "border-gray-300 bg-transparent"
                                                }`}>
                                                {getStepIcon(step.key, status, isFailed)}
                                            </div>
                                            <p className={`text-xs mt-1 text-center whitespace-nowrap ${getStepColor(step.key, status, isFailed)}`}>
                                                {step.label}
                                            </p>
                                        </div>

                                        {/* Connector Line */}
                                        {index < JOB_STEPS.length - 1 && (
                                            <div className={`h-0.5 w-16 mx-1 ${getStepIndex(status) > index || (status === "done" && index === JOB_STEPS.length - 2)
                                                ? "bg-green-500"
                                                : "bg-gray-300"
                                                }`} />
                                        )}
                                    </div>
                                ))}
                            </div>

                            {isFailed && jobData.logs && (
                                <p className="text-xs text-red-500 mt-1">
                                    Error: {jobData.logs}
                                </p>
                            )}
                        </div>
                    )

                    if (toastId) {
                        toast.custom((t) => toastContent, {
                            id: toastId,
                            duration: Infinity,
                            position: "top-center",
                        })
                    } else {
                        toastId = toast.custom((t) => toastContent, {
                            duration: Infinity,
                            position: "top-center",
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

