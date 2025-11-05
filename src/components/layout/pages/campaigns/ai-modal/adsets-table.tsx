
import { useApiCampaign } from '@/lib/hooks/use-api-campaign';
import { AdsetConfig } from '@/lib/types';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Skeleton } from './skeleton';
import { formatCurrency, formatNumberWithThousandSeparator, truncateName } from '@/lib/utils';
import { ChevronDownIcon, ChevronRightIcon, Loader2Icon } from 'lucide-react';

interface AdSetsTableProps {
  // adsets: AdsetConfig[];
  id: string;
  days: number;
}

export const AdSetsTable: React.FC<AdSetsTableProps> = ({ id, days }) => {

  const [adsets, setAdsets] = useState<AdsetConfig[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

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
    getListAdsets,
  } = useApiCampaign();

  useEffect(() => {
    const fetchCampaignAndGatherData = async () => {
      const responseData = await getListAdsets({
        workspaceCode,
        adAccountId,
        getDaysInsight: days,
        search_campaign: id,
        // status: 'ACTIVE',
      });
      const adsets = (responseData?.adsets ?? []) as AdsetConfig[];
      setAdsets(adsets);
    };
    fetchCampaignAndGatherData();
  }, [id, days]);

  if (!id) {
    return null;
  }


  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-md font-semibold text-gray-800 mb-3 hover:text-gray-600 transition-colors"
      >
        {isExpanded ? (
          <ChevronDownIcon className="w-5 h-5" />
        ) : (
          <ChevronRightIcon className="w-5 h-5" />
        )}
        <span>Ad Set Performance</span>
        {isLoading && <Loader2Icon className="w-4 h-4 ml-2 text-gray-400 animate-spin" />}
      </button>
      {isExpanded && (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y-2 divide-gray-200 bg-white">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-3 py-2 w-[320px]"></th>
                <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Spend</th>
                <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Installs</th>
                <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">CPI</th>
                <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Reach</th>
                <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Impressions</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {adsets.map((adset, index) => (
                <React.Fragment key={adset.id}>
                  {/* <tr className={index > 0 ? 'border-t border-gray-200' : ''}>
                    <td colSpan={5} className="px-4 pt-3 text-sm font-semibold text-gray-900 break-words">
                      <span className="w-[80px] truncate text-left">{adset.name}</span>
                    </td>
                  </tr> */}
                  <tr className="hover:bg-gray-50">
                    <td className="px-4 pt-2 pb-2 text-sm font-semibold text-gray-900 break-words">
                      <span className="text-left">{truncateName(adset.name, 40)}</span>
                    </td>
                    <td className="px-4 pt-2 pb-2 whitespace-nowrap text-sm text-gray-600 text-right">{formatCurrency(adset.insights?.spend)}</td>
                    <td className="px-4 pt-2 pb-2 whitespace-nowrap text-sm text-gray-600 text-right">{formatNumberWithThousandSeparator(adset.insights?.installs)}</td>
                    <td className="px-4 pt-2 pb-2 whitespace-nowrap text-sm text-gray-600 text-right">{formatCurrency(adset.insights?.cpi)}</td>
                    <td className="px-4 pt-2 pb-2 whitespace-nowrap text-sm text-gray-600 text-right">{formatNumberWithThousandSeparator(adset.insights?.reach)}</td>
                    <td className="px-4 pt-2 pb-2 whitespace-nowrap text-sm text-gray-600 text-right">{formatNumberWithThousandSeparator(adset.insights?.impressions)}</td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};