const ChartEmptyState = ({ message = "No data available for selected period" }: { message?: string }) => (
  <div className="border-border flex h-full items-center justify-center rounded-md border border-dashed">
    <p className="text-muted-foreground text-sm">{message}</p>
  </div>
);

export default ChartEmptyState;
