export const RECAP_PNG_FILENAME = "strava-wrapped-all-time.png";
export const RECAP_SHARE_TITLE = "Strava Wrapped all-time";
export const RECAP_CARD_BACKGROUND = "#16131f";
export const RECAP_EXPORT_ERROR = "Could not export this recap.";

export function recapCaptureOptions(): {
  pixelRatio: number;
  backgroundColor: string;
} {
  return {
    pixelRatio: 2,
    backgroundColor: RECAP_CARD_BACKGROUND,
  };
}

export function recapPngFile(blob: Blob): File {
  return new File([blob], RECAP_PNG_FILENAME, { type: "image/png" });
}

export function isShareCancellation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AbortError"
  );
}

export type RecapFileShare = {
  canShare: (data: { files: File[] }) => boolean;
  share: (data: { files: File[]; title: string }) => Promise<void>;
};

type ShareSource = {
  canShare?: (data?: { files?: File[] }) => boolean;
  share?: (data?: { files?: File[]; title?: string }) => Promise<void>;
};

export function recapShareSupport(
  source: ShareSource | undefined,
): RecapFileShare | undefined {
  if (
    source === undefined ||
    source.canShare === undefined ||
    source.share === undefined
  ) {
    return undefined;
  }
  const canShare = source.canShare.bind(source);
  const share = source.share.bind(source);
  return {
    canShare: (data) => canShare({ files: data.files }),
    share: (data) => share({ files: data.files, title: data.title }),
  };
}

export function downloadRecapFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = RECAP_PNG_FILENAME;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function fileIsShareable(share: RecapFileShare, file: File): boolean {
  try {
    return share.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function deliverRecapPng(
  blob: Blob,
  share: RecapFileShare | undefined,
  download: (file: File) => void,
): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = recapPngFile(blob);
  if (share === undefined || !fileIsShareable(share, file)) {
    download(file);
    return "downloaded";
  }
  try {
    await share.share({ files: [file], title: RECAP_SHARE_TITLE });
    return "shared";
  } catch (error) {
    if (isShareCancellation(error)) {
      return "cancelled";
    }
    download(file);
    return "downloaded";
  }
}
