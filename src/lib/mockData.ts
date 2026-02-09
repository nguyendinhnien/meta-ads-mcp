// Mock data for UA Dashboard

export const geoOptions = ['All', 'US', 'UK', 'DE', 'JP', 'KR', 'BR', 'IN'];
export const platformOptions = ['All', 'Android', 'iOS'];
export const channelOptions = ['All', 'Facebook', 'Google', 'Apple', 'Other'];
export const campaignOptions = ['All', 'Summer Sale 2024', 'Holiday Push', 'Brand Awareness', 'Retargeting Q4'];
export const adSetOptions = ['All', 'Lookalike 1%', 'Interest Gaming', 'Broad Audience', 'Custom Audience'];
export const adOptions = ['All', 'Video 30s', 'Playable Ad', 'Static Banner', 'Carousel'];

export interface KPIMetric {
  label: string;
  value: number;
  previousValue: number;
  format: 'currency' | 'percentage' | 'number';
  prefix?: string;
}

export const kpiMetrics: KPIMetric[] = [
  { label: 'Spending', value: 245680, previousValue: 218450, format: 'currency' },
  { label: 'CPD', value: 2.45, previousValue: 2.72, format: 'currency' },
  { label: 'ROAS 0', value: 0.12, previousValue: 0.11, format: 'percentage' },
  { label: 'ROAS 1', value: 0.28, previousValue: 0.25, format: 'percentage' },
  { label: 'ROAS 3', value: 0.45, previousValue: 0.42, format: 'percentage' },
  { label: 'ROAS 7', value: 0.68, previousValue: 0.62, format: 'percentage' },
  { label: 'ROAS 15', value: 0.89, previousValue: 0.85, format: 'percentage' },
  { label: 'ROAS 30', value: 1.15, previousValue: 1.08, format: 'percentage' },
  { label: 'CV0', value: 12450, previousValue: 11200, format: 'number' },
  { label: 'CV1', value: 8920, previousValue: 8100, format: 'number' },
  { label: 'CV3', value: 6540, previousValue: 6100, format: 'number' },
  { label: 'CV7', value: 4820, previousValue: 4500, format: 'number' },
  { label: 'CV15', value: 3210, previousValue: 3050, format: 'number' },
  { label: 'CV30', value: 2150, previousValue: 1980, format: 'number' },
];

export const overallChartData = [
  { date: 'Jan 1', spending: 8200, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.65 },
  { date: 'Jan 2', spending: 7800, roas0: 0.12, roas1: 0.28, roas3: 0.44, roas7: 0.67 },
  { date: 'Jan 3', spending: 9100, roas0: 0.10, roas1: 0.25, roas3: 0.41, roas7: 0.63 },
  { date: 'Jan 4', spending: 8500, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69 },
  { date: 'Jan 5', spending: 9400, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66 },
  { date: 'Jan 6', spending: 8900, roas0: 0.14, roas1: 0.30, roas3: 0.47, roas7: 0.71 },
  { date: 'Jan 7', spending: 10200, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64 },
  { date: 'Jan 8', spending: 9800, roas0: 0.13, roas1: 0.28, roas3: 0.45, roas7: 0.68 },
  { date: 'Jan 9', spending: 8600, roas0: 0.12, roas1: 0.27, roas3: 0.44, roas7: 0.67 },
  { date: 'Jan 10', spending: 9200, roas0: 0.15, roas1: 0.31, roas3: 0.48, roas7: 0.72 },
  { date: 'Jan 11', spending: 10500, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69 },
  { date: 'Jan 12', spending: 9700, roas0: 0.12, roas1: 0.28, roas3: 0.45, roas7: 0.68 },
  { date: 'Jan 13', spending: 8400, roas0: 0.14, roas1: 0.30, roas3: 0.47, roas7: 0.70 },
  { date: 'Jan 14', spending: 9900, roas0: 0.11, roas1: 0.26, roas3: 0.43, roas7: 0.65 },
];

export const aiAnalysisInsights = [
  {
    type: 'positive',
    title: 'Strong ROAS 7 Performance',
    description: 'Your D7 ROAS increased by 9.7% compared to last period, indicating improved user monetization.',
    action: 'Consider scaling high-performing campaigns'
  },
  {
    type: 'negative',
    title: 'Rising CPD in Germany',
    description: 'Cost per device in DE market increased by 12% while ROAS remained flat.',
    action: 'Review DE targeting and creative strategy'
  },
  {
    type: 'warning',
    title: 'Brand Awareness Campaign Paused',
    description: 'This campaign had the lowest ROAS but contributed to overall brand visibility.',
    action: 'Evaluate long-term impact before permanent pause'
  },
  {
    type: 'suggestion',
    title: 'Optimize TikTok Spend',
    description: 'TikTok shows the lowest CPD ($1.95) with decent ROAS. Potential for efficient scaling.',
    action: 'Increase TikTok budget by 20-30%'
  }
];

// Time series breakdown data - each segment has daily data
export const timeSeriesBreakdownByGeo: Record<string, Array<{ date: string; spending: number; cpd: number; roas0: number; roas1: number; roas3: number; roas7: number; roas15: number; roas30: number }>> = {
  US: [
    { date: 'Jan 1', spending: 5900, cpd: 2.10, roas0: 0.13, roas1: 0.30, roas3: 0.47, roas7: 0.71, roas15: 0.91, roas30: 1.19 },
    { date: 'Jan 2', spending: 5600, cpd: 2.12, roas0: 0.14, roas1: 0.31, roas3: 0.48, roas7: 0.72, roas15: 0.92, roas30: 1.20 },
    { date: 'Jan 3', spending: 6200, cpd: 2.08, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.70, roas15: 0.90, roas30: 1.18 },
    { date: 'Jan 4', spending: 5800, cpd: 2.15, roas0: 0.15, roas1: 0.32, roas3: 0.49, roas7: 0.74, roas15: 0.94, roas30: 1.23 },
    { date: 'Jan 5', spending: 6400, cpd: 2.11, roas0: 0.14, roas1: 0.31, roas3: 0.48, roas7: 0.72, roas15: 0.92, roas30: 1.20 },
    { date: 'Jan 6', spending: 6100, cpd: 2.18, roas0: 0.15, roas1: 0.33, roas3: 0.50, roas7: 0.75, roas15: 0.95, roas30: 1.24 },
    { date: 'Jan 7', spending: 7000, cpd: 2.09, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.70, roas15: 0.90, roas30: 1.18 },
  ],
  UK: [
    { date: 'Jan 1', spending: 3200, cpd: 2.42, roas0: 0.11, roas1: 0.27, roas3: 0.43, roas7: 0.65, roas15: 0.84, roas30: 1.10 },
    { date: 'Jan 2', spending: 3100, cpd: 2.45, roas0: 0.12, roas1: 0.28, roas3: 0.44, roas7: 0.66, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 3', spending: 3400, cpd: 2.40, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.83, roas30: 1.09 },
    { date: 'Jan 4', spending: 3200, cpd: 2.48, roas0: 0.13, roas1: 0.29, roas3: 0.45, roas7: 0.68, roas15: 0.87, roas30: 1.14 },
    { date: 'Jan 5', spending: 3500, cpd: 2.43, roas0: 0.12, roas1: 0.28, roas3: 0.44, roas7: 0.66, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 6', spending: 3300, cpd: 2.50, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69, roas15: 0.88, roas30: 1.15 },
    { date: 'Jan 7', spending: 3700, cpd: 2.44, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.65, roas15: 0.84, roas30: 1.10 },
  ],
  DE: [
    { date: 'Jan 1', spending: 2800, cpd: 2.58, roas0: 0.10, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.06 },
    { date: 'Jan 2', spending: 2700, cpd: 2.62, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.07 },
    { date: 'Jan 3', spending: 2900, cpd: 2.55, roas0: 0.10, roas1: 0.24, roas3: 0.40, roas7: 0.62, roas15: 0.80, roas30: 1.05 },
    { date: 'Jan 4', spending: 2750, cpd: 2.65, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, roas15: 0.84, roas30: 1.10 },
    { date: 'Jan 5', spending: 2950, cpd: 2.60, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.07 },
    { date: 'Jan 6', spending: 2850, cpd: 2.68, roas0: 0.12, roas1: 0.27, roas3: 0.44, roas7: 0.67, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 7', spending: 3100, cpd: 2.59, roas0: 0.11, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.06 },
  ],
  JP: [
    { date: 'Jan 1', spending: 3000, cpd: 3.08, roas0: 0.14, roas1: 0.32, roas3: 0.50, roas7: 0.75, roas15: 0.97, roas30: 1.26 },
    { date: 'Jan 2', spending: 2900, cpd: 3.12, roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.76, roas15: 0.98, roas30: 1.27 },
    { date: 'Jan 3', spending: 3200, cpd: 3.05, roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.74, roas15: 0.96, roas30: 1.25 },
    { date: 'Jan 4', spending: 3050, cpd: 3.15, roas0: 0.16, roas1: 0.34, roas3: 0.52, roas7: 0.78, roas15: 1.00, roas30: 1.30 },
    { date: 'Jan 5', spending: 3300, cpd: 3.10, roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.76, roas15: 0.98, roas30: 1.27 },
    { date: 'Jan 6', spending: 3150, cpd: 3.18, roas0: 0.16, roas1: 0.35, roas3: 0.53, roas7: 0.79, roas15: 1.01, roas30: 1.31 },
    { date: 'Jan 7', spending: 3500, cpd: 3.08, roas0: 0.14, roas1: 0.32, roas3: 0.50, roas7: 0.75, roas15: 0.97, roas30: 1.26 },
  ],
};

export const timeSeriesBreakdownByChannel: Record<string, Array<{ date: string; spending: number; cpd: number; roas0: number; roas1: number; roas3: number; roas7: number; roas15: number; roas30: number }>> = {
  Facebook: [
    { date: 'Jan 1', spending: 7000, cpd: 2.28, roas0: 0.12, roas1: 0.28, roas3: 0.45, roas7: 0.68, roas15: 0.88, roas30: 1.15 },
    { date: 'Jan 2', spending: 6800, cpd: 2.32, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69, roas15: 0.89, roas30: 1.16 },
    { date: 'Jan 3', spending: 7200, cpd: 2.25, roas0: 0.12, roas1: 0.27, roas3: 0.44, roas7: 0.67, roas15: 0.87, roas30: 1.14 },
    { date: 'Jan 4', spending: 6900, cpd: 2.35, roas0: 0.14, roas1: 0.30, roas3: 0.47, roas7: 0.71, roas15: 0.91, roas30: 1.19 },
    { date: 'Jan 5', spending: 7400, cpd: 2.30, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69, roas15: 0.89, roas30: 1.16 },
    { date: 'Jan 6', spending: 7100, cpd: 2.38, roas0: 0.14, roas1: 0.31, roas3: 0.48, roas7: 0.72, roas15: 0.92, roas30: 1.20 },
    { date: 'Jan 7', spending: 7800, cpd: 2.29, roas0: 0.13, roas1: 0.28, roas3: 0.45, roas7: 0.68, roas15: 0.88, roas30: 1.15 },
  ],
  Google: [
    { date: 'Jan 1', spending: 5200, cpd: 2.55, roas0: 0.10, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.07 },
    { date: 'Jan 2', spending: 5000, cpd: 2.58, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08 },
    { date: 'Jan 3', spending: 5400, cpd: 2.52, roas0: 0.10, roas1: 0.24, roas3: 0.40, roas7: 0.62, roas15: 0.80, roas30: 1.05 },
    { date: 'Jan 4', spending: 5100, cpd: 2.60, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, roas15: 0.84, roas30: 1.10 },
    { date: 'Jan 5', spending: 5500, cpd: 2.56, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08 },
    { date: 'Jan 6', spending: 5300, cpd: 2.62, roas0: 0.12, roas1: 0.27, roas3: 0.44, roas7: 0.67, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 7', spending: 5800, cpd: 2.54, roas0: 0.11, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.07 },
  ],
  ASA: [
    { date: 'Jan 1', spending: 3200, cpd: 3.12, roas0: 0.13, roas1: 0.30, roas3: 0.48, roas7: 0.72, roas15: 0.93, roas30: 1.21 },
    { date: 'Jan 2', spending: 3100, cpd: 3.15, roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.73, roas15: 0.94, roas30: 1.22 },
    { date: 'Jan 3', spending: 3400, cpd: 3.08, roas0: 0.13, roas1: 0.29, roas3: 0.47, roas7: 0.71, roas15: 0.92, roas30: 1.20 },
    { date: 'Jan 4', spending: 3250, cpd: 3.18, roas0: 0.15, roas1: 0.32, roas3: 0.50, roas7: 0.75, roas15: 0.96, roas30: 1.25 },
    { date: 'Jan 5', spending: 3500, cpd: 3.13, roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.73, roas15: 0.94, roas30: 1.22 },
    { date: 'Jan 6', spending: 3350, cpd: 3.20, roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.76, roas15: 0.97, roas30: 1.26 },
    { date: 'Jan 7', spending: 3700, cpd: 3.11, roas0: 0.14, roas1: 0.30, roas3: 0.48, roas7: 0.72, roas15: 0.93, roas30: 1.21 },
  ],
  TikTok: [
    { date: 'Jan 1', spending: 2100, cpd: 1.92, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.65, roas15: 0.84, roas30: 1.10 },
    { date: 'Jan 2', spending: 2000, cpd: 1.95, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 3', spending: 2200, cpd: 1.90, roas0: 0.11, roas1: 0.25, roas3: 0.41, roas7: 0.64, roas15: 0.83, roas30: 1.09 },
    { date: 'Jan 4', spending: 2050, cpd: 1.98, roas0: 0.13, roas1: 0.28, roas3: 0.44, roas7: 0.68, roas15: 0.87, roas30: 1.14 },
    { date: 'Jan 5', spending: 2250, cpd: 1.93, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 6', spending: 2150, cpd: 2.00, roas0: 0.13, roas1: 0.28, roas3: 0.45, roas7: 0.69, roas15: 0.88, roas30: 1.15 },
    { date: 'Jan 7', spending: 2400, cpd: 1.91, roas0: 0.12, roas1: 0.26, roas3: 0.42, roas7: 0.65, roas15: 0.84, roas30: 1.10 },
  ],
};

export const timeSeriesBreakdownByPlatform: Record<string, Array<{ date: string; spending: number; cpd: number; roas0: number; roas1: number; roas3: number; roas7: number; roas15: number; roas30: number }>> = {
  Android: [
    { date: 'Jan 1', spending: 10200, cpd: 2.08, roas0: 0.10, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.07 },
    { date: 'Jan 2', spending: 9800, cpd: 2.12, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08 },
    { date: 'Jan 3', spending: 10600, cpd: 2.05, roas0: 0.10, roas1: 0.24, roas3: 0.40, roas7: 0.62, roas15: 0.80, roas30: 1.05 },
    { date: 'Jan 4', spending: 10100, cpd: 2.15, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, roas15: 0.84, roas30: 1.10 },
    { date: 'Jan 5', spending: 10800, cpd: 2.10, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08 },
    { date: 'Jan 6', spending: 10400, cpd: 2.18, roas0: 0.12, roas1: 0.27, roas3: 0.44, roas7: 0.67, roas15: 0.85, roas30: 1.11 },
    { date: 'Jan 7', spending: 11200, cpd: 2.09, roas0: 0.11, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.07 },
  ],
  iOS: [
    { date: 'Jan 1', spending: 7400, cpd: 2.92, roas0: 0.13, roas1: 0.30, roas3: 0.48, roas7: 0.73, roas15: 0.94, roas30: 1.23 },
    { date: 'Jan 2', spending: 7200, cpd: 2.95, roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.74, roas15: 0.95, roas30: 1.24 },
    { date: 'Jan 3', spending: 7600, cpd: 2.88, roas0: 0.13, roas1: 0.29, roas3: 0.47, roas7: 0.72, roas15: 0.93, roas30: 1.22 },
    { date: 'Jan 4', spending: 7300, cpd: 2.98, roas0: 0.15, roas1: 0.32, roas3: 0.50, roas7: 0.76, roas15: 0.97, roas30: 1.27 },
    { date: 'Jan 5', spending: 7700, cpd: 2.93, roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.74, roas15: 0.95, roas30: 1.24 },
    { date: 'Jan 6', spending: 7500, cpd: 3.00, roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.77, roas15: 0.98, roas30: 1.28 },
    { date: 'Jan 7', spending: 8000, cpd: 2.91, roas0: 0.14, roas1: 0.30, roas3: 0.48, roas7: 0.73, roas15: 0.94, roas30: 1.23 },
  ],
};

export const breakdownByGeo = [
  { name: 'US', roas0: 0.14, roas1: 0.31, roas3: 0.48, roas7: 0.72, roas15: 0.92, roas30: 1.21, spending: 82500, cpd: 2.15 },
  { name: 'UK', roas0: 0.12, roas1: 0.28, roas3: 0.44, roas7: 0.66, roas15: 0.85, roas30: 1.12, spending: 45200, cpd: 2.45 },
  { name: 'DE', roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08, spending: 38600, cpd: 2.62 },
  { name: 'JP', roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.76, roas15: 0.98, roas30: 1.28, spending: 42300, cpd: 3.12 },
  { name: 'KR', roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69, roas15: 0.89, roas30: 1.16, spending: 21800, cpd: 2.85 },
  { name: 'BR', roas0: 0.10, roas1: 0.24, roas3: 0.39, roas7: 0.60, roas15: 0.78, roas30: 1.02, spending: 15280, cpd: 1.45 },
];

export const breakdownByChannel = [
  { name: 'Facebook', roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69, roas15: 0.89, roas30: 1.16, spending: 98400, cpd: 2.32 },
  { name: 'Google', roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08, spending: 72300, cpd: 2.58 },
  { name: 'ASA', roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.73, roas15: 0.94, roas30: 1.22, spending: 45600, cpd: 3.15 },
  { name: 'TikTok', roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, roas15: 0.85, roas30: 1.11, spending: 29380, cpd: 1.95 },
];

export const breakdownByPlatform = [
  { name: 'Android', roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, roas15: 0.82, roas30: 1.08, spending: 142500, cpd: 2.12 },
  { name: 'iOS', roas0: 0.14, roas1: 0.31, roas3: 0.49, roas7: 0.74, roas15: 0.95, roas30: 1.24, spending: 103180, cpd: 2.95 },
];

export interface CampaignTableData {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'ended';
  spending: number;
  impressions: number;
  clicks: number;
  installs: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  roas15: number;
  roas30: number;
  cv0: number;
  cv7: number;
  cv30: number;
}

export const campaignTableData: CampaignTableData[] = [
  { id: 'c1', name: 'Summer Sale 2024', status: 'active', spending: 85600, impressions: 4250000, clicks: 127500, installs: 34200, cpd: 2.50, roas0: 0.13, roas1: 0.29, roas3: 0.46, roas7: 0.69, roas15: 0.89, roas30: 1.16, cv0: 4450, cv7: 1720, cv30: 890 },
  { id: 'c2', name: 'Holiday Push', status: 'active', spending: 72400, impressions: 3680000, clicks: 110400, installs: 28500, cpd: 2.54, roas0: 0.12, roas1: 0.27, roas3: 0.44, roas7: 0.67, roas15: 0.86, roas30: 1.12, cv0: 3720, cv7: 1430, cv30: 740 },
  { id: 'c3', name: 'Brand Awareness', status: 'paused', spending: 45200, impressions: 2890000, clicks: 86700, installs: 18900, cpd: 2.39, roas0: 0.11, roas1: 0.25, roas3: 0.41, roas7: 0.63, roas15: 0.81, roas30: 1.06, cv0: 2460, cv7: 950, cv30: 490 },
  { id: 'c4', name: 'Retargeting Q4', status: 'active', spending: 42480, impressions: 1520000, clicks: 60800, installs: 18700, cpd: 2.27, roas0: 0.15, roas1: 0.33, roas3: 0.52, roas7: 0.78, roas15: 1.01, roas30: 1.31, cv0: 2810, cv7: 1080, cv30: 560 },
];

export const adSetTableData = [
  { id: 'as1', name: 'Lookalike 1% - US', campaign: 'Summer Sale 2024', status: 'active', spending: 32400, installs: 12800, cpd: 2.53, roas7: 0.72, cv7: 720 },
  { id: 'as2', name: 'Interest Gaming', campaign: 'Summer Sale 2024', status: 'active', spending: 28600, installs: 11200, cpd: 2.55, roas7: 0.68, cv7: 620 },
  { id: 'as3', name: 'Broad Audience', campaign: 'Holiday Push', status: 'active', spending: 24800, installs: 10100, cpd: 2.46, roas7: 0.65, cv7: 540 },
  { id: 'as4', name: 'Custom Audience', campaign: 'Retargeting Q4', status: 'active', spending: 18200, installs: 8200, cpd: 2.22, roas7: 0.82, cv7: 480 },
];

export const adTableData = [
  { id: 'ad1', name: 'Video 30s - Action', adSet: 'Lookalike 1% - US', status: 'active', spending: 18200, installs: 7200, cpd: 2.53, roas7: 0.74, cv7: 420 },
  { id: 'ad2', name: 'Playable Ad v2', adSet: 'Lookalike 1% - US', status: 'active', spending: 14200, installs: 5600, cpd: 2.54, roas7: 0.69, cv7: 300 },
  { id: 'ad3', name: 'Static Banner - Blue', adSet: 'Interest Gaming', status: 'active', spending: 12800, installs: 5000, cpd: 2.56, roas7: 0.66, cv7: 270 },
  { id: 'ad4', name: 'Carousel - Features', adSet: 'Broad Audience', status: 'paused', spending: 10400, installs: 4200, cpd: 2.48, roas7: 0.63, cv7: 220 },
];

// Target audience (for UA dashboard API mock)
export interface AudienceData {
  id: string;
  name: string;
  type: 'custom_audience' | 'lookalike';
  geo: string;
  channel: string;
  campaign: string;
  spending: number;
  impressions: number;
  clicks: number;
  ctr: number;
  installs: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  cv7: number;
  status: 'top_performer' | 'average' | 'underperformer';
}

export const audienceTableData: AudienceData[] = [
  { id: 'aud1', name: 'High Value Purchasers', type: 'custom_audience', geo: 'US', channel: 'Facebook', campaign: 'Summer Sale 2024', spending: 42500, impressions: 1850000, clicks: 92500, ctr: 5.0, installs: 17000, cpd: 2.50, roas0: 0.14, roas1: 0.31, roas3: 0.48, roas7: 0.76, cv7: 1020, status: 'top_performer' },
  { id: 'aud2', name: 'Lookalike 1% - Purchasers', type: 'lookalike', geo: 'US', channel: 'Facebook', campaign: 'Holiday Push', spending: 38200, impressions: 2100000, clicks: 84000, ctr: 4.0, installs: 14350, cpd: 2.66, roas0: 0.12, roas1: 0.28, roas3: 0.44, roas7: 0.68, cv7: 861, status: 'average' },
  { id: 'aud3', name: 'Lookalike 3% - Installers', type: 'lookalike', geo: 'UK', channel: 'Google', campaign: 'Brand Awareness', spending: 28900, impressions: 1450000, clicks: 50750, ctr: 3.5, installs: 9630, cpd: 3.00, roas0: 0.10, roas1: 0.24, roas3: 0.39, roas7: 0.58, cv7: 578, status: 'underperformer' },
  { id: 'aud4', name: 'Engaged Users 30D', type: 'custom_audience', geo: 'JP', channel: 'TikTok', campaign: 'Retargeting Q4', spending: 35600, impressions: 1620000, clicks: 89100, ctr: 5.5, installs: 15230, cpd: 2.34, roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.79, cv7: 914, status: 'top_performer' },
  { id: 'aud5', name: 'Lookalike 2% - Revenue', type: 'lookalike', geo: 'DE', channel: 'Facebook', campaign: 'Summer Sale 2024', spending: 31400, impressions: 1380000, clicks: 55200, ctr: 4.0, installs: 11220, cpd: 2.80, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, cv7: 673, status: 'average' },
  { id: 'aud6', name: 'Inactive Users 60D', type: 'custom_audience', geo: 'KR', channel: 'Google', campaign: 'Holiday Push', spending: 18200, impressions: 780000, clicks: 23400, ctr: 3.0, installs: 5460, cpd: 3.33, roas0: 0.08, roas1: 0.19, roas3: 0.31, roas7: 0.48, cv7: 328, status: 'underperformer' },
  { id: 'aud7', name: 'Lookalike 5% - Broad', type: 'lookalike', geo: 'BR', channel: 'TikTok', campaign: 'Brand Awareness', spending: 22800, impressions: 1920000, clicks: 67200, ctr: 3.5, installs: 11400, cpd: 2.00, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, cv7: 684, status: 'average' },
  { id: 'aud8', name: 'Cart Abandoners', type: 'custom_audience', geo: 'US', channel: 'ASA', campaign: 'Retargeting Q4', spending: 26300, impressions: 920000, clicks: 55200, ctr: 6.0, installs: 12580, cpd: 2.09, roas0: 0.16, roas1: 0.35, roas3: 0.54, roas7: 0.84, cv7: 755, status: 'top_performer' },
];

// Creative analysis data
export interface CreativeData {
  id: string;
  name: string;
  type: 'full_video' | 'hook' | 'mid_video' | 'outro';
  thumbnail: string;
  geo: string;
  channel: string;
  campaign: string;
  impressions: number;
  clicks: number;
  ctr: number;
  installs: number;
  cpd: number;
  roas7: number;
  cv7: number;
  status: 'top_performer' | 'average' | 'underperformer';
}

export const creativeTableData: CreativeData[] = [
  // Full videos
  { id: 'cr1', name: 'Epic Battle Scene 30s', type: 'full_video', thumbnail: '🎬', geo: 'US', channel: 'Facebook', campaign: 'Summer Sale 2024', impressions: 1250000, clicks: 62500, ctr: 5.0, installs: 18750, cpd: 2.13, roas7: 0.82, cv7: 1125, status: 'top_performer' },
  { id: 'cr2', name: 'Character Showcase 15s', type: 'full_video', thumbnail: '🎬', geo: 'UK', channel: 'TikTok', campaign: 'Holiday Push', impressions: 980000, clicks: 44100, ctr: 4.5, installs: 12740, cpd: 2.35, roas7: 0.71, cv7: 764, status: 'average' },
  { id: 'cr3', name: 'Gameplay Action 20s', type: 'full_video', thumbnail: '🎬', geo: 'JP', channel: 'Google', campaign: 'Brand Awareness', impressions: 760000, clicks: 30400, ctr: 4.0, installs: 8360, cpd: 2.87, roas7: 0.68, cv7: 502, status: 'average' },
  { id: 'cr4', name: 'Story Teaser 25s', type: 'full_video', thumbnail: '🎬', geo: 'DE', channel: 'Facebook', campaign: 'Retargeting Q4', impressions: 540000, clicks: 18900, ctr: 3.5, installs: 5400, cpd: 3.12, roas7: 0.55, cv7: 324, status: 'underperformer' },
  
  // Hooks (first 3 seconds)
  { id: 'cr5', name: 'Explosion Opener', type: 'hook', thumbnail: '🎣', geo: 'US', channel: 'TikTok', campaign: 'Summer Sale 2024', impressions: 2100000, clicks: 126000, ctr: 6.0, installs: 31500, cpd: 1.98, roas7: 0.88, cv7: 1890, status: 'top_performer' },
  { id: 'cr6', name: 'Question Hook', type: 'hook', thumbnail: '🎣', geo: 'KR', channel: 'Facebook', campaign: 'Holiday Push', impressions: 1650000, clicks: 82500, ctr: 5.0, installs: 21450, cpd: 2.21, roas7: 0.75, cv7: 1287, status: 'average' },
  { id: 'cr7', name: 'Shocking Stat', type: 'hook', thumbnail: '🎣', geo: 'BR', channel: 'Google', campaign: 'Brand Awareness', impressions: 890000, clicks: 35600, ctr: 4.0, installs: 9790, cpd: 2.55, roas7: 0.62, cv7: 587, status: 'underperformer' },
  { id: 'cr8', name: 'Celebrity Cameo', type: 'hook', thumbnail: '🎣', geo: 'JP', channel: 'TikTok', campaign: 'Retargeting Q4', impressions: 1420000, clicks: 78100, ctr: 5.5, installs: 19170, cpd: 2.08, roas7: 0.79, cv7: 1150, status: 'average' },
  
  // Mid-video content
  { id: 'cr9', name: 'Feature Demo Segment', type: 'mid_video', thumbnail: '🎞️', geo: 'US', channel: 'Google', campaign: 'Summer Sale 2024', impressions: 920000, clicks: 41400, ctr: 4.5, installs: 11040, cpd: 2.42, roas7: 0.74, cv7: 662, status: 'average' },
  { id: 'cr10', name: 'Boss Battle Clip', type: 'mid_video', thumbnail: '🎞️', geo: 'UK', channel: 'Facebook', campaign: 'Holiday Push', impressions: 780000, clicks: 39000, ctr: 5.0, installs: 10140, cpd: 2.18, roas7: 0.81, cv7: 608, status: 'top_performer' },
  { id: 'cr11', name: 'Reward System Explainer', type: 'mid_video', thumbnail: '🎞️', geo: 'DE', channel: 'TikTok', campaign: 'Brand Awareness', impressions: 560000, clicks: 22400, ctr: 4.0, installs: 6160, cpd: 2.76, roas7: 0.58, cv7: 370, status: 'underperformer' },
  { id: 'cr12', name: 'PvP Gameplay', type: 'mid_video', thumbnail: '🎞️', geo: 'KR', channel: 'ASA', campaign: 'Retargeting Q4', impressions: 650000, clicks: 32500, ctr: 5.0, installs: 8450, cpd: 2.31, roas7: 0.77, cv7: 507, status: 'average' },
  
  // Outros (end cards)
  { id: 'cr13', name: 'Download CTA Bold', type: 'outro', thumbnail: '🏁', geo: 'US', channel: 'Facebook', campaign: 'Summer Sale 2024', impressions: 1100000, clicks: 66000, ctr: 6.0, installs: 17600, cpd: 1.93, roas7: 0.91, cv7: 1056, status: 'top_performer' },
  { id: 'cr14', name: 'Limited Offer End', type: 'outro', thumbnail: '🏁', geo: 'JP', channel: 'TikTok', campaign: 'Holiday Push', impressions: 870000, clicks: 43500, ctr: 5.0, installs: 11310, cpd: 2.28, roas7: 0.73, cv7: 679, status: 'average' },
  { id: 'cr15', name: 'Simple Logo Close', type: 'outro', thumbnail: '🏁', geo: 'BR', channel: 'Google', campaign: 'Brand Awareness', impressions: 420000, clicks: 14700, ctr: 3.5, installs: 4200, cpd: 3.21, roas7: 0.48, cv7: 252, status: 'underperformer' },
  { id: 'cr16', name: 'Social Proof End', type: 'outro', thumbnail: '🏁', geo: 'UK', channel: 'ASA', campaign: 'Retargeting Q4', impressions: 680000, clicks: 37400, ctr: 5.5, installs: 9180, cpd: 2.15, roas7: 0.84, cv7: 551, status: 'top_performer' },
];

// Available metrics for custom dashboard
export const availableMetrics = [
  { id: 'spending', label: 'Spending', format: 'currency', category: 'cost' },
  { id: 'cpd', label: 'CPD', format: 'currency', category: 'cost' },
  { id: 'roas0', label: 'ROAS 0', format: 'percentage', category: 'performance' },
  { id: 'roas1', label: 'ROAS 1', format: 'percentage', category: 'performance' },
  { id: 'roas3', label: 'ROAS 3', format: 'percentage', category: 'performance' },
  { id: 'roas7', label: 'ROAS 7', format: 'percentage', category: 'performance' },
  { id: 'roas15', label: 'ROAS 15', format: 'percentage', category: 'performance' },
  { id: 'roas30', label: 'ROAS 30', format: 'percentage', category: 'performance' },
  { id: 'cv0', label: 'CV0', format: 'number', category: 'conversion' },
  { id: 'cv1', label: 'CV1', format: 'number', category: 'conversion' },
  { id: 'cv3', label: 'CV3', format: 'number', category: 'conversion' },
  { id: 'cv7', label: 'CV7', format: 'number', category: 'conversion' },
  { id: 'cv15', label: 'CV15', format: 'number', category: 'conversion' },
  { id: 'cv30', label: 'CV30', format: 'number', category: 'conversion' },
  { id: 'impressions', label: 'Impressions', format: 'number', category: 'reach' },
  { id: 'clicks', label: 'Clicks', format: 'number', category: 'reach' },
  { id: 'installs', label: 'Installs', format: 'number', category: 'reach' },
];

export const visualizationTypes = [
  { id: 'line', label: 'Line Chart', icon: 'TrendingUp' },
  { id: 'bar', label: 'Bar Chart', icon: 'BarChart3' },
  { id: 'column', label: 'Column Chart', icon: 'BarChart' },
  { id: 'area', label: 'Area Chart', icon: 'AreaChart' },
  { id: 'stacked-bar', label: 'Stacked Bar', icon: 'BarChart3' },
  { id: 'combo', label: 'Combo Chart', icon: 'Activity' },
  { id: 'kpi', label: 'KPI Card', icon: 'Hash' },
  { id: 'table', label: 'Data Table', icon: 'Table' },
];
