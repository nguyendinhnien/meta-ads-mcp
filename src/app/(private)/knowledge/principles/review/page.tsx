"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PrincipleReviewPage } from "@/components/layout/pages/knowledge-principles/PrincipleReviewPage";

function Inner() {
  const id = useSearchParams().get("id") ?? "";
  return <PrincipleReviewPage id={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
