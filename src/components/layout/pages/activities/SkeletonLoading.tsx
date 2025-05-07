import { Skeleton } from "@/components/ui/skeleton";

export const SkeletonLoading = () => {
  return (
    <section className="container px-2 ">
      <div className="grid grid-cols-1 lg:grid-cols-6 xl:grid-cols-10 gap-8 pt-20 ">
        <div className="lg:col-start-2 lg:col-span-4 xl:col-start-2 xl:col-span-8 flex justify-center sm:justify-between items-center flex-wrap gap-3">
          <div className="flex gap-4 justify-between w-full">
            <div className="flex flex-col space-y-3">
              <Skeleton className="zps-bg-muted h-[125px] w-[250px] rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="zps-bg-muted h-4 w-[250px]" />
                <Skeleton className="zps-bg-muted h-4 w-[200px]" />
              </div>
            </div>
            <div className="flex flex-col space-y-3">
              <Skeleton className="zps-bg-muted h-[125px] w-[250px] rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="zps-bg-muted h-4 w-[250px]" />
                <Skeleton className="zps-bg-muted h-4 w-[200px]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
