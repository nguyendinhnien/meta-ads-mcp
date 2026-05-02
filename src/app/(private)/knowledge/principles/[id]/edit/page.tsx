import { PrincipleEditorPage } from "@/components/layout/pages/knowledge-principles/PrincipleEditorPage";

// Next.js 15 with `output: "export"` rejects empty results from
// generateStaticParams (treats as "missing"). Return a single placeholder
// so the build succeeds; real ids are resolved by the client editor at
// runtime.
export async function generateStaticParams() {
  return [{ id: "_" }];
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PrincipleEditorPage mode="edit" id={id} />;
}
