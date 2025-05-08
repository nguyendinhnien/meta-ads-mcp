'use client'

import { useLinkStatus } from 'next/link'
import { Loader2Icon } from "lucide-react";

export default function LoadingIndicator() {
  const { pending } = useLinkStatus()
  return pending ? (
    // <div role="status" aria-label="Loading" className="spinner" />
    <Loader2Icon role="status" className="h-5 w-5 spinner" />
  ) : null
}