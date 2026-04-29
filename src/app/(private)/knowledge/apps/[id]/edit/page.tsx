import { AppEditorPage } from "@/components/layout/pages/knowledge-apps/AppEditorPage";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AppEditorPage mode="edit" appId={id} />;
}
