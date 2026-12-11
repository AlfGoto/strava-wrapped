"use client";

import { useRouter } from "next/navigation";
import { useWrappedStore } from "@/stores/wrapped-store";

export function ExampleDataButton() {
  const router = useRouter();
  const loadExampleData = useWrappedStore((store) => store.loadExampleData);

  return (
    <button
      type="button"
      className="w-fit text-left text-sm text-muted underline decoration-line underline-offset-4 transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
      onClick={() => {
        loadExampleData();
        router.push("/wrapped");
      }}
    >
      Preview with example data
    </button>
  );
}
