// Mock UA actions data - records of past UA actions by date
export interface UAAction {
  date: string;
  action: string;
  category: 'budget' | 'creative' | 'targeting' | 'campaign' | 'optimization';
}

export const uaActionsByDate: Record<string, UAAction[]> = {
  'Jan 1': [
    { date: 'Jan 1', action: 'Launched Summer Sale 2024 campaign', category: 'campaign' },
  ],
  'Jan 3': [
    { date: 'Jan 3', action: 'Increased US budget by 20%', category: 'budget' },
    { date: 'Jan 3', action: 'Added 3 new hook creatives', category: 'creative' },
  ],
  'Jan 5': [
    { date: 'Jan 5', action: 'Paused underperforming TikTok ad sets', category: 'optimization' },
  ],
  'Jan 7': [
    { date: 'Jan 7', action: 'Expanded Lookalike 1% to UK market', category: 'targeting' },
    { date: 'Jan 7', action: 'Refreshed mid-video content', category: 'creative' },
  ],
  'Jan 9': [
    { date: 'Jan 9', action: 'Reduced Facebook CPM cap', category: 'optimization' },
  ],
  'Jan 11': [
    { date: 'Jan 11', action: 'Added Cart Abandoners audience', category: 'targeting' },
  ],
  'Jan 13': [
    { date: 'Jan 13', action: 'Budget reallocation to iOS', category: 'budget' },
  ],
};

export const getActionsForDate = (date: string): UAAction[] => {
  return uaActionsByDate[date] || [];
};

export const hasActionsForDate = (date: string): boolean => {
  return !!uaActionsByDate[date] && uaActionsByDate[date].length > 0;
};
