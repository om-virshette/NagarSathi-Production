const envValue = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/"
)
  .trim()
  .replace(/\/+$/, "");

const normalizedUrl =
  envValue.startsWith("http://") || envValue.startsWith("https://")
    ? envValue
    : `https://${envValue}`;

export const API_ORIGIN = normalizedUrl.endsWith("/api")
  ? normalizedUrl.slice(0, -4)
  : normalizedUrl;

export const API_BASE_URL = `${API_ORIGIN}/api/`;

export function resolveMediaUrl(value) {
  if (!value) return "";

  const raw = String(value).trim();
  if (!raw) return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(raw)) {
    return raw;
  }

  if (raw.startsWith("/")) {
    return `${API_ORIGIN}${raw}`;
  }

  if (raw.startsWith("media/")) {
    return `${API_ORIGIN}/${raw}`;
  }

  return `${API_ORIGIN}/media/${raw.replace(/^\/+/, "")}`;
}
