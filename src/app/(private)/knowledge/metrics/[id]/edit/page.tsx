import { MetricEditorPage } from "@/components/layout/pages/knowledge-metrics/MetricEditorPage";

// Required by `output: "export"` for dynamic [id]; ids resolved client-side at runtime.
export async function generateStaticParams() {
  return [];
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MetricEditorPage mode="edit" metricId={id} />;
}
