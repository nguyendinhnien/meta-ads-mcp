"use client";
import { useCallback, useEffect, useState } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { RuleStats } from "@/lib/types-rule";
import { OverviewCard } from "./overview-card";
import { BookOpenIcon, UsersIcon, ActivityIcon, GaugeIcon } from "lucide-react";

export default function Overview() {
  const { getRuleStats } = useApiRule();
  const [stats, setStats] = useState<RuleStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const statsResponse = await getRuleStats();
      setStats(statsResponse);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setError('Failed to load data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [getRuleStats]);

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  if (error) {
    return (
      <div className="p-4 text-red-500 bg-red-50 rounded-md border border-red-200">
        {error}
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 pl-6 pr-6">
      <h1 className="text-2xl font-bold mb-6">Campaign Rules Overview</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <OverviewCard
          title="Active Rules"
          value={stats?.active_rules ?? 0}
          subValue={`/ ${stats?.total_rules ?? 0} total`}
          icon={<GaugeIcon className="h-4 w-4" />}
          showWave
          wavePercentage={(stats?.active_rules ?? 0) / (stats?.total_rules ?? 1) * 100}
        />
        <OverviewCard
          title="Rules Created Today"
          value={stats?.rules_created_today ?? 0}
          icon={<BookOpenIcon className="h-4 w-4" />}
        />
        <OverviewCard
          title="Rule Actions Today"
          value={stats?.total_actions_today ?? 0}
          icon={<ActivityIcon className="h-4 w-4" />}
        />
        <OverviewCard
          title="Active Users Today"
          value={stats?.unique_users_today ?? 0}
          icon={<UsersIcon className="h-4 w-4" />}
        />
      </div>
    </div>
  );
}
