import React, { useEffect, useState } from 'react';
import { AIEvaluationBox } from './ai-evaluation-box';
import { MetricsGrid } from './metrics-grid';
import CopyId from "@/components/custom/copy-id";
import { AdSetsTable } from './adsets-table';
import { AdsTable } from './ads-table';
import { useSearchParams } from 'next/navigation';
import { useApiCampaign } from '@/lib/hooks/use-api-campaign';
import { Skeleton } from './skeleton';

interface CampaignCardProps {
  campaign: { id: string, name: string };
  days: number;
}

export const CampaignCard: React.FC<CampaignCardProps> = ({ campaign, days }) => {

  const [isExpanded, setIsExpanded] = useState(false);
  const [evaluation, setEvaluation] = useState<string>('');


  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const {
    isLoading,
    isLoading2,
    getListAds,
    getFbCampaignCreator,
    getCampaignAiAnalysis,
  } = useApiCampaign();

  useEffect(() => {
    const fetchCampaignAndGatherData = async () => {
      await getFbCampaignCreator({
        workspaceCode,
        adAccountId,
        campaignId: campaign.id,
      });

      const campaignData = await getCampaignAiAnalysis({
        id: campaign.id, fields: { days }
      });
      const evaluation = campaignData?.evaluation ?? null;
      if (evaluation) {
        setEvaluation(evaluation);
      }

    };
    fetchCampaignAndGatherData();
  }, [campaign, days]);


  return (
    <div className="border-2 border-gradient-rainbow rounded-lg p-6 relative overflow-hidden">
      <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 via-blue-500 via-indigo-500 to-purple-500 p-[2px]">
        <div className="h-full w-full rounded-lg bg-white"></div>
      </div>
      {isLoading ? (
        <div className="relative z-10">
          <Skeleton className="h-6 w-1/3 mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      ) : (
        <div className="relative z-10">
          <div className="mb-4">
            <h3 className="text-lg font-semibold break-words">{campaign.name}</h3>
            <p className="text-sm text-gray-500 flex gap-1 pt-1"><CopyId id={campaign.id} /> {campaign.id}</p>
          </div>
          {isExpanded ? <div className="flex flex-col gap-6">
            <div className="space-y-6">
              <MetricsGrid id={campaign.id} days={days} />
            </div>
            <AIEvaluationBox id={campaign.id} days={days} isExpanded={isExpanded} setIsExpanded={setIsExpanded} isLoading={isLoading2} evaluation={evaluation} />
          </div> : <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-6">
              <MetricsGrid id={campaign.id} days={days} />
            </div>
            <AIEvaluationBox id={campaign.id} days={days} isExpanded={isExpanded} setIsExpanded={setIsExpanded} isLoading={isLoading2} evaluation={evaluation} />
          </div>
          }


          <AdSetsTable id={campaign.id} days={days} />
          <AdsTable id={campaign.id} days={days} />
        </div>
      )}
    </div>
  );
};