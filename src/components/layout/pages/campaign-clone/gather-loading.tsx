"use client";
import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const GatherLoading = ({ val = 0 }: { val: number }) => {
  return (
    <div className={cn("mx-auto max-w-6xl space-y-6 p-6", val > 100 ? "hidden" : "")}>
      {/* Original Campaign Section */}
      <div className="grid grid-cols-1">
        <Card className="md:col-span-1">
          <CardContent className="flex flex-col items-center pt-6">
            <h2 className="mb-2 text-lg font-semibold">Gathering data campaign</h2>
            <div>
              <AnimatedCircularProgressBar
                max={100}
                min={0}
                value={val}
                gaugePrimaryColor="rgb(79 70 229)"
                gaugeSecondaryColor="rgba(0, 0, 0, 0.1)"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
