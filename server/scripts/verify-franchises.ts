// Checks every curated MAL id against the live API:  npm run verify:franchises -w server
import 'dotenv/config';
import { FRANCHISES } from '../src/franchises/data.js';
import { titleMatches } from '../src/franchises/match.js';

const id = process.env.MAL_CLIENT_ID;
if (!id) { console.error('Set MAL_CLIENT_ID in server/.env first.'); process.exit(1); }

const get = async (path: string) => {
  const res = await fetch(`https://api.myanimelist.net/v2${path}`, { headers: { 'X-MAL-CLIENT-ID': id } });
  return { status: res.status, body: res.ok ? ((await res.json()) as any) : null };
};

let problems = 0;
let total = 0;
for (const f of FRANCHISES) {
  for (const e of f.entries) {
    total++;
    const r = await get(`/anime/${e.malId}?fields=title,alternative_titles`);
    await new Promise((done) => setTimeout(done, 400)); // be gentle with MAL
    if (r.body && titleMatches(r.body, e.title)) continue;
    problems++;
    console.log(`\n[${f.slug}] ${e.malId}: expected "${e.title}", MyAnimeList says ${r.body ? `"${r.body.title}"` : `HTTP ${r.status}`}`);
    const s = await get(`/anime?q=${encodeURIComponent(e.title.slice(0, 64))}&limit=3`);
    for (const hit of s.body?.data ?? []) console.log(`    candidate: ${hit.node.id}  ${hit.node.title}`);
  }
}
console.log(`\nChecked ${total} entries in ${FRANCHISES.length} franchises: ${problems} to review.`);
