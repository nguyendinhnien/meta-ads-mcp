"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppEditorPage } from "@/components/layout/pages/knowledge-apps/AppEditorPage";

// Static-export friendly: non-dynamic route, id read from ?id= at runtime
// via useSearchParams. Avoids the [id] + generateStaticParams problem under
// output:"export". useSearchParams requires a Suspense wrapper per Next.js 15.

function Inner() {
  const id = useSearchParams().get("id") ?? "";
  return <AppEditorPage mode="edit" appId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
