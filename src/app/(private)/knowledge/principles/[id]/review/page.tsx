import { PrincipleReviewPage } from "@/components/layout/pages/knowledge-principles/PrincipleReviewPage";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PrincipleReviewPage id={id} />;
}
