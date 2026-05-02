"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PrincipleEditorPage } from "@/components/layout/pages/knowledge-principles/PrincipleEditorPage";

function Inner() {
  const id = useSearchParams().get("id") ?? "";
  return <PrincipleEditorPage mode="edit" id={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
