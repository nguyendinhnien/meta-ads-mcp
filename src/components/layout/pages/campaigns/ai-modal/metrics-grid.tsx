import { useApiCampaign } from '@/lib/hooks/use-api-campaign';
import { CampaignConfig } from '@/lib/types';
import React, { useEffect, useState } from 'react';
import { Skeleton } from './skeleton';
import { Loader2Icon } from 'lucide-react';
import { formatCurrency, formatNumberWithThousandSeparator } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';

interface MetricsGridProps {
  id: string;
  days: number;
}

const MetricItem: React.FC<{ isLoading: boolean; label: string; value: string | number }> = ({ isLoading, label, value }) => (
  <div className="bg-white p-3 rounded-md border border-gray-200 flex items-center flex-col min-w-[110px]">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="text-md font-bold text-gray-900">{isLoading ? <Loader2Icon role="status" className="h-5 w-5 spinner" /> : value}</p>
  </div>
);

export const MetricsGrid: React.FC<MetricsGridProps> = ({ id, days }) => {

  const [campaign, setCampaign] = useState<CampaignConfig | null>(null);

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const {
    isLoading,
    getCampaign,
    // getFbListAds,
    getFbCampaignCreator,
  } = useApiCampaign();

  useEffect(() => {
    const fetchCampaignAndGatherData = async () => {

      await getFbCampaignCreator({
        workspaceCode,
        adAccountId,
        campaignId: id,
      });
      // Get ads
      /* await getFbListAds({
        workspaceCode,
        adAccountId,
        campaignId: id,
      }); */

      const campaignData = await getCampaign({
        campaignCode: id,
        fields: { days }
      });
      const campaign = campaignData?.campaign ?? null;
      if (campaign) {
        setCampaign(campaign);
      }
    };
    fetchCampaignAndGatherData();
  }, [id, days]);

  return (
    <div className="">
      <h4 className="text-md font-semibold text-gray-800 mb-3">Campaign Performance ({days} days)</h4>
      <div className="flex flex-wrap gap-3 text-center justify-between w-full ">
        <MetricItem isLoading={isLoading} label="Spend" value={formatCurrency(campaign?.insights?.spend)} />
        <MetricItem isLoading={isLoading} label="Installs" value={formatNumberWithThousandSeparator(campaign?.insights?.installs)} />
        <MetricItem isLoading={isLoading} label="CPI" value={formatCurrency(campaign?.insights?.cpi)} />
        <MetricItem isLoading={isLoading} label="Reach" value={formatNumberWithThousandSeparator(campaign?.insights?.reach)} />
        <MetricItem isLoading={isLoading} label="Impressions" value={formatNumberWithThousandSeparator(campaign?.insights?.impressions)} />
        <MetricItem isLoading={isLoading} label="Adsets / Ads" value={`${campaign?.totalAdsets} / ${campaign?.totalAds}`} />
      </div>
    </div>
  );
};