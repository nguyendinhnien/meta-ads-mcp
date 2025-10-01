import React from 'react';
import { AIEvaluationBox } from './ai-evaluation-box';
import { MetricsGrid } from './metrics-grid';
import CopyId from "@/components/custom/copy-id";

interface CampaignCardProps {
  campaign: { id: string, name: string };
}

export const CampaignCard: React.FC<CampaignCardProps> = ({ campaign }) => {

  const DAYS = 30;


  return (
    <div className="border border-gray-200 rounded-lg p-6 shadow-md transition-shadow hover:shadow-indigo-500/20">
      <div className="mb-4">
        <h3 className="text-lg font-semibold  break-words">{campaign.name}</h3>
        <p className="text-sm text-gray-500 flex gap-1 pt-1"><CopyId id={campaign.id} /> {campaign.id}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <MetricsGrid id={campaign.id} days={DAYS} />
        <AIEvaluationBox id={campaign.id} days={DAYS} />
      </div>
    </div>
  );
};