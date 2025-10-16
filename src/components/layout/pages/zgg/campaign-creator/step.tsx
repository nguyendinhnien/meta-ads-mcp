"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2Icon, CircleIcon, ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepConfig {
    id: string;
    title: string;
    description?: string;
    component: React.ReactNode;
    isCompleted?: boolean;
    isDisabled?: boolean;
    validation?: () => boolean | Promise<boolean>;
    validationErrors?: string[];
}

interface StepProps {
    steps: StepConfig[];
    onStepChange?: (currentStep: number, previousStep: number) => void;
    onComplete?: (completedSteps: StepConfig[]) => void;
    showProgress?: boolean;
    showStepNumbers?: boolean;
    allowBackNavigation?: boolean;
    className?: string;
}

export const Step: React.FC<StepProps> = ({
    steps,
    onStepChange,
    onComplete,
    showProgress = true,
    showStepNumbers = true,
    allowBackNavigation = true,
    className
}) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
    const [isValidating, setIsValidating] = useState(false);
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    // Validate that we have at least 2 steps
    if (steps.length < 2) {
        console.warn("Step component requires at least 2 steps");
        return null;
    }

    const progressPercentage = ((currentStep + 1) / steps.length) * 100;

    const handleNext = async () => {
        if (currentStep < steps.length - 1) {
            const currentStepConfig = steps[currentStep];

            // Validate current step if validation function exists
            if (currentStepConfig.validation) {
                setIsValidating(true);
                setValidationErrors([]); // Clear previous errors
                try {
                    const isValid = await currentStepConfig.validation();
                    if (!isValid) {
                        // Use validation errors from step config if available, otherwise use default
                        const stepErrors = currentStepConfig.validationErrors || getValidationErrorsForStep(currentStep);
                        setValidationErrors(stepErrors);
                        return; // Don't proceed if validation fails
                    }
                } catch (error) {
                    console.error("Step validation error:", error);
                    return;
                } finally {
                    setIsValidating(false);
                }
            }

            // Clear validation errors when proceeding
            setValidationErrors([]);

            // Mark current step as completed
            setCompletedSteps(prev => new Set([...prev, currentStepConfig.id]));

            const nextStep = currentStep + 1;
            setCurrentStep(nextStep);
            onStepChange?.(nextStep, currentStep);
        } else {
            // This is the last step, mark as completed and call onComplete
            const currentStepConfig = steps[currentStep];
            setCompletedSteps(prev => new Set([...prev, currentStepConfig.id]));
            onComplete?.(steps);
        }
    };

    const handlePrevious = () => {
        if (currentStep > 0 && allowBackNavigation) {
            const previousStep = currentStep - 1;
            setCurrentStep(previousStep);
            onStepChange?.(previousStep, currentStep);
        }
    };

    const handleStepClick = (stepIndex: number) => {
        // Only allow navigation to completed steps or the current step
        const isCompleted = completedSteps.has(steps[stepIndex].id);
        const isCurrent = stepIndex === currentStep;
        const isPrevious = stepIndex < currentStep;

        if (isCompleted || isCurrent || (isPrevious && allowBackNavigation)) {
            setCurrentStep(stepIndex);
            onStepChange?.(stepIndex, currentStep);
        }
    };

    const isStepCompleted = (stepIndex: number) => {
        return completedSteps.has(steps[stepIndex].id);
    };

    const isStepDisabled = (stepIndex: number) => {
        const step = steps[stepIndex];
        return step.isDisabled || (!isStepCompleted(stepIndex) && stepIndex > currentStep);
    };

    const canProceed = () => {
        const currentStepConfig = steps[currentStep];
        return !currentStepConfig.isDisabled && currentStep < steps.length - 1;
    };

    const canGoBack = () => {
        return currentStep > 0 && allowBackNavigation;
    };

    const isLastStep = currentStep === steps.length - 1;

    // Helper function to get validation errors for each step
    const getValidationErrorsForStep = (stepIndex: number): string[] => {
        const stepErrors: { [key: number]: string[] } = {
            0: ["Campaign name", "Criteria", "Game", "App", "Start date", "Product"], // Campaign Information
            1: ["Budget", "Performance goal", "User target", "Bidding strategy"], // Budget & Bidding
            2: ["Ad Creative", "Invalid YouTube videos"] // Ad Creative
        };
        return stepErrors[stepIndex] || [];
    };

    return (
        <div className={cn("w-full", className)}>
            {/* Progress Bar */}
            {showProgress && (
                <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Step {currentStep + 1} of {steps.length}</span>
                        <span>{Math.round(progressPercentage)}% Complete</span>
                    </div>
                    <Progress value={progressPercentage} className="h-2" />
                </div>
            )}

            {/* Step Indicators */}
            <div className="flex items-center justify-between mb-6">
                {steps.map((step, index) => (
                    <div
                        key={step.id}
                        className={cn(
                            "flex items-center cursor-pointer transition-colors",
                            isStepDisabled(index) && "cursor-not-allowed opacity-50",
                            !isStepDisabled(index) && "hover:opacity-80"
                        )}
                        onClick={() => handleStepClick(index)}
                    >
                        <div className="flex items-center space-x-2">
                            <div
                                className={cn(
                                    "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors",
                                    index === currentStep && "border-primary bg-primary text-primary-foreground",
                                    isStepCompleted(index) && "border-green-500 bg-green-500 text-white",
                                    !isStepCompleted(index) && index !== currentStep && "border-muted-foreground text-muted-foreground"
                                )}
                            >
                                {isStepCompleted(index) ? (
                                    <CheckCircle2Icon className="w-4 h-4" />
                                ) : (
                                    <span className="text-xs font-medium">
                                        {showStepNumbers ? index + 1 : <CircleIcon className="w-4 h-4" />}
                                    </span>
                                )}
                            </div>
                            <div className="hidden sm:block">
                                <div className="text-sm font-medium">{step.title}</div>
                                {step.description && (
                                    <div className="text-xs text-muted-foreground">{step.description}</div>
                                )}
                            </div>
                        </div>
                        {index < steps.length - 1 && (
                            <div className="flex-1 h-px bg-border mx-4" />
                        )}
                    </div>
                ))}
            </div>

            {/* Current Step Content */}
            <Card className="mb-6">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center space-x-2">
                                <Badge variant="secondary">
                                    Step {currentStep + 1}
                                </Badge>
                                <span>{steps[currentStep].title}</span>
                            </CardTitle>
                            {steps[currentStep].description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                    {steps[currentStep].description}
                                </p>
                            )}
                        </div>
                        {steps[currentStep].isCompleted && (
                            <CheckCircle2Icon className="w-5 h-5 text-green-500" />
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Validation Errors */}
                    {validationErrors.length > 0 && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                            <div className="flex">
                                <div className="flex-shrink-0">
                                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div className="ml-3">
                                    <h3 className="text-sm font-medium text-red-800">
                                        Please fix the following errors:
                                    </h3>
                                    <div className="mt-2 text-sm text-red-700">
                                        <ul className="list-disc pl-5 space-y-1">
                                            {validationErrors.map((error, index) => (
                                                <li key={index}>{error}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    {steps[currentStep].component}
                </CardContent>
            </Card>

            {/* Fixed Footer Navigation */}
            <div className="fixed bottom-0 bg-background border-t border-border p-4 z-50" style={{ left: 'var(--sidebar-width, 0px)', right: 0 }}>
                <div className="max-w-6xl mx-auto px-6">
                    <div className="flex items-center justify-between">
                        <Button
                            variant="outline"
                            onClick={handlePrevious}
                            disabled={!canGoBack()}
                            className="flex items-center space-x-2"
                        >
                            <ArrowLeftIcon className="w-4 h-4" />
                            <span>Previous</span>
                        </Button>

                        <div className="flex items-center space-x-2">
                            {isLastStep ? (
                                <Button
                                    onClick={handleNext}
                                    disabled={isValidating || steps[currentStep].isDisabled}
                                    className="flex items-center space-x-2"
                                >
                                    <span>Complete</span>
                                    {isValidating && <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                                </Button>
                            ) : (
                                <Button
                                    onClick={handleNext}
                                    disabled={!canProceed() || isValidating}
                                    className="flex items-center space-x-2"
                                >
                                    <span>Next</span>
                                    <ArrowRightIcon className="w-4 h-4" />
                                    {isValidating && <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Spacer to prevent content from being hidden behind fixed footer */}
            <div className="h-20" />
        </div>
    );
};

// Hook for managing step state
export const useStep = (initialStep: number = 0) => {
    const [currentStep, setCurrentStep] = useState(initialStep);
    const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

    const goToStep = (stepIndex: number) => {
        setCurrentStep(stepIndex);
    };

    const nextStep = () => {
        setCurrentStep(prev => prev + 1);
    };

    const previousStep = () => {
        setCurrentStep(prev => Math.max(0, prev - 1));
    };

    const markStepCompleted = (stepId: string) => {
        setCompletedSteps(prev => new Set([...prev, stepId]));
    };

    const isStepCompleted = (stepId: string) => {
        return completedSteps.has(stepId);
    };

    return {
        currentStep,
        completedSteps,
        goToStep,
        nextStep,
        previousStep,
        markStepCompleted,
        isStepCompleted,
    };
}; 