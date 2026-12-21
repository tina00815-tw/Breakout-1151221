import {
  ARENA_PADDING_X,
  ARENA_TOP,
  Brick,
  BrickKind,
  PowerUpType,
  StageDefinition,
  WORLD_WIDTH,
} from './types';

export interface BrickMaterialSpec {
  kind: BrickKind;
  label: string;
  hp: number;
  scoreValue: number;
  destructible: boolean;
  dropChance: number;
  baseColor: string;
  topHighlight: string;
  bottomShade: string;
  borderColor: string;
  particleColor: string;
}

export const BRICK_MATERIALS: Record<BrickKind, BrickMaterialSpec> = {
  terracotta: {
    kind: 'terracotta',
    label: '陶紅磚',
    hp: 1,
    scoreValue: 60,
    destructible: true,
    dropChance: 0.16,
    baseColor: '#D95D48',
    topHighlight: '#F08975',
    bottomShade: '#9B3828',
    borderColor: '#692218',
    particleColor: '#E5715C',
  },
  amber: {
    kind: 'amber',
    label: '琥珀磚',
    hp: 1,
    scoreValue: 80,
    destructible: true,
    dropChance: 0.18,
    baseColor: '#DDA032',
    topHighlight: '#F4C96B',
    bottomShade: '#9D6D19',
    borderColor: '#6B480C',
    particleColor: '#E9B74D',
  },
  jade: {
    kind: 'jade',
    label: '翡翠磚',
    hp: 1,
    scoreValue: 70,
    destructible: true,
    dropChance: 0.28,
    baseColor: '#2D9C74',
    topHighlight: '#62C9A2',
    bottomShade: '#1B694D',
    borderColor: '#104431',
    particleColor: '#43B88C',
  },
  cobalt: {
    kind: 'cobalt',
    label: '釉藍磚',
    hp: 2,
    scoreValue: 130,
    destructible: true,
    dropChance: 0.22,
    baseColor: '#3B78C8',
    topHighlight: '#72A7EC',
    bottomShade: '#234E89',
    borderColor: '#16335C',
    particleColor: '#5690DC',
  },
  steel: {
    kind: 'steel',
    label: '鍛鋼磚',
    hp: 3,
    scoreValue: 200,
    destructible: true,
    dropChance: 0.26,
    baseColor: '#7B8B9E',
    topHighlight: '#B4C3D4',
    bottomShade: '#4B5868',
    borderColor: '#2C3642',
    particleColor: '#98A8BC',
  },
  blaze: {
    kind: 'blaze',
    label: '爆裂磚',
    hp: 1,
    scoreValue: 150,
    destructible: true,
    dropChance: 0.24,
    baseColor: '#C83B3B',
    topHighlight: '#F57A67',
    bottomShade: '#7F1D1D',
    borderColor: '#541111',
    particleColor: '#F39C38',
  },
  obsidian: {
    kind: 'obsidian',
    label: '秘銀柱',
    hp: 999,
    scoreValue: 0,
    destructible: false,
    dropChance: 0,
    baseColor: '#364154',
    topHighlight: '#5A687F',
    bottomShade: '#1F2735',
    borderColor: '#141923',
    particleColor: '#C9A465',
  },
};

export interface PowerUpSpec {
  type: PowerUpType;
  label: string;
  shortGlyph: string;
  accentColor: string;
  bgColor: string;
  borderColor: string;
  weight: number;
}

export const POWERUP_SPECS: Record<PowerUpType, PowerUpSpec> = {
  expand: {
    type: 'expand',
    label: '寬板',
    shortGlyph: '↔',
    accentColor: '#62C9A2',
    bgColor: '#163B2F',
    borderColor: '#3BB687',
    weight: 24,
  },
  multi: {
    type: 'multi',
    label: '分球',
    shortGlyph: '✦',
    accentColor: '#F4C96B',
    bgColor: '#3D2E12',
    borderColor: '#DDA032',
    weight: 22,
  },
  pierce: {
    type: 'pierce',
    label: '貫穿',
    shortGlyph: '⚡',
    accentColor: '#F58569',
    bgColor: '#401D18',
    borderColor: '#E25B45',
    weight: 16,
  },
  slow: {
    type: 'slow',
    label: '緩速',
    shortGlyph: '◷',
    accentColor: '#7DB2F2',
    bgColor: '#172C47',
    borderColor: '#4A89DC',
    weight: 16,
  },
  shield: {
    type: 'shield',
    label: '護盾',
    shortGlyph: '⛨',
    accentColor: '#E5C687',
    bgColor: '#362D1D',
    borderColor: '#C9A465',
    weight: 14,
  },
  life: {
    type: 'life',
    label: '補命',
    shortGlyph: '♥',
    accentColor: '#F27D8F',
    bgColor: '#3F1B24',
    borderColor: '#D9536A',
    weight: 8,
  },
};

const CHAR_TO_KIND: Record<string, BrickKind> = {
  T: 'terracotta',
  A: 'amber',
  J: 'jade',
  C: 'cobalt',
  S: 'steel',
  B: 'blaze',
  O: 'obsidian',
};

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    name: '晨光階梯',
    subtitle: '窯火初燃，輕巧掌握反彈角度',
    speedMultiplier: 1.0,
    layout: [
      '..AAAAAAAA..',
      '.ATTTTTTTTA.',
      '.TJJJBBJJJT.',
      '.TJJJJJJJJT.',
      '..CCTTTTCC..',
      '...TTTTTT...',
    ],
  },
  {
    id: 2,
    name: '雙重拱門',
    subtitle: '釉藍護壁交錯，擊破核心引發連鎖',
    speedMultiplier: 1.07,
    layout: [
      'CCCC....CCCC',
      'CAACC..CCAAC',
      'CAJBCCCCBJAC',
      'CJJJJJJJJJJC',
      '.TTTABBATTT.',
      '..TTTTTTTT..',
      '...JJ..JJ...',
    ],
  },
  {
    id: 3,
    name: '鍛鋼要塞',
    subtitle: '正面厚鋼防護，從側翼切入直搗爆裂核',
    speedMultiplier: 1.13,
    layout: [
      '.AAABBBBAAA.',
      '.AJJJJJJJJA.',
      '.ACTTTTTTCA.',
      '.AC.B..B.CA.',
      '.SSCSSSSCSS.',
      '..JJTTTTJJ..',
      '...CC..CC...',
    ],
  },
  {
    id: 4,
    name: '秘銀星陣',
    subtitle: '利用秘銀柱折射，在夾縫中連續破陣',
    speedMultiplier: 1.19,
    layout: [
      'A.CCCCCCCC.A',
      'A.CJJBBJJC.A',
      'O.CTTTTTTC.O',
      'A.CBAAAABC.A',
      'A..OSSSSO..A',
      '..JJTTTTJJ..',
      '.TTT....TTT.',
    ],
  },
  {
    id: 5,
    name: '琉璃王冠',
    subtitle: '終章重裝華殿，全面考驗精準控球',
    speedMultiplier: 1.26,
    layout: [
      'A...AAAA...A',
      'AA.ABBBBA.AA',
      'CCACSSSSCACC',
      'CJJBTTTTBJJC',
      'CJJJJJJJJJJC',
      '.SSCOOOOCSS.',
      '..ATTTTTTA..',
      '...JJJJJJ...',
    ],
  },
];

export const ATTRACT_STAGE: StageDefinition = {
  id: 0,
  name: '展演陣型',
  subtitle: '',
  speedMultiplier: 0.96,
  layout: [
    '..AAAAAAAA..',
    '.ACTTTTTTCA.',
    '.AJJJBBJJJA.',
    '..CCJJJJCC..',
    '...TTTTTT...',
  ],
};

export function buildBricksForStage(stage: StageDefinition, startId = 1): { bricks: Brick[]; nextId: number } {
  const rows = stage.layout.length;
  const cols = stage.layout[0]?.length ?? 12;
  const playWidth = WORLD_WIDTH - ARENA_PADDING_X * 2;
  const gapX = 6;
  const gapY = 6;
  const gridMarginX = 18;
  const gridTop = ARENA_TOP + 52;
  const availableWidth = playWidth - gridMarginX * 2;
  const brickWidth = (availableWidth - gapX * (cols - 1)) / cols;
  const brickHeight = 26;

  const bricks: Brick[] = [];
  let nextId = startId;

  for (let row = 0; row < rows; row++) {
    const line = stage.layout[row];
    for (let col = 0; col < cols; col++) {
      const ch = line[col];
      const kind = CHAR_TO_KIND[ch];
      if (!kind) continue;

      const mat = BRICK_MATERIALS[kind];
      const x = ARENA_PADDING_X + gridMarginX + col * (brickWidth + gapX);
      const y = gridTop + row * (brickHeight + gapY);

      bricks.push({
        id: nextId++,
        row,
        col,
        x,
        y,
        width: brickWidth,
        height: brickHeight,
        kind,
        hp: mat.hp,
        maxHp: mat.hp,
        scoreValue: mat.scoreValue,
        destructible: mat.destructible,
        hitFlash: 0,
        dropChance: mat.dropChance,
      });
    }
  }

  return { bricks, nextId };
}
