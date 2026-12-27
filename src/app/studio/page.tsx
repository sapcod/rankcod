"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLocalAuth } from "@/lib/client-auth";
import {
  NativeCreatorToolkit,
  type CreatorToolTab,
} from "@/components/creator-studio/native-creator-tools";

const VALID_TABS: CreatorToolTab[] = [
  "digital-products",
  "courses",
  "store",
  "payments",
  "refer",
];

function StudioInner() {
  const params = useSearchParams();
  const rawTab = params.get("tab") as CreatorToolTab | null;
  const initialTab: CreatorToolTab =
    rawTab && VALID_TABS.includes(rawTab) ? rawTab : "digital-products";
  const { user } = useLocalAuth();

  return (
    <NativeCreatorToolkit
      initialTab={initialTab}
      ownerEmail={user?.email ?? "creator@degepe.com"}
    />
  );
}

export default function CreatorStudioPage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-[var(--fg-muted)]">Loading Creator Studio…</div>}>
      <StudioInner />
    </Suspense>
  );
}
