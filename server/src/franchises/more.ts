import type { Rel, SeedFranchise } from './data.js';

// [malId, title, type, options]. List entries in RELEASE order.
// after: MAL id this entry connects from (default: the previous entry). story: in-universe sort key.
type Row = [number, string, Rel, { after?: number; story?: number; note?: string }?];

const EXPLAIN: Record<Rel, (a: string, b: string) => string> = {
  MAIN: (a, b) => `${a} and ${b} are both main series entries.`,
  SEQUEL: (a, b) => `${b} follows ${a}.`,
  PREQUEL: (a, b) => `${b} is set before ${a}.`,
  MOVIE: (a, b) => `${b} is a film connected to ${a}.`,
  SPIN_OFF: (a, b) => `${b} is a spin-off of ${a}.`,
  OVA_SPECIAL: (a, b) => `${b} is an extra episode release connected to ${a}.`,
  ALTERNATIVE: (a, b) => `${b} is a different version of the story told in ${a}.`,
};

function make(slug: string, name: string, description: string, rows: Row[]): SeedFranchise {
  const story = rows.map((r, i) => ({ i, key: r[3]?.story ?? i + 1 })).sort((a, b) => a.key - b.key || a.i - b.i);
  const chrono = new Map(story.map((s, n) => [s.i, n + 1]));
  return {
    slug, name, description,
    orderNotes: {
      release: 'Order of first release.',
      chronological: 'Story order as curated by AniVerse. It matches release order unless an entry is set earlier; separate versions of a story have no shared timeline.',
      recommended: 'Editorial suggestion: watch in release order, and read any entry notes about retellings.',
    },
    entries: rows.map(([malId, title, type, o], i) => ({ malId, title, type, release: i + 1, chrono: chrono.get(i)!, recommended: i + 1, note: o?.note })),
    edges: rows.slice(1).map(([malId, title, type, o], i) => {
      const from = rows.find((r) => r[0] === o?.after) ?? rows[i];
      return { from: from[0], to: malId, type, explanation: EXPLAIN[type](from[1], title) };
    }),
  };
}

export const MORE_FRANCHISES: SeedFranchise[] = [
  make('soul-eater', 'Soul Eater & Fire Force', 'Atsushi Ohkubo’s shared world: Fire Force is set before Soul Eater.', [
    [3588, 'Soul Eater', 'MAIN', { story: 10, note: 'The anime has its own ending, which differs from the manga.' }],
    [21189, 'Soul Eater Not!', 'SPIN_OFF', { story: 9 }],
    [38671, 'Enen no Shouboutai', 'PREQUEL', { after: 3588, story: 1, note: 'The link to Soul Eater comes from the manga and is a late-story spoiler.' }],
    [40956, 'Enen no Shouboutai: Ni no Shou', 'SEQUEL', { story: 2 }],
    [59229, 'Enen no Shouboutai: San no Shou', 'SEQUEL', { story: 3 }],
  ]),
  make('demon-slayer', 'Demon Slayer', 'Tanjirou Kamado’s fight to restore his sister.', [
    [38000, 'Kimetsu no Yaiba', 'MAIN'],
    [40456, 'Kimetsu no Yaiba Movie: Mugen Ressha-hen', 'MOVIE', { note: 'The TV version of this arc retells the same story.' }],
    [49926, 'Kimetsu no Yaiba: Mugen Ressha-hen', 'ALTERNATIVE', { note: 'TV retelling of the Mugen Train film.' }],
    [47778, 'Kimetsu no Yaiba: Yuukaku-hen', 'SEQUEL'],
    [51019, 'Kimetsu no Yaiba: Katanakaji no Sato-hen', 'SEQUEL'],
    [55701, 'Kimetsu no Yaiba: Hashira Geiko-hen', 'SEQUEL'],
    [59192, 'Kimetsu no Yaiba Movie: Mugenjou-hen Movie 1 - Akaza Sairai', 'MOVIE'],
  ]),
  make('jujutsu-kaisen', 'Jujutsu Kaisen', 'Sorcerers against curses.', [
    [40748, 'Jujutsu Kaisen', 'MAIN', { story: 2 }],
    [48561, 'Jujutsu Kaisen 0 Movie', 'PREQUEL', { story: 1 }],
    [51009, 'Jujutsu Kaisen 2nd Season', 'SEQUEL', { after: 40748, story: 3 }],
    [57658, 'Jujutsu Kaisen: Shimetsu Kaiyuu - Zenpen', 'SEQUEL', { story: 4 }],
  ]),
  make('my-hero-academia', 'My Hero Academia', 'Izuku Midoriya’s path to becoming a hero.', [
    [31964, 'Boku no Hero Academia', 'MAIN'],
    [33486, 'Boku no Hero Academia 2nd Season', 'SEQUEL'],
    [36456, 'Boku no Hero Academia 3rd Season', 'SEQUEL'],
    [36896, 'Boku no Hero Academia the Movie 1: Futari no Hero', 'MOVIE'],
    [38408, 'Boku no Hero Academia 4th Season', 'SEQUEL', { after: 36456 }],
    [39565, 'Boku no Hero Academia the Movie 2: Heroes:Rising', 'MOVIE'],
    [41587, 'Boku no Hero Academia 5th Season', 'SEQUEL', { after: 38408 }],
    [44200, "Boku no Hero Academia the Movie 3: World Heroes' Mission", 'MOVIE'],
    [49918, 'Boku no Hero Academia 6th Season', 'SEQUEL', { after: 41587 }],
    [54789, 'Boku no Hero Academia 7th Season', 'SEQUEL'],
  ]),
  make('dragon-ball', 'Dragon Ball', 'Son Goku’s adventures across several series.', [
    [223, 'Dragon Ball', 'MAIN', { story: 1 }],
    [813, 'Dragon Ball Z', 'SEQUEL', { story: 2 }],
    [225, 'Dragon Ball GT', 'ALTERNATIVE', { story: 5, note: 'A separate continuation from Dragon Ball Super.' }],
    [6033, 'Dragon Ball Kai', 'ALTERNATIVE', { after: 813, story: 2.5, note: 'A recut of Dragon Ball Z.' }],
    [30694, 'Dragon Ball Super', 'SEQUEL', { after: 813, story: 3 }],
    [36946, 'Dragon Ball Super: Broly', 'MOVIE', { story: 4 }],
  ]),
  make('bleach', 'Bleach', 'Ichigo Kurosaki and the Soul Reapers.', [
    [269, 'Bleach', 'MAIN'],
    [41467, 'Bleach: Sennen Kessen-hen', 'SEQUEL'],
    [53998, 'Bleach: Sennen Kessen-hen - Ketsubetsu-tan', 'SEQUEL'],
    [56784, 'Bleach: Sennen Kessen-hen - Soukoku-tan', 'SEQUEL'],
  ]),
  make('hunter-x-hunter', 'Hunter x Hunter', 'Two television adaptations of the same manga.', [
    [136, 'Hunter x Hunter', 'MAIN'],
    [11061, 'Hunter x Hunter (2011)', 'ALTERNATIVE'],
  ]),
  make('one-punch-man', 'One Punch Man', 'A hero who wins with a single punch.', [
    [30276, 'One Punch Man', 'MAIN'],
    [34134, 'One Punch Man 2nd Season', 'SEQUEL'],
    [52807, 'One Punch Man 3', 'SEQUEL'],
  ]),
  make('tokyo-ghoul', 'Tokyo Ghoul', 'Ken Kaneki between humans and ghouls.', [
    [22319, 'Tokyo Ghoul', 'MAIN'],
    [27899, 'Tokyo Ghoul √A', 'SEQUEL'],
    [36511, 'Tokyo Ghoul:re', 'SEQUEL'],
    [37799, 'Tokyo Ghoul:re 2nd Season', 'SEQUEL'],
  ]),
  make('sword-art-online', 'Sword Art Online', 'Kirito’s journey through virtual worlds.', [
    [11757, 'Sword Art Online', 'MAIN'],
    [21881, 'Sword Art Online II', 'SEQUEL'],
    [31765, 'Sword Art Online Movie: Ordinal Scale', 'MOVIE'],
    [36474, 'Sword Art Online: Alicization', 'SEQUEL'],
    [39597, 'Sword Art Online: Alicization - War of Underworld', 'SEQUEL'],
    [40540, 'Sword Art Online: Alicization - War of Underworld 2nd Season', 'SEQUEL'],
  ]),
  make('steins-gate', 'Steins;Gate', 'Time travel and its consequences.', [
    [9253, 'Steins;Gate', 'MAIN'],
    [11577, 'Steins;Gate Movie: Fuka Ryouiki no Déjà vu', 'MOVIE'],
    [30484, 'Steins;Gate 0', 'ALTERNATIVE', { after: 9253, note: 'Set on a different world line. Watch after Steins;Gate.' }],
  ]),
  make('code-geass', 'Code Geass', 'Lelouch’s rebellion.', [
    [1575, 'Code Geass: Hangyaku no Lelouch', 'MAIN'],
    [2904, 'Code Geass: Hangyaku no Lelouch R2', 'SEQUEL'],
  ]),
  make('evangelion', 'Evangelion', 'The original series, its concluding film and the Rebuild films.', [
    [30, 'Neon Genesis Evangelion', 'MAIN'],
    [32, 'Neon Genesis Evangelion: The End of Evangelion', 'MOVIE'],
    [2759, 'Evangelion: 1.0 You Are (Not) Alone', 'ALTERNATIVE', { after: 30 }],
    [3784, 'Evangelion: 2.0 You Can (Not) Advance', 'SEQUEL'],
    [3785, 'Evangelion: 3.0 You Can (Not) Redo', 'SEQUEL'],
    [3786, 'Evangelion: 3.0+1.0 Thrice Upon a Time', 'SEQUEL'],
  ]),
  make('cowboy-bebop', 'Cowboy Bebop', 'Bounty hunters aboard the Bebop.', [
    [1, 'Cowboy Bebop', 'MAIN'],
    [5, 'Cowboy Bebop: Tengoku no Tobira', 'MOVIE', { note: 'Set during the series, before its finale.' }],
  ]),
  make('fate', 'Fate', 'The Holy Grail War (selected entries).', [
    [356, 'Fate/stay night', 'MAIN', { story: 2 }],
    [10087, 'Fate/Zero', 'PREQUEL', { story: 1 }],
    [11741, 'Fate/Zero 2nd Season', 'SEQUEL', { story: 1.5 }],
    [22297, 'Fate/stay night: Unlimited Blade Works', 'ALTERNATIVE', { after: 356, story: 3 }],
    [28701, 'Fate/stay night: Unlimited Blade Works 2nd Season', 'SEQUEL', { story: 4 }],
  ]),
  make('haikyu', 'Haikyu!!', 'Karasuno High’s volleyball team.', [
    [20583, 'Haikyuu!!', 'MAIN'],
    [28891, 'Haikyuu!! Second Season', 'SEQUEL'],
    [32935, 'Haikyuu!! Karasuno Koukou vs. Shiratorizawa Gakuen Koukou', 'SEQUEL'],
    [38883, 'Haikyuu!! To the Top', 'SEQUEL'],
    [40776, 'Haikyuu!! To the Top Part 2', 'SEQUEL'],
    [52742, 'Haikyuu!! Movie: Gomisuteba no Kessen', 'MOVIE'],
  ]),
  make('mob-psycho-100', 'Mob Psycho 100', 'A gifted esper growing up.', [
    [32182, 'Mob Psycho 100', 'MAIN'],
    [37510, 'Mob Psycho 100 II', 'SEQUEL'],
    [50172, 'Mob Psycho 100 III', 'SEQUEL'],
  ]),
  make('re-zero', 'Re:Zero', 'Subaru Natsuki starting over.', [
    [31240, 'Re:Zero kara Hajimeru Isekai Seikatsu', 'MAIN'],
    [39587, 'Re:Zero kara Hajimeru Isekai Seikatsu 2nd Season', 'SEQUEL'],
    [42203, 'Re:Zero kara Hajimeru Isekai Seikatsu 2nd Season Part 2', 'SEQUEL'],
    [54857, 'Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season', 'SEQUEL'],
  ]),
  make('vinland-saga', 'Vinland Saga', 'Thorfinn’s journey through the Viking age.', [
    [37521, 'Vinland Saga', 'MAIN'],
    [49387, 'Vinland Saga Season 2', 'SEQUEL'],
  ]),
  make('dr-stone', 'Dr. Stone', 'Rebuilding civilisation with science.', [
    [38691, 'Dr. Stone', 'MAIN'],
    [40852, 'Dr. Stone: Stone Wars', 'SEQUEL'],
    [48549, 'Dr. Stone: New World', 'SEQUEL'],
  ]),
  make('promised-neverland', 'The Promised Neverland', 'Children escaping Grace Field House.', [
    [37779, 'Yakusoku no Neverland', 'MAIN'],
    [39617, 'Yakusoku no Neverland 2nd Season', 'SEQUEL'],
  ]),
  make('chainsaw-man', 'Chainsaw Man', 'Denji, devil hunter.', [
    [44511, 'Chainsaw Man', 'MAIN'],
    [57555, 'Chainsaw Man Movie: Reze-hen', 'MOVIE'],
  ]),
  make('spy-x-family', 'Spy x Family', 'A pretend family with real secrets.', [
    [50265, 'Spy x Family', 'MAIN'],
    [50602, 'Spy x Family Part 2', 'SEQUEL'],
    [53887, 'Spy x Family Season 2', 'SEQUEL'],
  ]),
  make('frieren', 'Frieren', 'An elf mage’s journey after the hero’s quest.', [
    [52991, 'Sousou no Frieren', 'MAIN'],
    [59978, 'Sousou no Frieren 2nd Season', 'SEQUEL'],
  ]),
  make('bungo-stray-dogs', 'Bungo Stray Dogs', 'The Armed Detective Agency.', [
    [31478, 'Bungou Stray Dogs', 'MAIN'],
    [32867, 'Bungou Stray Dogs 2nd Season', 'SEQUEL'],
    [38003, 'Bungou Stray Dogs 3rd Season', 'SEQUEL'],
    [50330, 'Bungou Stray Dogs 4th Season', 'SEQUEL'],
    [54898, 'Bungou Stray Dogs 5th Season', 'SEQUEL'],
  ]),
  make('kaguya-sama', 'Kaguya-sama: Love is War', 'A battle of wits over who confesses first.', [
    [37999, 'Kaguya-sama wa Kokurasetai: Tensai-tachi no Renai Zunousen', 'MAIN'],
    [40591, 'Kaguya-sama wa Kokurasetai? Tensai-tachi no Renai Zunousen', 'SEQUEL'],
    [43608, 'Kaguya-sama wa Kokurasetai: Ultra Romantic', 'SEQUEL'],
  ]),
  make('overlord', 'Overlord', 'A player trapped as his game character.', [
    [29803, 'Overlord', 'MAIN'],
    [35073, 'Overlord II', 'SEQUEL'],
    [37675, 'Overlord III', 'SEQUEL'],
    [48895, 'Overlord IV', 'SEQUEL'],
  ]),
  make('slime', 'That Time I Got Reincarnated as a Slime', 'A new life as a slime (main seasons).', [
    [37430, 'Tensei shitara Slime Datta Ken', 'MAIN'],
    [39551, 'Tensei shitara Slime Datta Ken 2nd Season', 'SEQUEL'],
  ]),
  make('mushoku-tensei', 'Mushoku Tensei', 'Rudeus Greyrat’s second life.', [
    [39535, 'Mushoku Tensei: Isekai Ittara Honki Dasu', 'MAIN'],
    [45576, 'Mushoku Tensei: Isekai Ittara Honki Dasu Part 2', 'SEQUEL'],
    [51179, 'Mushoku Tensei II: Isekai Ittara Honki Dasu', 'SEQUEL'],
  ]),
  make('classroom-of-the-elite', 'Classroom of the Elite', 'Competition at an elite high school.', [
    [35507, 'Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e', 'MAIN'],
    [51096, 'Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e 2nd Season', 'SEQUEL'],
    [51180, 'Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e 3rd Season', 'SEQUEL'],
  ]),
  make('fire-force', 'Fire Force', 'Special fire brigades against spontaneous combustion.', [
    [38671, 'Enen no Shouboutai', 'MAIN'],
    [40956, 'Enen no Shouboutai: Ni no Shou', 'SEQUEL'],
  ]),
  make('fairy-tail', 'Fairy Tail', 'The wizards of the Fairy Tail guild.', [
    [6702, 'Fairy Tail', 'MAIN'],
    [22043, 'Fairy Tail (2014)', 'SEQUEL'],
    [35972, 'Fairy Tail: Final Series', 'SEQUEL'],
  ]),
  make('jojo', "JoJo's Bizarre Adventure", 'Generations of the Joestar family (TV series).', [
    [14719, 'JoJo no Kimyou na Bouken (TV)', 'MAIN'],
    [20899, 'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders', 'SEQUEL'],
    [26055, 'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders 2nd Season', 'SEQUEL'],
    [31933, 'JoJo no Kimyou na Bouken Part 4: Diamond wa Kudakenai', 'SEQUEL'],
    [37991, 'JoJo no Kimyou na Bouken Part 5: Ougon no Kaze', 'SEQUEL'],
    [48661, 'JoJo no Kimyou na Bouken Part 6: Stone Ocean', 'SEQUEL'],
  ]),
  make('psycho-pass', 'Psycho-Pass', 'Policing by predicted criminality.', [
    [13601, 'Psycho-Pass', 'MAIN'],
    [23281, 'Psycho-Pass 2', 'SEQUEL'],
  ]),
  make('gurren-lagann', "Gurren Lagann", "Simon and Kamina drill towards the heavens.", [
    [2001, "Tengen Toppa Gurren Lagann", 'MAIN'],
    [4107, "Tengen Toppa Gurren Lagann Movie 1: Gurren-hen", 'ALTERNATIVE'],
    [4705, "Tengen Toppa Gurren Lagann Movie 2: Lagann-hen", 'SEQUEL'],
  ]),
  make('made-in-abyss', "Made in Abyss", "A descent into a vast chasm.", [
    [34599, "Made in Abyss", 'MAIN'],
    [36862, "Made in Abyss Movie 3: Fukaki Tamashii no Reimei", 'MOVIE'],
    [41084, "Made in Abyss: Retsujitsu no Ougonkyou", 'SEQUEL'],
  ]),
  make('madoka-magica', "Madoka Magica", "The cost of becoming a magical girl.", [
    [9756, "Mahou Shoujo Madoka★Magica", 'MAIN'],
    [11981, "Mahou Shoujo Madoka★Magica Movie 3: Hangyaku no Monogatari", 'MOVIE'],
  ]),
  make('k-on', "K-On!", "A high school light music club.", [
    [5680, "K-On!", 'MAIN'],
    [7791, "K-On!!", 'SEQUEL'],
    [9617, "K-On! Movie", 'MOVIE'],
  ]),
  make('clannad', "Clannad", "Friendship, family and growing up.", [
    [2167, "Clannad", 'MAIN'],
    [4181, "Clannad: After Story", 'SEQUEL'],
  ]),
  make('oregairu', "Oregairu", "A cynic joins the Service Club.", [
    [14813, "Yahari Ore no Seishun Love Comedy wa Machigatteiru.", 'MAIN'],
    [23847, "Yahari Ore no Seishun Love Comedy wa Machigatteiru. Zoku", 'SEQUEL'],
    [39547, "Yahari Ore no Seishun Love Comedy wa Machigatteiru. Kan", 'SEQUEL'],
  ]),
  make('rascal', "Rascal Does Not Dream", "Strange phenomena of adolescence.", [
    [37450, "Seishun Buta Yarou wa Bunny Girl Senpai no Yume wo Minai", 'MAIN'],
    [38329, "Seishun Buta Yarou wa Yumemiru Shoujo no Yume wo Minai", 'MOVIE'],
  ]),
  make('assassination-classroom', "Assassination Classroom", "A class tasked with stopping their teacher.", [
    [24833, "Ansatsu Kyoushitsu", 'MAIN'],
    [30654, "Ansatsu Kyoushitsu 2nd Season", 'SEQUEL'],
  ]),
  make('food-wars', "Food Wars!", "Cooking battles at an elite academy.", [
    [28171, "Shokugeki no Souma", 'MAIN'],
    [32282, "Shokugeki no Souma: Ni no Sara", 'SEQUEL'],
    [35788, "Shokugeki no Souma: San no Sara", 'SEQUEL'],
    [36949, "Shokugeki no Souma: San no Sara - Tootsuki Ressha-hen", 'SEQUEL'],
    [39940, "Shokugeki no Souma: Shin no Sara", 'SEQUEL'],
  ]),
  make('noragami', "Noragami", "A minor god looking for followers.", [
    [20507, "Noragami", 'MAIN'],
    [30503, "Noragami Aragoto", 'SEQUEL'],
  ]),
  make('blue-exorcist', "Blue Exorcist", "Rin Okumura trains as an exorcist (selected seasons).", [
    [9919, "Ao no Exorcist", 'MAIN'],
    [33506, "Ao no Exorcist: Kyoto Fujouou-hen", 'SEQUEL'],
  ]),
  make('log-horizon', "Log Horizon", "Players stranded in an online world.", [
    [17265, "Log Horizon", 'MAIN'],
    [23321, "Log Horizon 2nd Season", 'SEQUEL'],
    [41353, "Log Horizon: Entaku Houkai", 'SEQUEL'],
  ]),
  make('no-game-no-life', "No Game No Life", "Two gamers in a world ruled by games.", [
    [19815, "No Game No Life", 'MAIN'],
    [33674, "No Game No Life: Zero", 'PREQUEL', { story: 0 }],
  ]),
  make('konosuba', "KonoSuba", "A comedy of errors in a fantasy world.", [
    [30831, "Kono Subarashii Sekai ni Shukufuku wo!", 'MAIN'],
    [32937, "Kono Subarashii Sekai ni Shukufuku wo! 2", 'SEQUEL'],
    [38040, "Kono Subarashii Sekai ni Shukufuku wo! Kurenai Densetsu", 'MOVIE'],
    [49458, "Kono Subarashii Sekai ni Shukufuku wo! 3", 'SEQUEL'],
  ]),
  make('shield-hero', "The Rising of the Shield Hero", "A hero summoned with only a shield.", [
    [35790, "Tate no Yuusha no Nariagari", 'MAIN'],
    [40356, "Tate no Yuusha no Nariagari Season 2", 'SEQUEL'],
    [40357, "Tate no Yuusha no Nariagari Season 3", 'SEQUEL'],
  ]),
  make('danmachi', "DanMachi", "Adventurers in a city above a dungeon (selected seasons).", [
    [28121, "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka", 'MAIN'],
    [37347, "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka II", 'SEQUEL'],
    [40454, "Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka III", 'SEQUEL'],
  ]),
  make('quintessential-quintuplets', "The Quintessential Quintuplets", "One tutor, five sisters.", [
    [38101, "5-toubun no Hanayome", 'MAIN'],
    [39783, "5-toubun no Hanayome ∬", 'SEQUEL'],
    [48548, "5-toubun no Hanayome Movie", 'MOVIE'],
  ]),
  make('fruits-basket', "Fruits Basket", "Tohru and the Sohma family (2019 series).", [
    [38680, "Fruits Basket 1st Season", 'MAIN'],
    [40417, "Fruits Basket 2nd Season", 'SEQUEL'],
    [42938, "Fruits Basket: The Final", 'SEQUEL'],
  ]),
  make('monogatari', "Monogatari", "Supernatural afflictions (early entries).", [
    [5081, "Bakemonogatari", 'MAIN'],
    [11597, "Nisemonogatari", 'SEQUEL'],
    [15689, "Nekomonogatari: Kuro", 'PREQUEL', { story: 0.5 }],
    [17074, "Monogatari Series: Second Season", 'SEQUEL'],
  ]),
  make('kurokos-basketball', "Kuroko's Basketball", "The Generation of Miracles.", [
    [11771, "Kuroko no Basket", 'MAIN'],
    [16894, "Kuroko no Basket 2nd Season", 'SEQUEL'],
    [24415, "Kuroko no Basket 3rd Season", 'SEQUEL'],
  ]),
  make('blue-lock', "Blue Lock", "A programme to create the ultimate striker.", [
    [49596, "Blue Lock", 'MAIN'],
    [54865, "Blue Lock vs. U-20 Japan", 'SEQUEL'],
  ]),
  make('oshi-no-ko', "Oshi no Ko", "The hidden side of show business.", [
    [52034, "\"Oshi no Ko\"", 'MAIN'],
    [55791, "\"Oshi no Ko\" 2nd Season", 'SEQUEL'],
  ]),
  make('dandadan', "Dandadan", "Ghosts and aliens.", [
    [57334, "Dandadan", 'MAIN'],
    [60543, "Dandadan 2nd Season", 'SEQUEL'],
  ]),
  make('solo-leveling', "Solo Leveling", "The weakest hunter levels up.", [
    [52299, "Ore dake Level Up na Ken", 'MAIN'],
    [58567, "Ore dake Level Up na Ken Season 2: Arise from the Shadow", 'SEQUEL'],
  ]),
  make('apothecary-diaries', "The Apothecary Diaries", "Mysteries in the imperial court.", [
    [54492, "Kusuriya no Hitorigoto", 'MAIN'],
    [58514, "Kusuriya no Hitorigoto 2nd Season", 'SEQUEL'],
  ]),
  make('rent-a-girlfriend', "Rent-a-Girlfriend", "A rental date gets complicated.", [
    [40839, "Kanojo, Okarishimasu", 'MAIN'],
    [42963, "Kanojo, Okarishimasu 2nd Season", 'SEQUEL'],
  ]),
  make('black-butler', "Black Butler", "A young earl and his butler (selected entries).", [
    [4898, "Kuroshitsuji", 'MAIN'],
    [6707, "Kuroshitsuji II", 'SEQUEL'],
    [22145, "Kuroshitsuji: Book of Circus", 'ALTERNATIVE'],
  ]),
  make('inuyasha', "InuYasha", "A quest for the shards of the Shikon Jewel.", [
    [249, "InuYasha", 'MAIN'],
    [6811, "InuYasha: Kanketsu-hen", 'SEQUEL'],
  ]),
  make('rurouni-kenshin', "Rurouni Kenshin", "A wandering swordsman.", [
    [45, "Rurouni Kenshin: Meiji Kenkaku Romantan", 'MAIN'],
    [44, "Rurouni Kenshin: Meiji Kenkaku Romantan - Tsuioku-hen", 'PREQUEL', { story: 0 }],
  ]),
  make('trigun', "Trigun", "Vash the Stampede.", [
    [6, "Trigun", 'MAIN'],
    [52093, "Trigun Stampede", 'ALTERNATIVE'],
  ]),
  make('hellsing', "Hellsing", "Two adaptations about the Hellsing organisation.", [
    [270, "Hellsing", 'MAIN'],
    [777, "Hellsing Ultimate", 'ALTERNATIVE'],
  ]),
  make('gundam-ibo', "Gundam: Iron-Blooded Orphans", "A self-contained Gundam series.", [
    [31251, "Kidou Senshi Gundam: Tekketsu no Orphans", 'MAIN'],
    [33051, "Kidou Senshi Gundam: Tekketsu no Orphans 2nd Season", 'SEQUEL'],
  ]),
  make('eighty-six', "86 Eighty-Six", "The squadron that officially does not exist.", [
    [41457, "86", 'MAIN'],
    [48569, "86 Part 2", 'SEQUEL'],
  ]),
  make('toaru', "A Certain Magical Index", "Science and magic in Academy City.", [
    [4654, "Toaru Majutsu no Index", 'MAIN'],
    [6213, "Toaru Kagaku no Railgun", 'SPIN_OFF'],
    [8937, "Toaru Majutsu no Index II", 'SEQUEL', { after: 4654 }],
    [16049, "Toaru Kagaku no Railgun S", 'SEQUEL', { after: 6213 }],
    [36432, "Toaru Majutsu no Index III", 'SEQUEL', { after: 8937 }],
    [38481, "Toaru Kagaku no Railgun T", 'SEQUEL', { after: 16049 }],
  ]),
  make('seven-deadly-sins', "The Seven Deadly Sins", "Knights framed for treason (early seasons).", [
    [23755, "Nanatsu no Taizai", 'MAIN'],
    [31722, "Nanatsu no Taizai: Imashime no Fukkatsu", 'SEQUEL'],
  ]),
  make('magi', "Magi", "Aladdin's journey through dungeons.", [
    [14513, "Magi: The Labyrinth of Magic", 'MAIN'],
    [18115, "Magi: The Kingdom of Magic", 'SEQUEL'],
  ]),
  make('eminence-in-shadow', "The Eminence in Shadow", "A boy who wants to rule from the shadows.", [
    [48316, "Kage no Jitsuryokusha ni Naritakute!", 'MAIN'],
    [54595, "Kage no Jitsuryokusha ni Naritakute! 2nd Season", 'SEQUEL'],
  ]),
  make('tokyo-revengers', "Tokyo Revengers", "Rewriting the past to save a friend.", [
    [42249, "Tokyo Revengers", 'MAIN'],
    [50608, "Tokyo Revengers: Seiya Kessen-hen", 'SEQUEL'],
    [54918, "Tokyo Revengers: Tenjiku-hen", 'SEQUEL'],
  ]),
  make('wind-breaker', "Wind Breaker", "Street fighters who protect their town.", [
    [54900, "Wind Breaker", 'MAIN'],
    [59160, "Wind Breaker Season 2", 'SEQUEL'],
  ]),
  make('mashle', "Mashle", "Muscles in a world of magic.", [
    [52211, "Mashle", 'MAIN'],
    [55813, "Mashle: Shinkakusha Kouho Senbatsu Shiken-hen", 'SEQUEL'],
  ]),
  make('kaiju-no-8', "Kaiju No. 8", "A man who can turn into a kaiju.", [
    [52588, "Kaijuu 8-gou", 'MAIN'],
    [59177, "Kaijuu 8-gou 2nd Season", 'SEQUEL'],
  ]),
  make('sakamoto-days', "Sakamoto Days", "A retired hitman runs a shop.", [
    [58939, "Sakamoto Days", 'MAIN'],
    [60285, "Sakamoto Days Part 2", 'SEQUEL'],
  ]),
  make('euphonium', "Sound! Euphonium", "A high school concert band (TV seasons).", [
    [27989, "Hibike! Euphonium", 'MAIN'],
    [31988, "Hibike! Euphonium 2", 'SEQUEL'],
  ]),
  make('chuunibyou', "Love, Chunibyo", "Delusions and first love.", [
    [14741, "Chuunibyou demo Koi ga Shitai!", 'MAIN'],
    [18671, "Chuunibyou demo Koi ga Shitai! Ren", 'SEQUEL'],
  ]),
  make('high-school-dxd', "High School DxD", "Devils, angels and fallen angels.", [
    [11617, "High School DxD", 'MAIN'],
    [15451, "High School DxD New", 'SEQUEL'],
    [24703, "High School DxD BorN", 'SEQUEL'],
    [34281, "High School DxD Hero", 'SEQUEL'],
  ]),
  make('date-a-live', "Date A Live", "Saving the world by dating spirits (early seasons).", [
    [15583, "Date A Live", 'MAIN'],
    [19163, "Date A Live II", 'SEQUEL'],
    [36633, "Date A Live III", 'SEQUEL'],
  ]),
  make('ace-of-diamond', "Ace of Diamond", "A pitcher at a baseball powerhouse.", [
    [18689, "Diamond no Ace", 'MAIN'],
    [30230, "Diamond no Ace: Second Season", 'SEQUEL'],
  ]),
  make('yowamushi-pedal', "Yowamushi Pedal", "Competitive road cycling.", [
    [18179, "Yowamushi Pedal", 'MAIN'],
    [24783, "Yowamushi Pedal: Grande Road", 'SEQUEL'],
  ]),
  make('initial-d', "Initial D", "Mountain pass racing (first stages).", [
    [185, "Initial D First Stage", 'MAIN'],
    [186, "Initial D Second Stage", 'SEQUEL'],
    [187, "Initial D Third Stage", 'SEQUEL'],
  ]),
  make('hajime-no-ippo', "Hajime no Ippo", "A bullied boy takes up boxing.", [
    [263, "Hajime no Ippo", 'MAIN'],
    [5258, "Hajime no Ippo: New Challenger", 'SEQUEL'],
    [19647, "Hajime no Ippo: Rising", 'SEQUEL'],
  ]),
  make('d-gray-man', "D.Gray-man", "Exorcists against the Millennium Earl.", [
    [1482, "D.Gray-man", 'MAIN'],
    [32370, "D.Gray-man Hallow", 'SEQUEL'],
  ]),
  make('darker-than-black', "Darker than Black", "Contractors with strange powers.", [
    [2025, "Darker than Black: Kuro no Keiyakusha", 'MAIN'],
    [6573, "Darker than Black: Ryuusei no Gemini", 'SEQUEL'],
  ]),
  make('higurashi', "Higurashi", "A village with a recurring mystery (2006 series).", [
    [934, "Higurashi no Naku Koro ni", 'MAIN'],
    [1889, "Higurashi no Naku Koro ni Kai", 'SEQUEL'],
  ]),
  make('kimi-ni-todoke', "Kimi ni Todoke", "A shy girl makes friends.", [
    [6045, "Kimi ni Todoke", 'MAIN'],
    [9656, "Kimi ni Todoke 2nd Season", 'SEQUEL'],
  ]),
  make('natsume', "Natsume's Book of Friends", "A boy who sees spirits (early seasons).", [
    [4081, "Natsume Yuujinchou", 'MAIN'],
    [5300, "Zoku Natsume Yuujinchou", 'SEQUEL'],
    [10379, "Natsume Yuujinchou San", 'SEQUEL'],
    [11665, "Natsume Yuujinchou Shi", 'SEQUEL'],
  ]),
  make('mushishi', "Mushishi", "A wandering specialist in strange life forms.", [
    [457, "Mushishi", 'MAIN'],
    [21939, "Mushishi Zoku Shou", 'SEQUEL'],
  ]),
  make('gate', "Gate", "Japan's defence force meets a fantasy world.", [
    [28907, "Gate: Jieitai Kanochi nite, Kaku Tatakaeri", 'MAIN'],
    [31637, "Gate: Jieitai Kanochi nite, Kaku Tatakaeri Part 2", 'SEQUEL'],
  ]),
  make('arifureta', "Arifureta", "Survival from the depths of a labyrinth.", [
    [36882, "Arifureta Shokugyou de Sekai Saikyou", 'MAIN'],
    [40507, "Arifureta Shokugyou de Sekai Saikyou 2nd Season", 'SEQUEL'],
  ]),
  make('goblin-slayer', "Goblin Slayer", "An adventurer with a single target.", [
    [37349, "Goblin Slayer", 'MAIN'],
    [47160, "Goblin Slayer II", 'SEQUEL'],
  ]),
  make('bofuri', "Bofuri", "All points into defence.", [
    [38790, "Itai no wa Iya nano de Bougyoryoku ni Kyokufuri Shitai to Omoimasu.", 'MAIN'],
    [41514, "Itai no wa Iya nano de Bougyoryoku ni Kyokufuri Shitai to Omoimasu. 2", 'SEQUEL'],
  ]),
  make('ghost-in-the-shell-sac', "Ghost in the Shell: Stand Alone Complex", "Connected entries in the Ghost in the Shell: Stand Alone Complex franchise.", [
    [467, "Koukaku Kidoutai: Stand Alone Complex", 'MAIN'],
    [801, "Koukaku Kidoutai: S.A.C. 2nd GIG", 'SEQUEL'],
  ]),
  make('death-parade', "Death Parade", "Connected entries in the Death Parade franchise.", [
    [28223, "Death Parade", 'MAIN'],
    [14353, "Death Billiards", 'SPIN_OFF'],
  ]),
  make('akame-ga-kill', "Akame ga Kill!", "Connected entries in the Akame ga Kill! franchise.", [
    [22199, "Akame ga Kill!", 'MAIN'],
    [24439, "Akame ga Kill! Theater", 'SPIN_OFF'],
  ]),
  make('angel-beats', "Angel Beats!", "Connected entries in the Angel Beats! franchise.", [
    [6547, "Angel Beats!", 'MAIN'],
    [9062, "Angel Beats! Specials", 'SPIN_OFF'],
  ]),
  make('toradora', "Toradora!", "Connected entries in the Toradora! franchise.", [
    [4224, "Toradora!", 'MAIN'],
    [11553, "Toradora!: Bentou no Gokui", 'SPIN_OFF'],
  ]),
  make('anohana', "Anohana", "Connected entries in the Anohana franchise.", [
    [9989, "Ano Hi Mita Hana no Namae wo Bokutachi wa Mada Shiranai.", 'MAIN'],
    [15039, "Ano Hi Mita Hana no Namae wo Bokutachi wa Mada Shiranai. Movie", 'MOVIE'],
  ]),
  make('violet-evergarden', "Violet Evergarden", "Connected entries in the Violet Evergarden franchise.", [
    [33352, "Violet Evergarden", 'MAIN'],
    [39741, "Violet Evergarden Gaiden: Eien to Jidou Shuki Ningyou", 'MOVIE'],
    [37987, "Violet Evergarden Movie", 'MOVIE'],
  ]),
  make('digimon', "Digimon Adventure", "Connected entries in the Digimon Adventure franchise.", [
    [552, "Digimon Adventure", 'MAIN'],
    [1313, "Digimon Adventure 02", 'SEQUEL'],
  ]),
  make('pokemon', "Pokémon", "Connected entries in the Pokémon franchise.", [
    [527, "Pokemon", 'MAIN'],
    [1564, "Pokemon Advanced Generation", 'SEQUEL'],
    [1565, "Pokemon Diamond & Pearl", 'SEQUEL'],
  ]),
  make('yu-gi-oh', "Yu-Gi-Oh!", "Connected entries in the Yu-Gi-Oh! franchise.", [
    [481, "Yu☆Gi☆Oh! Duel Monsters", 'MAIN'],
    [482, "Yu☆Gi☆Oh! Duel Monsters GX", 'SEQUEL'],
    [3972, "Yu☆Gi☆Oh! 5D's", 'SEQUEL'],
  ]),
  make('sailor-moon', "Sailor Moon", "Connected entries in the Sailor Moon franchise.", [
    [530, "Bishoujo Senshi Sailor Moon", 'MAIN'],
    [740, "Bishoujo Senshi Sailor Moon R", 'SEQUEL'],
    [532, "Bishoujo Senshi Sailor Moon S", 'SEQUEL'],
    [1239, "Bishoujo Senshi Sailor Moon SuperS", 'SEQUEL'],
    [996, "Bishoujo Senshi Sailor Moon: Sailor Stars", 'SEQUEL'],
  ]),
  make('cardcaptor-sakura', "Cardcaptor Sakura", "Connected entries in the Cardcaptor Sakura franchise.", [
    [232, "Cardcaptor Sakura", 'MAIN'],
    [372, "Cardcaptor Sakura Movie 2: Fuuin Sareta Card", 'MOVIE'],
    [35680, "Cardcaptor Sakura: Clear Card-hen", 'SEQUEL'],
  ]),
  make('slam-dunk', "Slam Dunk", "Connected entries in the Slam Dunk franchise.", [
    [170, "Slam Dunk", 'MAIN'],
    [45649, "The First Slam Dunk", 'MOVIE'],
  ]),
  make('prince-of-tennis', "The Prince of Tennis", "Connected entries in the The Prince of Tennis franchise.", [
    [22, "Tennis no Oujisama", 'MAIN'],
    [11371, "Shin Tennis no Oujisama", 'SEQUEL'],
  ]),
  make('major', "Major", "Connected entries in the Major franchise.", [
    [627, "Major S1", 'MAIN'],
    [1842, "Major S2", 'SEQUEL'],
    [3226, "Major S3", 'SEQUEL'],
  ]),
  make('beyblade', "Beyblade", "Connected entries in the Beyblade franchise.", [
    [289, "Bakuten Shoot Beyblade", 'MAIN'],
    [290, "Bakuten Shoot Beyblade 2002", 'SEQUEL'],
  ]),
  make('saiki-k', "Saiki K.", "Connected entries in the Saiki K. franchise.", [
    [33255, "Saiki Kusuo no Ψ-nan", 'MAIN'],
    [34612, "Saiki Kusuo no Ψ-nan 2", 'SEQUEL'],
  ]),
  make('grand-blue', "Grand Blue", "Connected entries in the Grand Blue franchise.", [
    [37105, "Grand Blue", 'MAIN'],
    [59986, "Grand Blue Season 2", 'SEQUEL'],
  ]),
  make('prison-school', "Prison School", "Connected entries in the Prison School franchise.", [
    [30240, "Prison School", 'MAIN'],
    [30782, "Prison School: Mad Wax", 'SPIN_OFF'],
  ]),
  make('nisekoi', "Nisekoi", "Connected entries in the Nisekoi franchise.", [
    [18897, "Nisekoi", 'MAIN'],
    [27787, "Nisekoi:", 'SEQUEL'],
  ]),
  make('working', "Working!!", "Connected entries in the Working!! franchise.", [
    [6956, "Working!!", 'MAIN'],
    [9963, "Working'!!", 'SEQUEL'],
    [26213, "Working!!!", 'SEQUEL'],
  ]),
  make('baka-and-test', "Baka and Test", "Connected entries in the Baka and Test franchise.", [
    [6347, "Baka to Test to Shoukanjuu", 'MAIN'],
    [8516, "Baka to Test to Shoukanjuu Ni!", 'SEQUEL'],
  ]),
  make('haganai', "Haganai", "Connected entries in the Haganai franchise.", [
    [10719, "Boku wa Tomodachi ga Sukunai", 'MAIN'],
    [14967, "Boku wa Tomodachi ga Sukunai Next", 'SEQUEL'],
  ]),
  make('new-game', "New Game!", "Connected entries in the New Game! franchise.", [
    [31953, "New Game!", 'MAIN'],
    [34914, "New Game!!", 'SEQUEL'],
  ]),
  make('gochiusa', "Is the Order a Rabbit?", "Connected entries in the Is the Order a Rabbit? franchise.", [
    [21273, "Gochuumon wa Usagi Desu ka?", 'MAIN'],
    [29787, "Gochuumon wa Usagi Desu ka??", 'SEQUEL'],
  ]),
  make('non-non-biyori', "Non Non Biyori", "Connected entries in the Non Non Biyori franchise.", [
    [17549, "Non Non Biyori", 'MAIN'],
    [23623, "Non Non Biyori Repeat", 'SEQUEL'],
    [40590, "Non Non Biyori Nonstop", 'SEQUEL'],
  ]),
  make('laid-back-camp', "Laid-Back Camp", "Connected entries in the Laid-Back Camp franchise.", [
    [34798, "Yuru Camp△", 'MAIN'],
    [38474, "Yuru Camp△ Season 2", 'SEQUEL'],
    [38475, "Yuru Camp△ Movie", 'MOVIE'],
  ]),
  make('komi', "Komi Can't Communicate", "Connected entries in the Komi Can't Communicate franchise.", [
    [48926, "Komi-san wa, Comyushou desu.", 'MAIN'],
    [50631, "Komi-san wa, Comyushou desu. 2nd Season", 'SEQUEL'],
  ]),
  make('nagatoro', "Don't Toy with Me, Miss Nagatoro", "Connected entries in the Don't Toy with Me, Miss Nagatoro franchise.", [
    [42361, "Ijiranaide, Nagatoro-san", 'MAIN'],
    [50197, "Ijiranaide, Nagatoro-san 2nd Attack", 'SEQUEL'],
  ]),
  make('uzaki', "Uzaki-chan Wants to Hang Out!", "Connected entries in the Uzaki-chan Wants to Hang Out! franchise.", [
    [41226, "Uzaki-chan wa Asobitai!", 'MAIN'],
    [44203, "Uzaki-chan wa Asobitai! ω", 'SEQUEL'],
  ]),
  make('ranking-of-kings', "Ranking of Kings", "Connected entries in the Ranking of Kings franchise.", [
    [40834, "Ousama Ranking", 'MAIN'],
    [52657, "Ousama Ranking: Yuuki no Takarabako", 'SPIN_OFF'],
  ]),
  make('to-your-eternity', "To Your Eternity", "Connected entries in the To Your Eternity franchise.", [
    [41025, "Fumetsu no Anata e", 'MAIN'],
    [51818, "Fumetsu no Anata e Season 2", 'SEQUEL'],
  ]),
  make('hells-paradise', "Hell's Paradise", "Connected entries in the Hell's Paradise franchise.", [
    [46569, "Jigokuraku", 'MAIN'],
    [55825, "Jigokuraku 2nd Season", 'SEQUEL'],
  ]),
  make('ancient-magus-bride', "The Ancient Magus' Bride", "Connected entries in the The Ancient Magus' Bride franchise.", [
    [35062, "Mahoutsukai no Yome", 'MAIN'],
    [9000001, "Mahoutsukai no Yome Season 2", 'SEQUEL'],
  ]),
  make('tower-of-god', "Tower of God", "Connected entries in the Tower of God franchise.", [
    [40221, "Kami no Tou", 'MAIN'],
    [57635, "Kami no Tou: Ouji no Kikan", 'SEQUEL'],
  ]),
  make('world-trigger', "World Trigger", "Connected entries in the World Trigger franchise.", [
    [24405, "World Trigger", 'MAIN'],
    [44940, "World Trigger 2nd Season", 'SEQUEL'],
  ]),
  make('black-lagoon', "Black Lagoon", "Connected entries in the Black Lagoon franchise.", [
    [889, "Black Lagoon", 'MAIN'],
    [1519, "Black Lagoon: The Second Barrage", 'SEQUEL'],
    [4901, "Black Lagoon: Roberta's Blood Trail", 'SEQUEL'],
  ]),
  make('jormungand', "Jormungand", "Connected entries in the Jormungand franchise.", [
    [12413, "Jormungand", 'MAIN'],
    [13331, "Jormungand: Perfect Order", 'SEQUEL'],
  ]),
  make('aldnoah', "Aldnoah.Zero", "Connected entries in the Aldnoah.Zero franchise.", [
    [22729, "Aldnoah.Zero", 'MAIN'],
    [27655, "Aldnoah.Zero 2nd Season", 'SEQUEL'],
  ]),
  make('kabaneri', "Kabaneri of the Iron Fortress", "Survivors aboard armoured trains.", [
    [28623, "Koutetsujou no Kabaneri", 'MAIN'],
    [34028, "Koutetsujou no Kabaneri Movie 3: Unato Kessen", 'MOVIE'],
  ]),
  make('seraph-of-the-end', "Seraph of the End", "Connected entries in the Seraph of the End franchise.", [
    [26243, "Owari no Seraph", 'MAIN'],
    [28927, "Owari no Seraph: Nagoya Kessen-hen", 'SEQUEL'],
  ]),
  make('strike-witches', "Strike Witches", "Connected entries in the Strike Witches franchise.", [
    [3667, "Strike Witches", 'MAIN'],
    [6572, "Strike Witches 2", 'SEQUEL'],
  ]),
  make('girls-und-panzer', "Girls und Panzer", "Connected entries in the Girls und Panzer franchise.", [
    [14131, "Girls & Panzer", 'MAIN'],
    [24115, "Girls & Panzer the Movie", 'MOVIE'],
  ]),
  make('macross', "Macross", "Connected entries in the Macross franchise.", [
    [1088, "Choujikuu Yousai Macross", 'MAIN'],
    [1089, "Macross: Do You Remember Love?", 'ALTERNATIVE'],
    [1583, "Macross Frontier", 'SEQUEL'],
  ]),
  make('gundam-uc', "Gundam (Universal Century)", "Connected entries in the Gundam (Universal Century) franchise.", [
    [80, "Kidou Senshi Gundam", 'MAIN'],
    [85, "Kidou Senshi Z Gundam", 'SEQUEL'],
    [86, "Kidou Senshi Gundam ZZ", 'SEQUEL'],
    [87, "Kidou Senshi Gundam: Gyakushuu no Char", 'MOVIE'],
  ]),
  make('gundam-00', "Gundam 00", "Connected entries in the Gundam 00 franchise.", [
    [2581, "Kidou Senshi Gundam 00", 'MAIN'],
    [3927, "Kidou Senshi Gundam 00 Second Season", 'SEQUEL'],
  ]),
  make('gundam-seed', "Gundam SEED", "Connected entries in the Gundam SEED franchise.", [
    [93, "Kidou Senshi Gundam SEED", 'MAIN'],
    [94, "Kidou Senshi Gundam SEED Destiny", 'SEQUEL'],
  ]),
  make('full-metal-panic', "Full Metal Panic!", "Connected entries in the Full Metal Panic! franchise.", [
    [71, "Full Metal Panic!", 'MAIN'],
    [72, "Full Metal Panic? Fumoffu", 'SEQUEL'],
    [73, "Full Metal Panic! The Second Raid", 'SEQUEL'],
  ]),
  make('eureka-seven', "Eureka Seven", "Connected entries in the Eureka Seven franchise.", [
    [237, "Koukyoushihen Eureka Seven", 'MAIN'],
    [10278, "Eureka Seven AO", 'SEQUEL'],
  ]),
  make('last-exile', "Last Exile", "Connected entries in the Last Exile franchise.", [
    [97, "Last Exile", 'MAIN'],
    [10336, "Last Exile: Ginyoku no Fam", 'SEQUEL'],
  ]),
  make('tenchi', "Tenchi Muyo!", "Connected entries in the Tenchi Muyo! franchise.", [
    [1102, "Tenchi Muyou! Ryououki", 'MAIN'],
    [998, "Tenchi Universe", 'ALTERNATIVE'],
  ]),
  make('slayers', "The Slayers", "Connected entries in the The Slayers franchise.", [
    [534, "Slayers", 'MAIN'],
    [535, "Slayers Next", 'SEQUEL'],
    [536, "Slayers Try", 'SEQUEL'],
  ]),
  make('urusei-yatsura', "Urusei Yatsura", "Connected entries in the Urusei Yatsura franchise.", [
    [1293, "Urusei Yatsura", 'MAIN'],
    [50710, "Urusei Yatsura (2022)", 'ALTERNATIVE'],
  ]),
  make('ranma', "Ranma ½", "Connected entries in the Ranma ½ franchise.", [
    [210, "Ranma ½", 'MAIN'],
    [58572, "Ranma ½ (2024)", 'ALTERNATIVE'],
  ]),
  make('spice-and-wolf', "Spice and Wolf", "Connected entries in the Spice and Wolf franchise.", [
    [2966, "Ookami to Koushinryou", 'MAIN'],
    [6007, "Ookami to Koushinryou II", 'SEQUEL'],
    [51122, "Ookami to Koushinryou: Merchant Meets the Wise Wolf", 'ALTERNATIVE'],
  ]),
  make('nanoha', "Lyrical Nanoha", "Connected entries in the Lyrical Nanoha franchise.", [
    [76, "Mahou Shoujo Lyrical Nanoha", 'MAIN'],
    [77, "Mahou Shoujo Lyrical Nanoha A's", 'SEQUEL'],
    [1915, "Mahou Shoujo Lyrical Nanoha StrikerS", 'SEQUEL'],
  ]),
  make('rozen-maiden', "Rozen Maiden", "Connected entries in the Rozen Maiden franchise.", [
    [154, "Rozen Maiden", 'MAIN'],
    [456, "Rozen Maiden: Träumend", 'SEQUEL'],
  ]),
  make('shakugan', "Shakugan no Shana", "Connected entries in the Shakugan no Shana franchise.", [
    [355, "Shakugan no Shana", 'MAIN'],
    [2787, "Shakugan no Shana II (Second)", 'SEQUEL'],
    [6773, "Shakugan no Shana III (Final)", 'SEQUEL'],
  ]),
  make('zero-no-tsukaima', "The Familiar of Zero", "Connected entries in the The Familiar of Zero franchise.", [
    [1195, "Zero no Tsukaima", 'MAIN'],
    [1840, "Zero no Tsukaima: Futatsuki no Kishi", 'SEQUEL'],
    [3712, "Zero no Tsukaima: Princesses no Rondo", 'SEQUEL'],
    [11319, "Zero no Tsukaima F", 'SEQUEL'],
  ]),
  make('haruhi', "Haruhi Suzumiya", "Connected entries in the Haruhi Suzumiya franchise.", [
    [849, "Suzumiya Haruhi no Yuuutsu", 'MAIN'],
    [4382, "Suzumiya Haruhi no Yuuutsu (2009)", 'ALTERNATIVE'],
    [7311, "Suzumiya Haruhi no Shoushitsu", 'MOVIE'],
  ]),
  make('hidamari-sketch', "Hidamari Sketch", "Connected entries in the Hidamari Sketch franchise.", [
    [1852, "Hidamari Sketch", 'MAIN'],
    [3604, "Hidamari Sketch x 365", 'SEQUEL'],
  ]),
  make('minami-ke', "Minami-ke", "Connected entries in the Minami-ke franchise.", [
    [2963, "Minami-ke", 'MAIN'],
    [3728, "Minami-ke: Okawari", 'SEQUEL'],
    [4903, "Minami-ke: Okaeri", 'SEQUEL'],
  ]),
  make('yuru-yuri', "YuruYuri", "Connected entries in the YuruYuri franchise.", [
    [10495, "Yuru Yuri", 'MAIN'],
    [12403, "Yuru Yuri♪♪", 'SEQUEL'],
  ]),
  make('symphogear', "Symphogear", "Connected entries in the Symphogear franchise.", [
    [11751, "Senki Zesshou Symphogear", 'MAIN'],
    [15793, "Senki Zesshou Symphogear G", 'SEQUEL'],
  ]),
  make('love-live', "Love Live!", "Connected entries in the Love Live! franchise.", [
    [15051, "Love Live! School Idol Project", 'MAIN'],
    [19111, "Love Live! School Idol Project 2nd Season", 'SEQUEL'],
    [24997, "Love Live! The School Idol Movie", 'MOVIE'],
  ]),
  make('idolmaster', "The Idolmaster", "Connected entries in the The Idolmaster franchise.", [
    [9000002, "The iDOLM@STER", 'MAIN'],
    [23587, "The iDOLM@STER Cinderella Girls", 'SPIN_OFF'],
  ]),
  make('uma-musume', "Umamusume: Pretty Derby", "Connected entries in the Umamusume: Pretty Derby franchise.", [
    [35249, "Uma Musume: Pretty Derby (TV)", 'MAIN'],
    [42941, "Uma Musume: Pretty Derby (TV) Season 2", 'SEQUEL'],
  ]),
  make('bang-dream', "BanG Dream!", "Connected entries in the BanG Dream! franchise.", [
    [33573, "BanG Dream!", 'MAIN'],
    [37869, "BanG Dream! 2nd Season", 'SEQUEL'],
  ]),
];
