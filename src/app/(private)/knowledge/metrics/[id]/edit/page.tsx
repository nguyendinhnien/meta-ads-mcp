import { MetricEditorPage } from "@/components/layout/pages/knowledge-metrics/MetricEditorPage";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MetricEditorPage mode="edit" metricId={id} />;
}
