// ---------------------------------------------------------------------------
// Filter options
// ---------------------------------------------------------------------------

export const platformOptions = ["All", "Android", "iOS"];

// ---------------------------------------------------------------------------
// Custom Dashboard UI config (metric definitions and chart types)
// ---------------------------------------------------------------------------

export const availableMetrics = [
  { id: "spending", label: "Spending", format: "currency", category: "cost" },
  { id: "cpd", label: "CPD", format: "currency", category: "cost" },
  { id: "roas0", label: "ROAS 0", format: "percentage", category: "performance" },
  { id: "roas1", label: "ROAS 1", format: "percentage", category: "performance" },
  { id: "roas3", label: "ROAS 3", format: "percentage", category: "performance" },
  { id: "roas7", label: "ROAS 7", format: "percentage", category: "performance" },
  { id: "roas15", label: "ROAS 15", format: "percentage", category: "performance" },
  { id: "roas30", label: "ROAS 30", format: "percentage", category: "performance" },
  { id: "cv0", label: "CV0", format: "number", category: "conversion" },
  { id: "cv1", label: "CV1", format: "number", category: "conversion" },
  { id: "cv3", label: "CV3", format: "number", category: "conversion" },
  { id: "cv7", label: "CV7", format: "number", category: "conversion" },
  { id: "cv15", label: "CV15", format: "number", category: "conversion" },
  { id: "cv30", label: "CV30", format: "number", category: "conversion" },
  { id: "impressions", label: "Impressions", format: "number", category: "reach" },
  { id: "clicks", label: "Clicks", format: "number", category: "reach" },
  { id: "installs", label: "Installs", format: "number", category: "reach" },
];

export const visualizationTypes = [
  { id: "line", label: "Line Chart", icon: "TrendingUp" },
  { id: "bar", label: "Bar Chart", icon: "BarChart3" },
  { id: "column", label: "Column Chart", icon: "BarChart" },
  { id: "area", label: "Area Chart", icon: "AreaChart" },
  { id: "stacked-bar", label: "Stacked Bar", icon: "BarChart3" },
  { id: "combo", label: "Combo Chart", icon: "Activity" },
  { id: "kpi", label: "KPI Card", icon: "Hash" },
  { id: "table", label: "Data Table", icon: "Table" },
];
