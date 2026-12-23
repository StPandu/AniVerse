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
];
