import { PrincipleEditorPage } from "@/components/layout/pages/knowledge-principles/PrincipleEditorPage";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PrincipleEditorPage mode="edit" id={id} />;
}
