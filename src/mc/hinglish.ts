/**
 * Converts Devanagari (Hindi) strings into crisp, readable Hinglish (Romanized Hindi)
 * for Minecraft Bedrock / MCPE chat, action bars, and dialogue UI — where the built-in
 * bitmap font breaks Devanagari conjuncts and detached matras.
 *
 * Website UI continues displaying proper Devanagari where browser fonts render it cleanly.
 */

const EXACT_PHRASE_OVERRIDES: readonly [string, string][] = [
  ['कालिया नाग', 'Kaliya Naag'],
  ['रक्तबीज', 'Raktabija'],
  ['महादेव', 'Mahadev'],
  ['विष्णु', 'Vishnu'],
  ['महावीर तलवार', 'Mahavira Sword'],
  ['प्राचीन कालकोठरी', 'Ancient Dungeon'],
  ['असुर कालकोठरी', 'Asura Dungeon'],
  ['शैव कालकोठरी', 'Shaiva Dungeon'],
  ['वैष्णव कालकोठरी', 'Vaishnava Dungeon'],
  ['प्राचीन शून्य मुद्रा', 'Ancient Void Seal'],
  ['असुर अग्निकुंड मुद्रा', 'Asura Caldera Seal'],
  ['शैव त्रिशूल मुद्रा', 'Shaiva Trishul Seal'],
  ['आभा संचय', 'Aura Harvest'],
  ['प्रतिरूप अवशोषण', 'Echo Siphon'],
  ['आभा भंग', 'Aura Break'],
  ['अर्धचंद्र रक्षा भंग', 'Guard Broken'],
  ['विष-श्वास', 'Poison Breath'],
  ['नाग प्रहार', 'Serpent Strike'],
  ['नागपाश कुंडली', 'Constricting Coil'],
  ['विषैली लहर', 'Toxic Wave'],
  ['भाषा', 'Bhasha'],
  ['हिन्दी', 'Hinglish'],
  ['हिन्दी (Hindi)', 'Hindi (Hinglish)'],
  ['ॐ', 'Om'],
  ['।', '.'],
  ['॥', '.'],
];

const VOWELS: Record<string, string> = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ऊ: 'oo',
  ऋ: 'ri',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
  ऑ: 'o',
  ऍ: 'e',
};

const MATRAS: Record<string, string> = {
  'ा': 'a',
  'ि': 'i',
  'ी': 'i',
  'ु': 'u',
  'ू': 'oo',
  'ृ': 'ri',
  'े': 'e',
  'ै': 'ai',
  'ो': 'o',
  'ौ': 'au',
  'ॉ': 'o',
  'ॅ': 'e',
};

const CONSONANTS: Record<string, string> = {
  क: 'k',
  ख: 'kh',
  ग: 'g',
  घ: 'gh',
  ङ: 'ng',
  च: 'ch',
  छ: 'chh',
  ज: 'j',
  झ: 'jh',
  ञ: 'ny',
  ट: 't',
  ठ: 'th',
  ड: 'd',
  ढ: 'dh',
  ण: 'n',
  त: 't',
  थ: 'th',
  द: 'd',
  ध: 'dh',
  न: 'n',
  प: 'p',
  फ: 'ph',
  ब: 'b',
  भ: 'bh',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  श: 'sh',
  ष: 'sh',
  स: 's',
  ह: 'h',
  ळ: 'l',
  क़: 'q',
  ख़: 'kh',
  ग़: 'gh',
  ज़: 'z',
  ड़: 'r',
  ढ़: 'rh',
  फ़: 'f',
};

const HALANT = '्';
const NUKTA = '़';
const ANUSVARA = 'ं';
const CHANDRABINDU = 'ँ';
const VISARGA = 'ः';

const DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

export function toMcpeHinglish(input: string): string {
  if (!input || !/[\u0900-\u097F]/.test(input)) return input;

  let text = input;
  for (const [src, dst] of EXACT_PHRASE_OVERRIDES) {
    if (text.includes(src)) text = text.split(src).join(dst);
  }

  let out = '';
  const len = text.length;
  for (let i = 0; i < len; i++) {
    const ch = text[i];
    if (DIGITS[ch]) {
      out += DIGITS[ch];
      continue;
    }
    if (VOWELS[ch]) {
      out += VOWELS[ch];
      continue;
    }
    if (CONSONANTS[ch]) {
      let cons = CONSONANTS[ch];
      // Support nukta combo (e.g. ज़, फ़, ड़)
      if (i + 1 < len && text[i + 1] === NUKTA) {
        const combo = CONSONANTS[ch + NUKTA];
        if (combo) cons = combo;
        i++;
      }
      const next = i + 1 < len ? text[i + 1] : '';
      if (next === HALANT) {
        out += cons;
        i++;
      } else if (MATRAS[next]) {
        out += cons + MATRAS[next];
        i++;
      } else {
        // Basic inherent 'a' handling (drop trailing word-final schwa for natural Hinglish)
        const isWordEnd =
          !next || !/[\u0900-\u097F]/.test(next) || next === '।' || next === '॥';
        out += isWordEnd ? cons : cons + 'a';
      }
      continue;
    }
    if (MATRAS[ch]) {
      out += MATRAS[ch];
      continue;
    }
    if (ch === ANUSVARA || ch === CHANDRABINDU) {
      out += 'n';
      continue;
    }
    if (ch === VISARGA) {
      out += 'h';
      continue;
    }
    if (ch === HALANT || ch === NUKTA) {
      continue;
    }
    // Strip any stray Devanagari code point so MCPE never shows a broken box
    const code = ch.charCodeAt(0);
    if (code >= 0x0900 && code <= 0x097f) continue;
    out += ch;
  }

  // Light readability cleanup for common Devanagari->Hinglish artifacts
  return out
    .replace(/\bmain\b/gi, 'main')
    .replace(/\btumhare\b/gi, 'tumhare')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function sanitizeDialogueMapForMcpe<T>(value: T): T {
  if (typeof value === 'string') return toMcpeHinglish(value) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => sanitizeDialogueMapForMcpe(item)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = sanitizeDialogueMapForMcpe(v);
    }
    return out as T;
  }
  return value;
}
