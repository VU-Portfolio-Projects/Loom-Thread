/**
 * The catalogue. Loom & Thread is a fictional brand: weavers' names and
 * stories are invented for the demo. The weaving traditions, places and
 * techniques are real.
 */

export type Fabric = "Silk" | "Cotton" | "Silk-cotton";
export type Occasion = "Wedding" | "Festive" | "Everyday" | "Office";
export type ColourFamily = "Red" | "Pink" | "Orange" | "Yellow" | "Green" | "Blue" | "Purple" | "Black" | "White" | "Brown";
export type Motif = "temple" | "butis" | "ikat" | "checks" | "stripes" | "plain" | "paisley" | "floral";

export interface Weave {
  id: string;
  name: string;
  place: string;
  state: string;
  about: string;
}

export const WEAVES: Weave[] = [
  { id: "kanjivaram", name: "Kanjivaram", place: "Kanchipuram", state: "Tamil Nadu", about: "Heavy mulberry silk. The border and body are often woven separately and interlocked by hand (korvai), so the border colour can contrast sharply with the body." },
  { id: "banarasi", name: "Banarasi", place: "Varanasi", state: "Uttar Pradesh", about: "Silk brocade with motifs woven in zari, gold or silver-coated thread, on a loom that can take weeks to set up for a single design." },
  { id: "chanderi", name: "Chanderi", place: "Chanderi", state: "Madhya Pradesh", about: "A sheer, light silk-cotton with small woven motifs (butis), known for its glassy translucence." },
  { id: "jamdani", name: "Jamdani", place: "Phulia and Shantipur", state: "West Bengal", about: "Fine cotton with motifs added by hand, thread by thread, as the cloth is woven. The pattern looks like it floats on the fabric." },
  { id: "pochampally", name: "Pochampally ikat", place: "Bhoodan Pochampally", state: "Telangana", about: "The yarn is tied and dyed before it reaches the loom, so the pattern appears as it's woven. The slightly blurred edges are the mark of real ikat." },
  { id: "paithani", name: "Paithani", place: "Yeola", state: "Maharashtra", about: "Silk woven in a tapestry technique, with peacocks and lotuses on a pallu that looks the same from both sides." },
  { id: "maheshwari", name: "Maheshwari", place: "Maheshwar", state: "Madhya Pradesh", about: "A light silk-cotton with a reversible border, woven on the banks of the Narmada." },
  { id: "kota", name: "Kota Doria", place: "Kaithoon", state: "Rajasthan", about: "Cotton and silk woven in a square check called khat. Airy enough for a Rajasthan summer." },
  { id: "sambalpuri", name: "Sambalpuri", place: "Bargarh", state: "Odisha", about: "Ikat in which both warp and weft can be tie-dyed, producing conch, wheel and flower motifs." },
  { id: "kasavu", name: "Kasavu", place: "Balaramapuram", state: "Kerala", about: "Unbleached cotton with a gold zari border. Worn for Onam and Vishu." },
  { id: "mangalagiri", name: "Mangalagiri", place: "Mangalagiri", state: "Andhra Pradesh", about: "Crisp cotton with a woven border and no motifs on the body. Gets softer with every wash." },
  { id: "gadwal", name: "Gadwal", place: "Gadwal", state: "Telangana", about: "A cotton body with a silk border and pallu, joined by interlocking weft (kupadam). Light to wear, rich to look at." },
];

export interface Pattern {
  body: string;
  border: string;
  pallu: string;
  accent: string;
  motif: Motif;
  zari: boolean;
}

export interface Saree {
  slug: string;
  name: string;
  weave: string; // Weave id
  fabric: Fabric;
  colour: ColourFamily;
  occasions: Occasion[];
  pricePaise: number;
  daysToWeave: number;
  weaver: string;
  story: string;
  pattern: Pattern;
  blousePiece: boolean;
  addedOn: string; // YYYY-MM-DD
}

const s = (x: Omit<Saree, "blousePiece"> & { blousePiece?: boolean }): Saree => ({ blousePiece: true, ...x });

export const SAREES: Saree[] = [
  s({
    slug: "kanjivaram-vermilion-temple",
    name: "Vermilion temple-border Kanjivaram",
    weave: "kanjivaram",
    fabric: "Silk",
    colour: "Red",
    occasions: ["Wedding"],
    pricePaise: 38_500_00,
    daysToWeave: 21,
    weaver: "Selvi M.",
    story: "Selvi wove the mustard border separately and locked it to the vermilion body by hand, so the two colours meet in a clean, zig-zag line. The temple spires along the border are pure zari.",
    pattern: { body: "#B8231F", border: "#D9A228", pallu: "#D9A228", accent: "#7A1210", motif: "temple", zari: true },
    addedOn: "2026-09-28",
  }),
  s({
    slug: "kanjivaram-peacock-green-checks",
    name: "Peacock green Kanjivaram with zari checks",
    weave: "kanjivaram",
    fabric: "Silk",
    colour: "Green",
    occasions: ["Wedding", "Festive"],
    pricePaise: 31_200_00,
    daysToWeave: 18,
    weaver: "Murugan K.",
    story: "A small zari check across the whole body catches light as it moves. The contrast border is a deep magenta, a pairing Kanchipuram weavers have used for generations.",
    pattern: { body: "#0E6B5C", border: "#A2195B", pallu: "#A2195B", accent: "#D7AE4A", motif: "checks", zari: true },
    addedOn: "2026-09-12",
  }),
  s({
    slug: "banarasi-midnight-butis",
    name: "Midnight blue Banarasi with silver butis",
    weave: "banarasi",
    fabric: "Silk",
    colour: "Blue",
    occasions: ["Wedding", "Festive"],
    pricePaise: 26_800_00,
    daysToWeave: 24,
    weaver: "Irfan A.",
    story: "Each silver buti is woven in on its own, with the extra thread cut away by hand on the back. The pallu carries a dense jaal of vines.",
    pattern: { body: "#1B2559", border: "#C9CCD6", pallu: "#2C3870", accent: "#C9CCD6", motif: "butis", zari: true },
    addedOn: "2026-10-02",
  }),
  s({
    slug: "banarasi-rose-paisley",
    name: "Rose Banarasi with gold paisley",
    weave: "banarasi",
    fabric: "Silk",
    colour: "Pink",
    occasions: ["Wedding"],
    pricePaise: 29_400_00,
    daysToWeave: 26,
    weaver: "Shabana P.",
    story: "Rows of kalga, the paisley, in antique gold on a dusty rose ground. The border is a narrow one, so the motifs carry the saree.",
    pattern: { body: "#C46A82", border: "#B88A2E", pallu: "#9E4660", accent: "#E2C06A", motif: "paisley", zari: true },
    addedOn: "2026-08-20",
  }),
  s({
    slug: "chanderi-mint-gold-butis",
    name: "Mint Chanderi with gold butis",
    weave: "chanderi",
    fabric: "Silk-cotton",
    colour: "Green",
    occasions: ["Festive", "Office"],
    pricePaise: 7_400_00,
    daysToWeave: 8,
    weaver: "Rekha S.",
    story: "Light enough to fold into a handbag. The coin-sized butis are scattered loosely so the sheer ground shows through.",
    pattern: { body: "#A9D6C3", border: "#C8A04A", pallu: "#8FC4AE", accent: "#C8A04A", motif: "butis", zari: true },
    addedOn: "2026-09-30",
  }),
  s({
    slug: "chanderi-ivory-stripes",
    name: "Ivory Chanderi with fine stripes",
    weave: "chanderi",
    fabric: "Silk-cotton",
    colour: "White",
    occasions: ["Office", "Everyday"],
    pricePaise: 6_600_00,
    daysToWeave: 7,
    weaver: "Rekha S.",
    story: "Thin pinstripes in pale gold run the length of the saree. Quiet enough for work, special enough for an evening.",
    pattern: { body: "#EFEBDF", border: "#B99A57", pallu: "#E2D8BF", accent: "#B99A57", motif: "stripes", zari: false },
    addedOn: "2026-07-14",
  }),
  s({
    slug: "jamdani-white-floral",
    name: "White Jamdani with indigo florals",
    weave: "jamdani",
    fabric: "Cotton",
    colour: "White",
    occasions: ["Everyday", "Festive"],
    pricePaise: 11_800_00,
    daysToWeave: 32,
    weaver: "Shyamal D.",
    story: "Every flower is added by hand during weaving, a thread at a time, which is why this one took over a month. The cotton is fine enough to see your hand through.",
    pattern: { body: "#F3F2EC", border: "#2B3F7D", pallu: "#E8E7E0", accent: "#2B3F7D", motif: "floral", zari: false },
    addedOn: "2026-09-05",
  }),
  s({
    slug: "jamdani-charcoal-red",
    name: "Charcoal Jamdani with red motifs",
    weave: "jamdani",
    fabric: "Cotton",
    colour: "Black",
    occasions: ["Festive"],
    pricePaise: 14_500_00,
    daysToWeave: 36,
    weaver: "Minati G.",
    story: "Small red and white motifs float on a charcoal ground. The pallu is a dense field of the same flowers, worked closer together.",
    pattern: { body: "#2E2E33", border: "#C2362F", pallu: "#3B3B42", accent: "#E7E3DA", motif: "floral", zari: false },
    addedOn: "2026-10-05",
  }),
  s({
    slug: "pochampally-indigo-ikat",
    name: "Indigo Pochampally ikat in silk",
    weave: "pochampally",
    fabric: "Silk",
    colour: "Blue",
    occasions: ["Festive", "Office"],
    pricePaise: 15_900_00,
    daysToWeave: 14,
    weaver: "Narsimha R.",
    story: "The diamonds were mapped onto bundles of yarn, tied and dyed before weaving. The soft, feathered edges are the sign it's real ikat and not a print.",
    pattern: { body: "#273A78", border: "#A23A2C", pallu: "#A23A2C", accent: "#E6DDCB", motif: "ikat", zari: false },
    addedOn: "2026-09-22",
  }),
  s({
    slug: "pochampally-mustard-ikat-cotton",
    name: "Mustard Pochampally ikat in cotton",
    weave: "pochampally",
    fabric: "Cotton",
    colour: "Yellow",
    occasions: ["Everyday", "Office"],
    pricePaise: 5_800_00,
    daysToWeave: 9,
    weaver: "Anitha B.",
    story: "A cotton ikat for every day. Black and white diamonds on mustard, with a plain black border that doesn't fight the pattern.",
    pattern: { body: "#D6A12B", border: "#1E1E22", pallu: "#1E1E22", accent: "#F3EFE4", motif: "ikat", zari: false },
    addedOn: "2026-08-02",
  }),
  s({
    slug: "paithani-purple-peacock",
    name: "Purple Paithani with peacock pallu",
    weave: "paithani",
    fabric: "Silk",
    colour: "Purple",
    occasions: ["Wedding"],
    pricePaise: 34_000_00,
    daysToWeave: 45,
    weaver: "Sunanda J.",
    story: "The pallu took most of the six weeks. Each peacock is woven in tapestry technique, so the back looks the same as the front.",
    pattern: { body: "#5B2A7E", border: "#2D8A5F", pallu: "#2D8A5F", accent: "#D9AF46", motif: "paisley", zari: true },
    addedOn: "2026-09-18",
  }),
  s({
    slug: "maheshwari-rust-border",
    name: "Rust Maheshwari with reversible border",
    weave: "maheshwari",
    fabric: "Silk-cotton",
    colour: "Orange",
    occasions: ["Office", "Everyday"],
    pricePaise: 5_400_00,
    daysToWeave: 6,
    weaver: "Kamla V.",
    story: "The border looks the same on both sides, a Maheshwar signature, so you can drape it either way. A narrow stripe of gold sits inside the rust.",
    pattern: { body: "#B4562A", border: "#3F2A6B", pallu: "#3F2A6B", accent: "#D7A64A", motif: "plain", zari: false },
    addedOn: "2026-09-08",
  }),
  s({
    slug: "kota-doria-lemon-checks",
    name: "Lemon Kota Doria",
    weave: "kota",
    fabric: "Silk-cotton",
    colour: "Yellow",
    occasions: ["Everyday", "Office"],
    pricePaise: 3_900_00,
    daysToWeave: 5,
    weaver: "Farida K.",
    story: "The square khat check lets air through, which is the point in a Rajasthan summer. It weighs almost nothing.",
    pattern: { body: "#F1DE79", border: "#7A9B3A", pallu: "#E9D261", accent: "#7A9B3A", motif: "checks", zari: false },
    addedOn: "2026-06-30",
  }),
  s({
    slug: "sambalpuri-maroon-bandha",
    name: "Maroon Sambalpuri bandha",
    weave: "sambalpuri",
    fabric: "Cotton",
    colour: "Red",
    occasions: ["Festive", "Everyday"],
    pricePaise: 9_600_00,
    daysToWeave: 20,
    weaver: "Pramila M.",
    story: "Rows of tiny conch and wheel motifs, every one tied into the yarn before dyeing. Look closely and no two are quite the same.",
    pattern: { body: "#6E1C24", border: "#1F1F23", pallu: "#1F1F23", accent: "#ECE4D3", motif: "ikat", zari: false },
    addedOn: "2026-09-26",
  }),
  s({
    slug: "kasavu-gold-classic",
    name: "Classic Kasavu with gold border",
    weave: "kasavu",
    fabric: "Cotton",
    colour: "White",
    occasions: ["Festive"],
    pricePaise: 4_600_00,
    daysToWeave: 6,
    weaver: "Sudha N.",
    story: "Unbleached cotton with a broad zari border. Kerala's festival saree, simple on purpose.",
    pattern: { body: "#F1EADA", border: "#C79B3A", pallu: "#E8DFC8", accent: "#C79B3A", motif: "plain", zari: true },
    addedOn: "2026-08-24",
  }),
  s({
    slug: "kasavu-gold-green-stripe",
    name: "Kasavu with green and gold border",
    weave: "kasavu",
    fabric: "Cotton",
    colour: "White",
    occasions: ["Festive", "Everyday"],
    pricePaise: 5_200_00,
    daysToWeave: 7,
    weaver: "Sudha N.",
    story: "A thin bottle-green line runs inside the gold border. A modern take on the classic, by the same weaver.",
    pattern: { body: "#F1EADA", border: "#1F6B45", pallu: "#E8DFC8", accent: "#C79B3A", motif: "stripes", zari: true },
    addedOn: "2026-10-01",
  }),
  s({
    slug: "mangalagiri-teal-nizam",
    name: "Teal Mangalagiri with nizam border",
    weave: "mangalagiri",
    fabric: "Cotton",
    colour: "Green",
    occasions: ["Office", "Everyday"],
    pricePaise: 3_200_00,
    daysToWeave: 4,
    weaver: "Venkat R.",
    story: "No motifs on the body, just a crisp teal cotton and a small nizam border in gold. It gets softer every time it's washed.",
    pattern: { body: "#1D6E73", border: "#C9A043", pallu: "#185E62", accent: "#C9A043", motif: "plain", zari: true },
    addedOn: "2026-07-28",
  }),
  s({
    slug: "mangalagiri-brick-checks",
    name: "Brick red Mangalagiri checks",
    weave: "mangalagiri",
    fabric: "Cotton",
    colour: "Brown",
    occasions: ["Everyday"],
    pricePaise: 2_900_00,
    daysToWeave: 4,
    weaver: "Venkat R.",
    story: "Small checks in brick and charcoal. The kind of saree that ends up being the one you wear most.",
    pattern: { body: "#8C3B2A", border: "#2A2A2E", pallu: "#2A2A2E", accent: "#C2735C", motif: "checks", zari: false },
    addedOn: "2026-05-12",
  }),
  s({
    slug: "gadwal-saffron-silk-border",
    name: "Saffron Gadwal with silk border",
    weave: "gadwal",
    fabric: "Silk-cotton",
    colour: "Orange",
    occasions: ["Festive", "Wedding"],
    pricePaise: 12_400_00,
    daysToWeave: 16,
    weaver: "Lakshmamma T.",
    story: "A light cotton body in saffron, with a heavy silk border and pallu in deep green, interlocked by hand. Easy to wear through a long ceremony.",
    pattern: { body: "#E0782B", border: "#1E5B3F", pallu: "#1E5B3F", accent: "#D7AE4A", motif: "temple", zari: true },
    addedOn: "2026-09-14",
  }),
  s({
    slug: "gadwal-ink-butis",
    name: "Ink blue Gadwal with butis",
    weave: "gadwal",
    fabric: "Silk-cotton",
    colour: "Blue",
    occasions: ["Festive", "Office"],
    pricePaise: 10_900_00,
    daysToWeave: 14,
    weaver: "Lakshmamma T.",
    story: "Small gold butis on ink blue, with a magenta silk border. A Gadwal you can wear to work and to a wedding.",
    pattern: { body: "#22305C", border: "#A3245A", pallu: "#A3245A", accent: "#D4AE52", motif: "butis", zari: true },
    addedOn: "2026-08-08",
  }),
];

export const weaveById = (id: string) => WEAVES.find((w) => w.id === id)!;
export const sareeBySlug = (slug: string) => SAREES.find((x) => x.slug === slug);

export const FABRICS: Fabric[] = ["Silk", "Silk-cotton", "Cotton"];
export const OCCASIONS: Occasion[] = ["Wedding", "Festive", "Office", "Everyday"];
export const COLOURS: Array<{ name: ColourFamily; hex: string }> = [
  { name: "Red", hex: "#B8231F" },
  { name: "Pink", hex: "#C46A82" },
  { name: "Orange", hex: "#D46A2A" },
  { name: "Yellow", hex: "#E0B12E" },
  { name: "Green", hex: "#1F7A5C" },
  { name: "Blue", hex: "#24346E" },
  { name: "Purple", hex: "#5B2A7E" },
  { name: "Black", hex: "#2A2A2E" },
  { name: "White", hex: "#EFEBDF" },
  { name: "Brown", hex: "#8C3B2A" },
];

/** The three most recently added pieces, tagged "New" on tiles. */
export const NEWEST = new Set([...SAREES].sort((a, b) => b.addedOn.localeCompare(a.addedOn)).slice(0, 3).map((s) => s.slug));
