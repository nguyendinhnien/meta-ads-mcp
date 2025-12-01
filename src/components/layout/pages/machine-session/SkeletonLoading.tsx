import { Skeleton } from "@/components/ui/skeleton";

export const SkeletonLoading = () => {
  return (
    <section className="container px-2 ">
      <div className="grid grid-cols-1 gap-4 ">
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[60px] rounded-xl" />
          {/* <div className="space-y-2">
            <Skeleton className="zps-bg-muted h-4 w-[250px]" />
            <Skeleton className="zps-bg-muted h-4 w-[200px]" />
          </div> */}
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[60px] rounded-xl" />
          {/* <div className="space-y-2">
            <Skeleton className="zps-bg-muted h-4 w-[250px]" />
            <Skeleton className="zps-bg-muted h-4 w-[200px]" />
          </div> */}
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[60px] rounded-xl" />
          {/* <div className="space-y-2">
            <Skeleton className="zps-bg-muted h-4 w-[250px]" />
            <Skeleton className="zps-bg-muted h-4 w-[200px]" />
          </div> */}
        </div>
        {/* <div className="flex flex-col space-y-3">
          <Skeleton className="zps-bg-muted h-[125px] w-[250px] rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="zps-bg-muted h-4 w-[250px]" />
            <Skeleton className="zps-bg-muted h-4 w-[200px]" />
          </div>
        </div> */}
      </div>
    </section>
  );
};
