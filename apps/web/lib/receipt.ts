// Limit links in both new submissions and previously stored records.
export function safeReceipt(value: string) {
  if (!/^https:\/\/[^/\\\s]/i.test(value) || /[\s\\]/.test(value) || value.length > 2048)
    return undefined;
  try {
    const url = new URL(value);
    if (url.username || url.password || !url.hostname) return undefined;
    return url;
  } catch { return undefined; }
}
