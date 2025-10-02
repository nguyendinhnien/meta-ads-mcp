import React from 'react';
import { AIEvaluationBox } from './ai-evaluation-box';
import { MetricsGrid } from './metrics-grid';
import CopyId from "@/components/custom/copy-id";
import { AdSetsTable } from './adsets-table';

interface CampaignCardProps {
  campaign: { id: string, name: string };
}

export const CampaignCard: React.FC<CampaignCardProps> = ({ campaign }) => {

  const DAYS = 30;


  return (
    <div className="border-2 border-gradient-rainbow rounded-lg p-6 relative overflow-hidden">
      <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 via-blue-500 via-indigo-500 to-purple-500 p-[2px]">
        <div className="h-full w-full rounded-lg bg-white"></div>
      </div>
      <div className="relative z-10">
        <div className="mb-4">
          <h3 className="text-lg font-semibold break-words">{campaign.name}</h3>
          <p className="text-sm text-gray-500 flex gap-1 pt-1"><CopyId id={campaign.id} /> {campaign.id}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-6">
            <MetricsGrid id={campaign.id} days={DAYS} />
            <AdSetsTable id={campaign.id} days={DAYS} />
          </div>
          <AIEvaluationBox id={campaign.id} days={DAYS} />
        </div>
      </div>
    </div>
  );
};