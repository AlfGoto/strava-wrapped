export function validateArchiveFile(file: File): string | null {
  if (file.size === 0) {
    return "This file is empty. Choose your Strava export .zip.";
  }

  const lowerName = file.name.toLowerCase();
  if (
    lowerName.endsWith(".zip") ||
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed"
  ) {
    return null;
  }

  return "Only a .zip file works. Drop the archive as downloaded — do not unzip it.";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
