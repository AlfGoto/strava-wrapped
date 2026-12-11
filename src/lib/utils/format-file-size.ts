const decimal = new Intl.NumberFormat("en", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${decimal.format(bytes / 1024)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${decimal.format(bytes / (1024 * 1024))} MB`;
  }
  return `${decimal.format(bytes / (1024 * 1024 * 1024))} GB`;
}
