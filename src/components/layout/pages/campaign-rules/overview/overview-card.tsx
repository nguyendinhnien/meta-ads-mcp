"use client";
import { Card } from "@/components/ui/card";
import { WavePattern } from "./wave-pattern";

interface OverviewCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: React.ReactNode;
  showWave?: boolean;
  wavePercentage?: number;
  color?: string;
}

export function OverviewCard({
  title,
  value,
  subValue,
  icon,
  showWave = false,
  wavePercentage = 0,
  color = "#2563eb",
}: OverviewCardProps) {
  return (
    <Card className="relative overflow-hidden">
      <div className="p-6 z-20 relative">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {title}
          </p>
          <div className="p-2 bg-gray-50 rounded-lg dark:bg-gray-800">
            {icon}
          </div>
        </div>
        <div className="mt-4">
          <div className="flex items-baseline">
            <h3 className="text-2xl font-semibold">
              {value}
            </h3>
            {subValue && (
              <p className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                {subValue}
              </p>
            )}
          </div>
        </div>
      </div>
      {showWave && (
        <div className="absolute inset-0 opacity-15">
          <WavePattern percentage={wavePercentage} color={color} />
        </div>
      )}
    </Card>
  );
}
