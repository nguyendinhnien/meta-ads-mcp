export function SkeletonLoading() {
  return (
    <div className="bg-muted/30 mx-4 mb-4 rounded-xl p-4">
      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-muted/50 h-12 animate-pulse rounded-md"
            aria-hidden
          />
        ))}
      </div>
    </div>
  );
}
