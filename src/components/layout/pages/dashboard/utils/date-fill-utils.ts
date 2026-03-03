export const generateDateRange = (startDate: string, endDate: string): string[] => {
  const dates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  const current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split("T")[0]);
    current.setDate(current.getDate() + 1);
  }

  return dates;
};

export const fillMissingDatesInChart = <T extends { date: string }>(
  data: T[],
  startDate?: string,
  endDate?: string,
): T[] => {
  if (data.length === 0) return [];

  const dates = data.map((d) => d.date).sort();
  const rangeStart = startDate ?? dates[0];
  const rangeEnd = endDate ?? dates[dates.length - 1];
  const completeRange = generateDateRange(rangeStart, rangeEnd);

  const dataMap = new Map(data.map((item) => [item.date, item]));

  return completeRange.map((date) => {
    if (dataMap.has(date)) {
      return dataMap.get(date)!;
    }
    const firstItem = data[0];
    const emptyItem: any = { date };
    Object.keys(firstItem).forEach((key) => {
      if (key !== "date") {
        emptyItem[key] = 0;
      }
    });
    return emptyItem as T;
  });
};
