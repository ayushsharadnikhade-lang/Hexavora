/**
 * Crisp 16×16 Minecraft-style pixel-art item & block icon registry.
 * Pure TypeScript (zero React/DOM deps) so it works identically in UI and node:test.
 * Every icon compiles from an explicit 16×16 pixel grid into a compact run-length-encoded
 * crispEdges SVG data URL — razor-sharp at any DPI with zero external network requests.
 */

export interface McItemIconMeta {
  id: string;
  label: string;
  color: string;
  dataUrl: string;
  isBlock?: boolean;
  isFallback?: boolean;
}

interface PixelSpriteSpec {
  label: string;
  color: string;
  isBlock?: boolean;
  palette: Record<string, string>;
  rows: readonly string[]; // 16 strings of length 16; '.' = transparent
}

function encodeSpriteToSvgDataUrl(
  rows: readonly string[],
  palette: Record<string, string>
): string {
  const rects: string[] = [];
  for (let y = 0; y < 16; y++) {
    const row = rows[y] ?? '';
    let x = 0;
    while (x < 16) {
      const ch = row[x] ?? '.';
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      const fill = palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let span = 1;
      while (x + span < 16 && row[x + span] === ch) {
        span++;
      }
      rects.push(
        span === 1
          ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`
          : `<rect x="${x}" y="${y}" width="${span}" height="1" fill="${fill}"/>`
      );
      x += span;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Reusable isometric 16×16 cube shape masks (classic Minecraft inventory block angle)
const SPRITE_SPECS: Record<string, PixelSpriteSpec> = {
  'minecraft:iron_ingot': {
    label: 'Iron Ingot',
    color: '#D8DEE9',
    palette: {
      o: '#2E3440',
      s: '#6C7582',
      m: '#A7B1BC',
      b: '#D8DEE9',
      w: '#F7FAFC',
    },
    rows: [
      '................',
      '................',
      '................',
      '........oooo....',
      '......oobwwbo...',
      '....oobwbbbbbo..',
      '...obwbbbbbmmo..',
      '..obbbbbmmmsso..',
      '.ombbbmmmssooo..',
      '.osbmmmssooo....',
      '.ossmssoooo.....',
      '.oossooo........',
      '..oooo..........',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:gold_ingot': {
    label: 'Gold Ingot',
    color: '#FCD34D',
    palette: {
      o: '#5C3404',
      s: '#A86209',
      m: '#DE9B14',
      b: '#FCD34D',
      w: '#FEF3C7',
    },
    rows: [
      '................',
      '................',
      '................',
      '........oooo....',
      '......oobwwbo...',
      '....oobwbbbbbo..',
      '...obwbbbbbmmo..',
      '..obbbbbmmmsso..',
      '.ombbbmmmssooo..',
      '.osbmmmssooo....',
      '.ossmssoooo.....',
      '.oossooo........',
      '..oooo..........',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:copper_ingot': {
    label: 'Copper Ingot',
    color: '#E07A48',
    palette: {
      o: '#4A2112',
      s: '#8E3E22',
      m: '#C25F35',
      b: '#E58A5C',
      w: '#F8BE96',
    },
    rows: [
      '................',
      '................',
      '................',
      '........oooo....',
      '......oobwwbo...',
      '....oobwbbbbbo..',
      '...obwbbbbbmmo..',
      '..obbbbbmmmsso..',
      '.ombbbmmmssooo..',
      '.osbmmmssooo....',
      '.ossmssoooo.....',
      '.oossooo........',
      '..oooo..........',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:gold_nugget': {
    label: 'Gold Nugget',
    color: '#FACC15',
    palette: {
      o: '#5B3405',
      s: '#B76D0B',
      m: '#E6A617',
      b: '#FDE047',
      w: '#FEF9C3',
    },
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.......ooo......',
      '......owwbo.....',
      '.....obbbbmbo...',
      '....obbbmmmmso..',
      '....ommmmmmsoo..',
      '.....osssmmso...',
      '......osssso....',
      '.......oooo.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:diamond': {
    label: 'Diamond',
    color: '#38E8DC',
    palette: {
      o: '#0B3A42',
      d: '#13828A',
      m: '#23C1C7',
      b: '#6BF3EB',
      w: '#D9FFFD',
    },
    rows: [
      '................',
      '................',
      '......oooo......',
      '....oodmmdoo....',
      '...odmwwbmbdo...',
      '..odmwbbbbmmdo..',
      '..omwbbbbmmmmo..',
      '..ombmmmmddmdo..',
      '..obmmddddmdoo..',
      '...omddddmdoo...',
      '....odddmdoo....',
      '.....odmdoo.....',
      '......oooo......',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:emerald': {
    label: 'Emerald',
    color: '#22C55E',
    palette: {
      o: '#052E16',
      s: '#15803D',
      m: '#22C55E',
      b: '#4ADE80',
      w: '#DCFCE7',
    },
    rows: [
      '................',
      '................',
      '......oooo......',
      '.....obwwbo.....',
      '....obbbbbbo....',
      '...obwbbbmmbo...',
      '...obbbbmmmsso..',
      '...ombbmmmmsso..',
      '...ombmmmmssso..',
      '...osbmmmssso...',
      '....ossmssso....',
      '.....osssso.....',
      '......oooo......',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:blaze_powder': {
    label: 'Blaze Powder',
    color: '#F59E0B',
    palette: {
      o: '#451A03',
      r: '#DC2626',
      m: '#F97316',
      b: '#FACC15',
      w: '#FEF9C3',
    },
    rows: [
      '................',
      '.......o........',
      '......omo..o....',
      '....o.omb.oro...',
      '...omo.mbormo...',
      '...ombobwbmbo...',
      '..ormbwwwwwbro..',
      '..obmbwwbbbmbo..',
      '...obmbbbbmro...',
      '...orrmmmmroo...',
      '....orrrrrro....',
      '.....oooooo.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:prismarine_shard': {
    label: 'Prismarine Shard',
    color: '#2DD4BF',
    palette: {
      o: '#0B3A3D',
      s: '#0D9488',
      m: '#2DD4BF',
      b: '#99F6E4',
      w: '#F0FDFA',
    },
    rows: [
      '................',
      '........oo......',
      '.......obwo.....',
      '......obmmbo....',
      '.....obmbmsso...',
      '....obmmbmmsso..',
      '...obwbmbbmsso..',
      '...ommmmbmssso..',
      '..osmmbmmssso...',
      '..osmmmsmsso....',
      '...osmmssso.....',
      '....osssoo......',
      '.....oooo.......',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:nether_star': {
    label: 'Nether Star',
    color: '#E9D5FF',
    palette: {
      o: '#312E81',
      p: '#C4B5FD',
      m: '#E9D5FF',
      b: '#F8FAFC',
      w: '#FFFFFF',
    },
    rows: [
      '................',
      '.......oo.......',
      '.......ow.......',
      '......opwo......',
      '......obwo......',
      '..oo.opmbbp.oo..',
      '..owpbwwwwbpwo..',
      '.opbwwwwwwwwbpo.',
      '..owpbwwwwbpwo..',
      '..oo.opmbbp.oo..',
      '......obwo......',
      '......opwo......',
      '.......ow.......',
      '.......oo.......',
      '................',
      '................',
    ],
  },
  'minecraft:ender_pearl': {
    label: 'Ender Pearl',
    color: '#14B8A6',
    palette: {
      o: '#042F2E',
      d: '#115E59',
      m: '#0D9488',
      b: '#2DD4BF',
      w: '#CCFBF1',
    },
    rows: [
      '................',
      '................',
      '.....oooooo.....',
      '...oodmmmmddo...',
      '..odmbbwwbbmdo..',
      '..ombwbbbbmmdo..',
      '.odmbbmmmmmmddo.',
      '.odmmmmmmmddddo.',
      '.odmmmmmmdddddo.',
      '.odmmdmdddddddo.',
      '..odddddddmmdo..',
      '..ooodddddddoo..',
      '...ooddddddoo...',
      '.....oooooo.....',
      '................',
      '................',
    ],
  },
  'minecraft:amethyst_shard': {
    label: 'Amethyst Shard',
    color: '#C084FC',
    palette: {
      o: '#2E114D',
      d: '#6932A8',
      m: '#9B5DE5',
      b: '#C892FF',
      w: '#F3E8FF',
    },
    rows: [
      '................',
      '................',
      '..........oo....',
      '.........owwo...',
      '........owbbo...',
      '.......owbmdo...',
      '......obbmmdo...',
      '.....obbmmddo...',
      '....obbmmddo....',
      '...obmmdmdo.....',
      '..obmmdddo......',
      '..ommdmdo.......',
      '..odddoo........',
      '...ooo..........',
      '................',
      '................',
    ],
  },
  'minecraft:redstone': {
    label: 'Redstone Dust',
    color: '#EF4444',
    palette: {
      o: '#420808',
      d: '#7F1111',
      m: '#C81E1E',
      b: '#F84141',
      w: '#FFA3A3',
    },
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.......oo.......',
      '......obwo......',
      '.....ombmbo.....',
      '....ombbmmdo....',
      '...owbmmdmdwo...',
      '..ombmmdmmmdmo..',
      '..odmmdbwmmddo..',
      '...odmdmmdmdo...',
      '....ooddddoo....',
      '......oooo......',
      '................',
      '................',
    ],
  },
  'minecraft:glowstone_dust': {
    label: 'Glowstone Dust',
    color: '#FBBF24',
    palette: {
      o: '#6B4208',
      d: '#A66C10',
      m: '#E3A422',
      b: '#FDE047',
      w: '#FFFBE6',
    },
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.......oo.......',
      '......owbo......',
      '.....obwmbo.....',
      '....obbbmwdo....',
      '...owbmmdmbwo...',
      '..ombmmwbmmdmo..',
      '..odmmdbwmmddo..',
      '...odmdmmdmdo...',
      '....ooddddoo....',
      '......oooo......',
      '................',
      '................',
    ],
  },
  'minecraft:lapis_lazuli': {
    label: 'Lapis Lazuli',
    color: '#3B82F6',
    palette: {
      o: '#0F1C4A',
      d: '#1D3FA6',
      m: '#2C63E0',
      b: '#5C9BFF',
      w: '#B8D4FF',
    },
    rows: [
      '................',
      '................',
      '......oooo......',
      '....oodmmdoo....',
      '...odmbwwbmbo...',
      '..odmbwbbbbmmo..',
      '..omwbbbmmmdmo..',
      '..obmmbmmddmdo..',
      '..ommmdmddmdmo..',
      '...omddmdddmo...',
      '....odddddmo....',
      '.....odmdoo.....',
      '......oooo......',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:glass_pane': {
    label: 'Glass Pane',
    color: '#BAE6FD',
    palette: {
      o: '#567D8E',
      f: '#9CC7DB',
      g: '#355A6C',
      s: '#CFEFFE',
      w: '#FFFFFF',
    },
    rows: [
      '................',
      '..oooooooooooo..',
      '..offffffffffo..',
      '..ofgggwwggggo..',
      '..ofggwwgggggo..',
      '..ofgwwggggggo..',
      '..ofggggggggwo..',
      '..ofgggggggwso..',
      '..ofggggggwggo..',
      '..ofggssgggggo..',
      '..ofgssggggggo..',
      '..ofgggggggggo..',
      '..offffffffffo..',
      '..oooooooooooo..',
      '................',
      '................',
    ],
  },
  'minecraft:glass': {
    label: 'Glass',
    color: '#BAE6FD',
    isBlock: true,
    palette: {
      o: '#567D8E',
      f: '#B6E3F7',
      g: '#2E5163',
      w: '#FFFFFF',
    },
    rows: [
      '................',
      '.oooooooooooooo.',
      '.offffffffffffo.',
      '.ofggwwggggggfo.',
      '.ofgwwgggggggfo.',
      '.ofwwggggggggfo.',
      '.ofgggggggggwfo.',
      '.ofggggggggwwfo.',
      '.ofgggggggwwgfo.',
      '.ofggggggggggfo.',
      '.ofggwgggggggfo.',
      '.ofgwggggggggfo.',
      '.ofggggggggggfo.',
      '.offffffffffffo.',
      '.oooooooooooooo.',
      '................',
    ],
  },
  'minecraft:paper': {
    label: 'Paper',
    color: '#F1F5F9',
    palette: {
      o: '#475569',
      s: '#94A3B8',
      m: '#CBD5E1',
      b: '#E8EEF5',
      w: '#FFFFFF',
    },
    rows: [
      '................',
      '................',
      '......oooooo....',
      '.....owwwwwwo...',
      '....owwbbbwwso..',
      '....owbmmbwwso..',
      '...owwwbbbwwso..',
      '...owbmmmbbwso..',
      '..owwwbbbbwwso..',
      '..owbmmmmbwso...',
      '..owwwwwwwwso...',
      '..osssssssso....',
      '...oooooooo.....',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:stick': {
    label: 'Stick',
    color: '#A16207',
    palette: {
      o: '#2E1A09',
      d: '#5C3816',
      m: '#855224',
      b: '#AB7139',
    },
    rows: [
      '................',
      '................',
      '............oo..',
      '...........obo..',
      '..........obmo..',
      '.........obmdo..',
      '........obmdo...',
      '.......obmdo....',
      '......obmdo.....',
      '.....obmdo......',
      '....obmdo.......',
      '...obmdo........',
      '..obmdo.........',
      '..oddo..........',
      '...oo...........',
      '................',
    ],
  },
  'minecraft:crafting_table': {
    label: 'Crafting Table',
    color: '#B45309',
    isBlock: true,
    palette: {
      o: '#291709',
      t: '#C48A47',
      T: '#9E6830',
      g: '#5C3919',
      l: '#8A5A2F',
      d: '#633F20',
      s: '#4A2F17',
      m: '#94A3B8',
      w: '#CBD5E1',
    },
    rows: [
      '.......oo.......',
      '.....oottoo.....',
      '...ootgTTgtoo...',
      '.ootTTgTTgTTtoo.',
      '.otggTTggTTggto.',
      '.olTTgTTgTTgTdo.',
      '.olllggTTggdddo.',
      '.olmmlgllgdddso.',
      '.ollmlgllgdsdso.',
      '.ollllgllgwwdso.',
      '.olwmlgllgsmdso.',
      '.ollllgllgdsdso.',
      '..ollggllgddso..',
      '....ollllgsso...',
      '......olsoo.....',
      '.......oo.......',
    ],
  },
  'minecraft:noteblock': {
    label: 'Note Block',
    color: '#A16207',
    isBlock: true,
    palette: {
      o: '#1F1108',
      t: '#9C5C32',
      T: '#7D4624',
      l: '#703D1E',
      d: '#4D2813',
      g: '#2C1509',
      n: '#F59E0B',
      r: '#EF4444',
    },
    rows: [
      '.......oo.......',
      '.....oottoo.....',
      '...ootTTTTtoo...',
      '.ootTTggggTTtoo.',
      '.otTTgTTTTgTTto.',
      '.olgggTTTTggdgo.',
      '.ollllllldddddo.',
      '.olggllrrdgddgo.',
      '.ollgllrrgdggdo.',
      '.olllggnglddddo.',
      '.olgglnnglgddgo.',
      '.olllgllglddddo.',
      '..olggllggddgo..',
      '....olllggddo...',
      '......olgoo.....',
      '.......oo.......',
    ],
  },
  'minecraft:planks': {
    label: 'Oak Planks',
    color: '#C29B61',
    isBlock: true,
    palette: {
      o: '#3A2814',
      t: '#CFA96E',
      T: '#B58D52',
      g: '#7D5E32',
      l: '#A67E47',
      d: '#805E30',
      s: '#664924',
    },
    rows: [
      '.......oo.......',
      '.....oottoo.....',
      '...ootTTTTtoo...',
      '.ootTTggggTTtoo.',
      '.otggTTTTTTggto.',
      '.olTTggggTTTTdo.',
      '.ollllllldddddo.',
      '.olllggllgdddso.',
      '.olgggggggsssso.',
      '.ollggllllgddso.',
      '.ollllllllddddo.',
      '.olgggggggsssso.',
      '..ollgllggddso..',
      '....olllgddso...',
      '......olsoo.....',
      '.......oo.......',
    ],
  },
  'minecraft:cobblestone': {
    label: 'Cobblestone',
    color: '#94A3B8',
    isBlock: true,
    palette: {
      o: '#22262C',
      g: '#474D56',
      d: '#636A75',
      m: '#838B97',
      l: '#A6AFB9',
      w: '#C2C9D2',
    },
    rows: [
      '.......oo.......',
      '.....oolloo.....',
      '...oolwgmwloo...',
      '.oolwglggmlgmoo.',
      '.olmgmllggmgdgo.',
      '.omgglmgmggmddo.',
      '.omgmmgdmggdgdo.',
      '.omlgmggdmgmgdo.',
      '.oggdmmgdmggdgo.',
      '.ommdggdmgdmmgo.',
      '.olmdgmmggdggdo.',
      '.odgmgmggdmgdgo.',
      '..odggmmgdmggo..',
      '....odmggdgo....',
      '......odgo......',
      '.......oo.......',
    ],
  },
  'minecraft:stone_bricks': {
    label: 'Stone Bricks',
    color: '#7B8794',
    isBlock: true,
    palette: {
      o: '#23282E',
      g: '#41474F',
      d: '#5E6670',
      m: '#7E8791',
      l: '#A1AAB5',
      w: '#BCC4CE',
    },
    rows: [
      '.......oo.......',
      '.....oolloo.....',
      '...oolwllwloo...',
      '.oollggllgglmoo.',
      '.olllggllggllmo.',
      '.omggggllggggdo.',
      '.ommmmmmmdgdddo.',
      '.ommlggmmgggggo.',
      '.ogggggggdmggdo.',
      '.ommggmmmgggggo.',
      '.olmmggmmdgdddo.',
      '.ogggggggdggddo.',
      '..ommggmmdggdo..',
      '....ommggdgo....',
      '......odgo......',
      '.......oo.......',
    ],
  },
  'minecraft:copper_block': {
    label: 'Copper Block',
    color: '#D97248',
    isBlock: true,
    palette: {
      o: '#3B190D',
      t: '#ED986B',
      T: '#CC6B3E',
      l: '#C25F35',
      d: '#8F3F20',
      s: '#632913',
      p: '#58A89A',
    },
    rows: [
      '.......oo.......',
      '.....oottoo.....',
      '...ootTTTTtoo...',
      '.ootTTtTTtTTtoo.',
      '.otTptTTTTTpTto.',
      '.olTTssssssTTdo.',
      '.ollllllssddddo.',
      '.olpTllsdssddso.',
      '.olsssssdssdsso.',
      '.olllllsdssdddo.',
      '.olTlllsdssdpdo.',
      '.ollllsdsdsddso.',
      '..olllssdsddso..',
      '....olssddso....',
      '......osdo......',
      '.......oo.......',
    ],
  },
  'minecraft:obsidian': {
    label: 'Obsidian',
    color: '#6366F1',
    isBlock: true,
    palette: {
      o: '#08050E',
      d: '#120C21',
      m: '#231640',
      l: '#3B256B',
      p: '#6B42C2',
    },
    rows: [
      '.......oo.......',
      '.....oommoo.....',
      '...oomlmmlmoo...',
      '.oomlpmmllmmdoo.',
      '.omlmmdmlmmdmdo.',
      '.odmmddmmmdmddo.',
      '.odmmdlmmdmdddo.',
      '.odldmmdmdmdmdo.',
      '.odmmdpmmdmmddo.',
      '.odddmmdmddmddo.',
      '.odmdmdmddmlddo.',
      '.oddmddmddmdddo.',
      '..oddmdmddmdoo..',
      '....odddmddo....',
      '......oddo......',
      '.......oo.......',
    ],
  },
  'minecraft:netherite_scrap': {
    label: 'Netherite Scrap',
    color: '#785A56',
    palette: {
      o: '#1A1111',
      d: '#3B2928',
      m: '#5C4341',
      l: '#7F605D',
      h: '#9C7B78',
    },
    rows: [
      '................',
      '................',
      '.....oooo.......',
      '....ohhhlo......',
      '...ohllmdo......',
      '...olmdmo.oo....',
      '....ommmdohlo...',
      '....odmmollmdo..',
      '.....odoommmdo..',
      '......olmmmdo...',
      '......odmmdo....',
      '.......oddo.....',
      '........oo......',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:soul_lantern': {
    label: 'Soul Lantern',
    color: '#38BDF8',
    palette: {
      o: '#151921',
      i: '#3B4252',
      m: '#5E687D',
      c: '#0EA5E9',
      b: '#67E8F9',
      w: '#E0F2FE',
    },
    rows: [
      '................',
      '......oooo......',
      '.....oimmo......',
      '......oooo......',
      '.....oimimo.....',
      '....ooommmoo....',
      '....oibwwbio....',
      '....oicwbcio....',
      '....oicbbcio....',
      '....oicbbcio....',
      '....oiccccio....',
      '....oimmmimo....',
      '....oooooooo....',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:soul_torch': {
    label: 'Soul Torch',
    color: '#67E8F9',
    palette: {
      o: '#29190B',
      d: '#5C3A1B',
      m: '#8F5E2E',
      c: '#0284C7',
      b: '#38BDF8',
      w: '#E0F2FE',
    },
    rows: [
      '................',
      '..........c.....',
      '.........cb.....',
      '........cwb.....',
      '........cbb.....',
      '........occ.....',
      '.......omdo.....',
      '.......oddo.....',
      '......omdo......',
      '......oddo......',
      '.....omdo.......',
      '.....oddo.......',
      '....omdo........',
      '....odo.........',
      '.....o..........',
      '................',
    ],
  },
  'minecraft:cyan_dye': {
    label: 'Cyan Dye',
    color: '#06B6D4',
    palette: {
      o: '#083344',
      d: '#0E7490',
      m: '#06B6D4',
      b: '#67E8F9',
      w: '#CFFAFE',
    },
    rows: [
      '................',
      '................',
      '................',
      '.......ooo......',
      '.....oobwbo.....',
      '....obbbbbmo....',
      '...obbbmmmmdo...',
      '...obmmmmdddo...',
      '...ommmdddddo...',
      '....omddddoo....',
      '.....oooddo.....',
      '.......ooo......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:lime_dye': {
    label: 'Lime Dye',
    color: '#84CC16',
    palette: {
      o: '#1A2E05',
      d: '#4D7C0F',
      m: '#84CC16',
      b: '#BEF264',
      w: '#ECFCCB',
    },
    rows: [
      '................',
      '................',
      '................',
      '.......ooo......',
      '.....oobwbo.....',
      '....obbbbbmo....',
      '...obbbmmmmdo...',
      '...obmmmmdddo...',
      '...ommmdddddo...',
      '....omddddoo....',
      '.....oooddo.....',
      '.......ooo......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:magenta_dye': {
    label: 'Magenta Dye',
    color: '#D946EF',
    palette: {
      o: '#4A044E',
      d: '#A21CAF',
      m: '#D946EF',
      b: '#F0ABFC',
      w: '#FAE8FF',
    },
    rows: [
      '................',
      '................',
      '................',
      '.......ooo......',
      '.....oobwbo.....',
      '....obbbbbmo....',
      '...obbbmmmmdo...',
      '...obmmmmdddo...',
      '...ommmdddddo...',
      '....omddddoo....',
      '.....oooddo.....',
      '.......ooo......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:orange_dye': {
    label: 'Orange Dye',
    color: '#F97316',
    palette: {
      o: '#431407',
      d: '#C2410C',
      m: '#F97316',
      b: '#FDBA74',
      w: '#FFEDD5',
    },
    rows: [
      '................',
      '................',
      '................',
      '.......ooo......',
      '.....oobwbo.....',
      '....obbbbbmo....',
      '...obbbmmmmdo...',
      '...obmmmmdddo...',
      '...ommmdddddo...',
      '....omddddoo....',
      '.....oooddo.....',
      '.......ooo......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  'minecraft:purple_dye': {
    label: 'Purple Dye',
    color: '#9333EA',
    palette: {
      o: '#2E1065',
      d: '#6B21A8',
      m: '#9333EA',
      b: '#C084FC',
      w: '#F3E8FF',
    },
    rows: [
      '................',
      '................',
      '................',
      '.......ooo......',
      '.....oobwbo.....',
      '....obbbbbmo....',
      '...obbbmmmmdo...',
      '...obmmmmdddo...',
      '...ommmdddddo...',
      '....omddddoo....',
      '.....oooddo.....',
      '.......ooo......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
};

export const MC_ITEM_ICONS: Record<string, McItemIconMeta> = Object.fromEntries(
  Object.entries(SPRITE_SPECS).map(([id, spec]) => [
    id,
    {
      id,
      label: spec.label,
      color: spec.color,
      isBlock: spec.isBlock,
      dataUrl: encodeSpriteToSvgDataUrl(spec.rows, spec.palette),
    },
  ])
);

const FALLBACK_ROWS: readonly string[] = [
  '................',
  '...oooooooooo...',
  '..ommmmmmmmmmo..',
  '.ommmwwwwwmmmmo.',
  '.ommwwmmmwwmmmo.',
  '.ommmmmmwwmmmmo.',
  '.ommmmmwwmmmmmo.',
  '.ommmmwwmmmmmmo.',
  '.ommmmmmmmmmmmo.',
  '.ommmmwwmmmmmmo.',
  '.ommmmwwmmmmmmo.',
  '..ommmmmmmmmmo..',
  '...oooooooooo...',
  '................',
  '................',
  '................',
];

function prettifyItemId(rawId: string): string {
  const cleaned = rawId.replace(/^tag:/, '').replace(/^minecraft:/, '');
  return cleaned
    .split('_')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
}

export function normalizeMcItemId(rawId: string): string {
  const stripped = rawId.trim().replace(/^tag:/, '');
  return stripped.includes(':') ? stripped : `minecraft:${stripped}`;
}

export function getMcItemIcon(rawId: string): McItemIconMeta {
  const id = normalizeMcItemId(rawId);
  const direct = MC_ITEM_ICONS[id];
  if (direct) return direct;
  return {
    id,
    label: prettifyItemId(id),
    color: '#94A3B8',
    isFallback: true,
    dataUrl: encodeSpriteToSvgDataUrl(FALLBACK_ROWS, {
      o: '#1E293B',
      m: '#475569',
      w: '#E2E8F0',
    }),
  };
}

/** Crisp 16×16 vinyl music disc icon matching CustomMusicPanel's exported PNG texture. */
export function renderCustomDiscIconUrl(labelHex: string): string {
  const rows: readonly string[] = [
    '................',
    '................',
    '................',
    '.....oooooo.....',
    '...ooddddddoo...',
    '..oddggggggddo..',
    '..odgddggddgdo..',
    '.odgdgllllgdgdo.',
    '.odgdglhhlggddo.',
    '.odgddllllgdgdo.',
    '..odgddggddgdo..',
    '..oddggggggddo..',
    '...ooddddddoo...',
    '.....oooooo.....',
    '................',
    '................',
  ];
  return encodeSpriteToSvgDataUrl(rows, {
    o: '#0A0B0E',
    d: '#1B1F26',
    g: '#353C47',
    l: labelHex,
    h: '#101216',
  });
}

/** Crisp 16×16 custom noteblock cube icon matching the exported resource pack block. */
export function renderCustomNoteblockIconUrl(accentHex = '#F59E0B'): string {
  const rows: readonly string[] = [
    '.......oo.......',
    '.....oottoo.....',
    '...ootTTTTtoo...',
    '.ootTTggggTTtoo.',
    '.otTTgaaaaTTTto.',
    '.olgggTTTTggdgo.',
    '.ollllllldddddo.',
    '.olggllaadgddgo.',
    '.ollgllaagdggdo.',
    '.olllggaglddddo.',
    '.olgglaaglgddgo.',
    '.olllgllglddddo.',
    '..olggllggddgo..',
    '....olllggddo...',
    '......olgoo.....',
    '.......oo.......',
  ];
  return encodeSpriteToSvgDataUrl(rows, {
    o: '#170E07',
    t: '#9C5C32',
    T: '#7A4322',
    l: '#6B381B',
    d: '#4A2511',
    g: '#291408',
    a: accentHex,
  });
}

/** Crisp 16×16 Chakra Orb pixel-art SVG icon matching exported PNG texture. */
export function renderChakraOrbIconUrl(
  colorHex: string,
  rimHex: string,
  glowHex: string
): string {
  const rows: readonly string[] = [
    '................',
    '.......oo.......',
    '.....ooggoo.....',
    '....ogccccgo....',
    '...ogcwwwwcgo...',
    '..ogcwwggwwcgo..',
    '..ogcwgccgwcgo..',
    '.ogcwgcwwcgwcgo.',
    '.ogcwgcwwcgwcgo.',
    '..ogcwgccgwcgo..',
    '..ogcwwggwwcgo..',
    '...ogcwwwwcgo...',
    '....ogccccgo....',
    '.....oorroo.....',
    '.......oo.......',
    '................',
  ];
  return encodeSpriteToSvgDataUrl(rows, {
    o: '#0B0D14',
    r: rimHex,
    g: rimHex,
    c: colorHex,
    w: glowHex,
  });
}

/** Crisp 16×16 Kundalini Lotus Core medallion pixel-art SVG icon. */
export function renderChakraMedallionIconUrl(): string {
  const rows: readonly string[] = [
    '.......oo.......',
    '......oPPo......',
    '.....oPppPo.....',
    '..oo.oPwwPo.oo..',
    '.oGGo.oCCo.oGGo.',
    '.oGgooRGGrooGo..',
    '..ogRGGYYGGRgo..',
    '..oRGYBwwBYGRo..',
    '..oRGYBwwBYGRo..',
    '..ogRGGYYGGRgo..',
    '.oGgooRGGrooGo..',
    '.oGGo.oCCo.oGGo.',
    '..oo.oEeeEo.oo..',
    '.....oEeeEo.....',
    '......oEEo......',
    '.......oo.......',
  ];
  return encodeSpriteToSvgDataUrl(rows, {
    o: '#120C1C',
    P: '#A855F7',
    p: '#E9D5FF',
    w: '#FFFFFF',
    C: '#06B6D4',
    G: '#F59E0B',
    g: '#B45309',
    R: '#EF4444',
    Y: '#FDE047',
    B: '#38BDF8',
    E: '#22C55E',
    e: '#86EFAC',
  });
}

/** Crisp 16×16 pixel-art Dungeon Chakra Upgrade Seal SVG icon (Ancient / Asura / Shaiva / Vaishnava). */
export function renderChakraSealIconUrl(
  coreHex: string,
  rimHex: string,
  glowHex: string
): string {
  const rows: readonly string[] = [
    '.......oo.......',
    '......occo......',
    '....oocwwcoo....',
    '...orccwwccro...',
    '..orcggggggcro..',
    '..ocgwwwwwwgco..',
    '.ocgwgccccgwcco.',
    'ocgwgwccccwgwcco',
    'ocgwgwccccwgwcco',
    '.ocgwgccccgwcco.',
    '..ocgwwwwwwgco..',
    '..orcggggggcro..',
    '...orccwwccro...',
    '....oocwwcoo....',
    '......occo......',
    '.......oo.......',
  ];
  return encodeSpriteToSvgDataUrl(rows, {
    o: '#09090D',
    r: rimHex,
    g: '#F59E0B',
    c: coreHex,
    w: glowHex,
  });
}

export interface RecipeIngredientSummary {
  meta: McItemIconMeta;
  count: number;
}

/**
 * Counts unique ingredients across a shaped 3×3 pattern or shapeless ingredient list.
 */
export function summarizeRecipeIngredients(
  pattern: readonly string[],
  key: Record<string, string>
): RecipeIngredientSummary[] {
  const counts = new Map<string, number>();
  for (let r = 0; r < 3; r++) {
    const row = pattern[r] ?? '';
    for (let c = 0; c < 3; c++) {
      const ch = row[c] ?? ' ';
      if (ch === ' ') continue;
      const itemId = key[ch];
      if (!itemId) continue;
      const norm = normalizeMcItemId(itemId);
      counts.set(norm, (counts.get(norm) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([id, count]) => ({ meta: getMcItemIcon(id), count }))
    .sort((a, b) => b.count - a.count || a.meta.label.localeCompare(b.meta.label));
}

/** Builds a clean 3×3 pattern + key from a shapeless list of item IDs (up to 9). */
export function shapelessItemsToGrid(itemIds: readonly string[]): {
  pattern: [string, string, string];
  key: Record<string, string>;
} {
  const letters = 'ABCDEFGHI';
  const key: Record<string, string> = {};
  const cells = new Array<string>(9).fill(' ');
  const capped = itemIds.slice(0, 9);
  capped.forEach((id, idx) => {
    const letter = letters[idx];
    key[letter] = id;
    cells[idx] = letter;
  });
  return {
    pattern: [
      cells.slice(0, 3).join(''),
      cells.slice(3, 6).join(''),
      cells.slice(6, 9).join(''),
    ],
    key,
  };
}
