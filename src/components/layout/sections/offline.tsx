"use client";
import { Button } from "@/components/ui/button";

export const OfflineSection = () => {
  return (
    <section className="container w-full">
      <div className="grid place-items-center lg:max-w-(--breakpoint-xl) gap-8 mx-auto py-20 md:py-32">
        <div className="text-center space-y-8">
          <div className="max-w-(--breakpoint-md) mx-auto text-center text-4xl md:text-6xl font-bold">
            <h1>
            You are currently offline
            </h1>
          </div>

          <p className="max-w-(--breakpoint-sm) mx-auto text-xl text-muted-foreground">
            {`Please check your internet connection.`}
          </p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    </section>
  );
};
