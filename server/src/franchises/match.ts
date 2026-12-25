// Curated ids are only trusted when the title MyAnimeList returns for them matches ours.
// Punctuation such as ! ? ' ♪ ω and a trailing colon can be the only thing separating two seasons.
export const normTitle = (s: string) =>
  s.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(tv\)/g, '')
    .replace(/’/g, "'")
    .replace(/ou/g, 'o').replace(/uu/g, 'u')
    .replace(/[^\p{L}\p{N}!?√∫∬♪':]|:(?!\s*$)/gu, '');

export function titleMatches(node: Record<string, any>, wanted: string) {
  const a = node.alternative_titles;
  const names = [node.title, a?.en, ...(a?.synonyms ?? [])].filter(Boolean) as string[];
  const target = normTitle(wanted);
  return names.some((n) => normTitle(n) === target);
}
