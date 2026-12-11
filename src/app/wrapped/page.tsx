"use client";

import { EmptyWrapped } from "@/features/wrapped/components/EmptyWrapped";
import { WrappedShell } from "@/features/wrapped/components/WrappedShell";
import { useWrappedStore } from "@/stores/wrapped-store";

export default function WrappedPage() {
  const view = useWrappedStore((store) => store.state);

  if (view.status === "empty") {
    return <EmptyWrapped />;
  }

  return (
    <WrappedShell
      summary={view.summary}
      isExampleData={view.isExampleData}
    />
  );
}
