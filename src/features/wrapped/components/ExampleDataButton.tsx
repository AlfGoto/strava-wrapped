"use client";

import { useRouter } from "next/navigation";
import { useWrappedStore } from "@/stores/wrapped-store";

export function ExampleDataButton({
  className,
}: {
  className?: string;
}) {
  const router = useRouter();
  const loadExampleData = useWrappedStore((store) => store.loadExampleData);

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        loadExampleData();
        router.push("/wrapped");
      }}
    >
      Preview with example data
    </button>
  );
}
