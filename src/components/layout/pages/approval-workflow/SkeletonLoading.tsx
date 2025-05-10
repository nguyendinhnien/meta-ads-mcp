import { Skeleton } from "@/components/ui/skeleton";

export const SkeletonLoading = () => {
  return (
    <section className="container p-4 ">
      <div className="flex flex-col gap-4 justify-between w-full">
        <div className="flex flex-col space-y-5">
          <Skeleton className="light:bg-gray-100 h-[85px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-5">
          <Skeleton className="light:bg-gray-100 h-[85px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="light:bg-gray-100 h-[85px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="light:bg-gray-100 h-[85px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="light:bg-gray-100 h-[85px] w-full rounded-xl" />
        </div>
        <div className="flex flex-col space-y-3">
          <Skeleton className="light:bg-gray-100 h-[85px] w-full rounded-xl" />
        </div>
      </div>
    </section>
  );
};
