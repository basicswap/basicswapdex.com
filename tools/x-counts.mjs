// npm run x:counts
// Refreshes the saved reply and like counts in src/data/x-posts.json from X's
// syndication endpoint, for every post listed there. That endpoint has no
// repost count, so update "reposts" by hand from the post on x.com.
import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('../src/data/x-posts.json', import.meta.url);
const posts = JSON.parse(await readFile(file, 'utf8'));
const token = (id) => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
const today = new Date().toISOString().slice(0, 10);

for (const id of Object.keys(posts)) {
  const res = await fetch(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${token(id)}&lang=en`, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    console.error(`${id}: HTTP ${res.status}, left as it was`);
    continue;
  }
  const data = await res.json();
  if (data.id_str !== id || !Number.isInteger(data.conversation_count) || !Number.isInteger(data.favorite_count)) {
    console.error(`${id}: unexpected reply, left as it was`);
    continue;
  }
  posts[id] = { ...posts[id], replies: data.conversation_count, likes: data.favorite_count, savedAt: today };
  console.log(`${id}: ${data.conversation_count} replies, ${data.favorite_count} likes (reposts kept at ${posts[id].reposts})`);
}
await writeFile(file, JSON.stringify(posts, null, 2) + '\n');
