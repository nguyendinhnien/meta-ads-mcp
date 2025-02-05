"use client";
import { useState } from "react";
import { useKeys } from "@/providers/keys-provider";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar";
import {cn } from "@/lib/utils";


export const GatherLoading = ({ val = 0 }: { val: number }) => {
  return (
    <div className={cn("p-6 max-w-6xl mx-auto space-y-6",val>100 ? "hidden":"")}>
      {/* Original Campaign Section */}
      <div className="grid grid-cols-1">
        <Card className="md:col-span-1">
          <CardContent className="pt-6 flex flex-col items-center">
            <h2 className="text-lg font-semibold mb-2">
              Gathering data campaign
            </h2>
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
