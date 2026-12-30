import { BRAND } from "@/config/brand";

/**
 * Public IndexNow ownership key matching `/public/<key>.txt`.
 * Per IndexNow specification, this key is intentionally public so search engines
 * (Bing, Yandex, DuckDuckGo, Seznam, Naver) can verify domain ownership.
 */
export const INDEXNOW_KEY =
  process.env.INDEXNOW_KEY || "443b93823141fcb700553c4f5f2f74ad";

export function getIndexNowKeyLocation(): string {
  const base = BRAND.url.replace(/\/+$/, "");
  return `${base}/${INDEXNOW_KEY}.txt`;
}

export interface IndexNowSubmitResult {
  ok: boolean;
  status: number;
  submitted: number;
}

export async function submitIndexNowUrls(
  urls: string[]
): Promise<IndexNowSubmitResult> {
  const base = BRAND.url.replace(/\/+$/, "");
  const host = new URL(base).host;
  const uniqueUrls = Array.from(
    new Set(
      urls
        .filter(Boolean)
        .map((u) => (/^https?:\/\//i.test(u) ? u : `${base}${u.startsWith("/") ? u : `/${u}`}`))
    )
  ).slice(0, 10000);

  if (uniqueUrls.length === 0) {
    return { ok: true, status: 200, submitted: 0 };
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key: INDEXNOW_KEY,
      keyLocation: getIndexNowKeyLocation(),
      urlList: uniqueUrls,
    }),
  });

  return {
    ok: res.ok || res.status === 202,
    status: res.status,
    submitted: uniqueUrls.length,
  };
}
