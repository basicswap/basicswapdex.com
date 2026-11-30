// Reply, repost and like counts for the X posts that blog posts embed with
// <XPost>. The counts are fetched once per build from X's syndication
// endpoint (the public one its own embeds and react-tweet read), so visitors
// never contact X. That endpoint is unofficial and returns replies and likes
// but no reposts, so reposts always come from src/data/x-posts.json, and the
// saved replies and likes stand in whenever the fetch fails. Refresh the
// saved numbers with `npm run x:counts`.
import saved from '../data/x-posts.json';

export type XCounts = { replies: number; reposts: number; likes: number };

const SAVED = saved as Record<string, XCounts & { savedAt: string }>;
const cache = new Map<string, Promise<XCounts | undefined>>();

/** The token X's embed sends with each request, derived from the post ID. */
export function syndicationToken(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
}

export async function fetchLiveCounts(id: string): Promise<Pick<XCounts, 'replies' | 'likes'> | undefined> {
  const url = `https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${syndicationToken(id)}&lang=en`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { id_str?: string; conversation_count?: unknown; favorite_count?: unknown };
    const { conversation_count: replies, favorite_count: likes } = data;
    if (data.id_str !== id || !Number.isInteger(replies) || !Number.isInteger(likes)) throw new Error('unexpected reply');
    return { replies: replies as number, likes: likes as number };
  } catch (e) {
    console.warn(`[x-posts] ${id}: using saved counts (${(e as Error).message})`);
    return undefined;
  }
}

/** Counts for a post, or undefined when nothing is saved and the fetch fails. */
export function xPostCounts(id: string): Promise<XCounts | undefined> {
  let pending = cache.get(id);
  if (!pending) {
    pending = fetchLiveCounts(id).then((live) => {
      const base = SAVED[id];
      if (!base && !live) return undefined;
      return { replies: live?.replies ?? base.replies, likes: live?.likes ?? base.likes, reposts: base?.reposts ?? 0 };
    });
    cache.set(id, pending);
  }
  return pending;
}
