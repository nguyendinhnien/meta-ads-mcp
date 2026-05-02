import { AppEditorPage } from "@/components/layout/pages/knowledge-apps/AppEditorPage";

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
  return <AppEditorPage mode="edit" appId={id} />;
}
