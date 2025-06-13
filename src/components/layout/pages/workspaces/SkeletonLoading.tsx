import { Skeleton } from "@/components/ui/skeleton";

export const SkeletonLoading = () => {
  return (
    <section className="container p-2 ">
      <div className="flex gap-4 flex-col justify-between w-full">
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[45px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[45px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[45px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[45px] w-full rounded-xl" />
        </div>
      </div>
    </section>
  );
};
