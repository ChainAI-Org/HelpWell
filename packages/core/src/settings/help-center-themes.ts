/**
 * Help center themes (`helpCenter.design`): named, complete visual designs
 * drawn on top of the layouts (`helpCenter.layout`).
 *
 * A layout arranges the pages; a theme decides how they look: the type
 * pairing, the grounds and surfaces with their texture, the hero, the cards
 * and lists, the header and footer, code and callouts, the light and the
 * dark scheme, and the motion. Every theme still takes its colour and logo
 * from the help center's own settings (the accent, the logos), so it always
 * looks like the product it belongs to.
 *
 * This file is the description of each theme as data: the help center draws
 * its stylesheet from it (`@helpwell/helpcenter`), and the dashboard draws
 * the picker's thumbnails from it, so the two cannot disagree. Choosing a
 * theme also chooses its layout, which can be changed afterwards.
 */

/** The layouts a theme can be drawn on; the same ids as `HELP_CENTER_LAYOUTS`. */
export type ThemeLayout =
  | 'classic'
  | 'hub'
  | 'docs'
  | 'guide'
  | 'api'
  | 'troubleshooting'
  | 'changelog';

/** The faces the themes are set in: the help center serves every one of them itself. */
export type ThemeFont =
  | 'Plus Jakarta Sans'
  | 'Bricolage Grotesque'
  | 'Newsreader'
  | 'Fraunces'
  | 'Archivo'
  | 'Inter Tight'
  | 'JetBrains Mono'
  | 'Space Grotesk'
  | 'IBM Plex Sans'
  | 'Manrope'
  | 'Nunito';

/** One scheme's neutrals. The accent is never here: it comes from the brand. */
export interface ThemePalette {
  /** The page. */
  ground: string;
  /** Cards, panels, the search box. */
  surface: string;
  /** Wells inside a surface: the sidebar, a table head, a code block on paper. */
  inner: string;
  /** Headings and strong text. */
  ink: string;
  /** Body text. */
  ink2: string;
  /** Secondary text: counts, dates, captions. Still readable (4.5:1). */
  muted: string;
  /** Rules and borders. */
  line: string;
}

export interface ThemeType {
  headline: ThemeFont;
  body: ThemeFont;
  /** Code and figures. Absent: the system monospace stack. */
  mono?: ThemeFont;
  /** Headline weight, 100 to 900. */
  weight: number;
  /** Headline letter spacing, in em. */
  tracking: number;
  /** Headline width, for Archivo (62 to 125). */
  stretch?: number;
  /** Headlines in the italic. */
  italic?: boolean;
  /** Body text size in pixels. */
  size: number;
  /** How much larger than the default the hero heading is drawn. */
  scale: number;
}

export interface HelpCenterThemeSpec {
  id: string;
  name: string;
  /** The picker's section. */
  group: ThemeGroup;
  summary: string;
  /** Extra words the picker's search matches. */
  keywords: readonly string[];
  /** The layout the theme is designed on, chosen with it. */
  layout: ThemeLayout;
  /** Where a reader starts when the help center follows their system: dark-first themes start dark. */
  scheme: 'light' | 'dark';
  type: ThemeType;
  light: ThemePalette;
  dark: ThemePalette;
  /** Corner radius in pixels. */
  radius: number;
  /** Card and box border width in pixels; 0 draws surfaces without one. */
  border: number;
  shadow: 'none' | 'soft' | 'deep' | 'hard';
  texture: 'none' | 'grain' | 'paper' | 'ruled' | 'grid' | 'dots' | 'scan';
  hero: 'centered' | 'left' | 'masthead' | 'block' | 'poster' | 'prompt' | 'tint' | 'split';
  cards:
    | 'surface'
    | 'outline'
    | 'rule'
    | 'index'
    | 'hard'
    | 'tile'
    | 'art'
    | 'soft'
    | 'table'
    | 'note';
  header: 'bar' | 'clear' | 'masthead' | 'ink' | 'float';
  footer: 'plain' | 'rule' | 'ink' | 'colophon';
  code: 'dark' | 'paper' | 'terminal' | 'outline';
  callout: 'tint' | 'outline' | 'stamp' | 'note' | 'mono';
  /** How things move: an unhurried fade, a lift on hover, a quick snap, or a pressed button. */
  motion: 'calm' | 'lift' | 'snap' | 'press';
  /** The collection tints: soft brand steps, the house pastels, or quiet neutrals. */
  tints: 'brand' | 'pastel' | 'neutral';
  /** The latest changelog version is shown beside the name in the header. */
  versionChip?: boolean;
}

export const THEME_GROUPS = [
  'Editorial',
  'Visual',
  'Structured',
  'Developer',
  'Product updates',
  'Friendly',
  'Guides',
] as const;
export type ThemeGroup = (typeof THEME_GROUPS)[number];

/* Shared palettes, tuned once and reused where two themes sit on the same ground. */

const WARM_PAPER: ThemePalette = {
  ground: '#F5EFE4',
  surface: '#FFFCF6',
  inner: '#EFE7D8',
  ink: '#241D14',
  ink2: '#4E4434',
  muted: '#6E6350',
  line: '#E2D8C6',
};
const WARM_NIGHT: ThemePalette = {
  ground: '#15120E',
  surface: '#1D1A15',
  inner: '#25211B',
  ink: '#F3ECDF',
  ink2: '#CFC5B3',
  muted: '#A89D88',
  line: '#332E26',
};
const NEWSPRINT: ThemePalette = {
  ground: '#F2EEE5',
  surface: '#F8F5EE',
  inner: '#E9E4D8',
  ink: '#121110',
  ink2: '#363330',
  muted: '#5E5A54',
  line: '#CFC8BA',
};
const INKPRINT: ThemePalette = {
  ground: '#121211',
  surface: '#191917',
  inner: '#20201D',
  ink: '#F1EFE9',
  ink2: '#CCC9C0',
  muted: '#A19D93',
  line: '#34332F',
};
const PAPER_WHITE: ThemePalette = {
  ground: '#FBFAF6',
  surface: '#FFFFFF',
  inner: '#F3F1EA',
  ink: '#15130F',
  ink2: '#45413A',
  muted: '#6A655B',
  line: '#E3DFD5',
};
const CHARCOAL: ThemePalette = {
  ground: '#121110',
  surface: '#1A1917',
  inner: '#22211E',
  ink: '#F2F0EB',
  ink2: '#C9C6BE',
  muted: '#9F9B91',
  line: '#2F2E2A',
};
const COOL_WHITE: ThemePalette = {
  ground: '#F7F7F5',
  surface: '#FFFFFF',
  inner: '#EFEFEC',
  ink: '#0E0E0D',
  ink2: '#3A3A37',
  muted: '#62625D',
  line: '#DDDDD8',
};
const COOL_BLACK: ThemePalette = {
  ground: '#0D0D0C',
  surface: '#151514',
  inner: '#1C1C1A',
  ink: '#F4F4F1',
  ink2: '#C8C8C3',
  muted: '#9C9C96',
  line: '#2C2C29',
};
const SLATE: ThemePalette = {
  ground: '#F4F6F9',
  surface: '#FFFFFF',
  inner: '#EDF0F4',
  ink: '#121926',
  ink2: '#3A4556',
  muted: '#5B6779',
  line: '#DCE1E8',
};
const SLATE_NIGHT: ThemePalette = {
  ground: '#0F131A',
  surface: '#161B24',
  inner: '#1C222D',
  ink: '#EDF1F7',
  ink2: '#C2CAD6',
  muted: '#96A0B0',
  line: '#29303C',
};

/** Every theme, in the order the picker shows them within their groups. */
export const HELP_CENTER_THEMES: readonly HelpCenterThemeSpec[] = [
  /* --------------------------------------------------------- editorial */
  {
    id: 'magazine',
    name: 'Editorial magazine',
    group: 'Editorial',
    summary:
      'A large serif headline, collections set like a contents page and drop caps on articles.',
    keywords: ['magazine', 'serif', 'contents', 'drop cap', 'publishing', 'long read'],
    layout: 'classic',
    scheme: 'light',
    type: {
      headline: 'Newsreader',
      body: 'Newsreader',
      mono: 'JetBrains Mono',
      weight: 480,
      tracking: -0.022,
      size: 18,
      scale: 1.7,
    },
    light: PAPER_WHITE,
    dark: CHARCOAL,
    radius: 3,
    border: 0,
    shadow: 'none',
    texture: 'grain',
    hero: 'left',
    cards: 'index',
    header: 'clear',
    footer: 'colophon',
    code: 'paper',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },
  {
    id: 'newspaper',
    name: 'Newspaper',
    group: 'Editorial',
    summary:
      'A masthead between double rules, condensed headlines and articles in newsprint serif.',
    keywords: ['newspaper', 'masthead', 'news', 'condensed', 'print', 'columns'],
    layout: 'classic',
    scheme: 'light',
    type: {
      headline: 'Archivo',
      body: 'Newsreader',
      mono: 'JetBrains Mono',
      weight: 800,
      tracking: -0.012,
      stretch: 68,
      size: 17.5,
      scale: 1.9,
    },
    light: NEWSPRINT,
    dark: INKPRINT,
    radius: 0,
    border: 1,
    shadow: 'none',
    texture: 'paper',
    hero: 'masthead',
    cards: 'rule',
    header: 'masthead',
    footer: 'rule',
    code: 'outline',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },
  {
    id: 'soft-paper',
    name: 'Soft paper',
    group: 'Editorial',
    summary:
      'Warm paper with a real grain, soft rounded serifs and cards resting on long, gentle shadows.',
    keywords: ['paper', 'warm', 'soft', 'serif', 'cosy', 'grain', 'craft'],
    layout: 'classic',
    scheme: 'light',
    type: {
      headline: 'Fraunces',
      body: 'Manrope',
      weight: 560,
      tracking: -0.02,
      size: 16.5,
      scale: 1.45,
    },
    light: WARM_PAPER,
    dark: WARM_NIGHT,
    radius: 22,
    border: 0,
    shadow: 'deep',
    texture: 'paper',
    hero: 'centered',
    cards: 'soft',
    header: 'clear',
    footer: 'plain',
    code: 'paper',
    callout: 'tint',
    motion: 'lift',
    tints: 'brand',
  },
  {
    id: 'notebook',
    name: 'Notebook',
    group: 'Editorial',
    summary: 'Ruled paper, an italic serif and index tabs, like a well-kept lab notebook.',
    keywords: ['notebook', 'ruled', 'lined', 'notes', 'journal', 'italic', 'handbook'],
    layout: 'guide',
    scheme: 'light',
    type: {
      headline: 'Fraunces',
      body: 'Nunito',
      mono: 'JetBrains Mono',
      weight: 520,
      tracking: -0.01,
      italic: true,
      size: 16.5,
      scale: 1.35,
    },
    light: {
      ground: '#F7F5EE',
      surface: '#FFFEF9',
      inner: '#F0EDE2',
      ink: '#1E2230',
      ink2: '#424758',
      muted: '#646979',
      line: '#DCD8CB',
    },
    dark: {
      ground: '#14161C',
      surface: '#1B1E26',
      inner: '#22262F',
      ink: '#EEEFF3',
      ink2: '#C6C9D3',
      muted: '#9A9EAB',
      line: '#2E323C',
    },
    radius: 6,
    border: 1,
    shadow: 'soft',
    texture: 'ruled',
    hero: 'left',
    cards: 'note',
    header: 'clear',
    footer: 'plain',
    code: 'paper',
    callout: 'note',
    motion: 'calm',
    tints: 'brand',
  },

  /* ------------------------------------------------------------ visual */
  {
    id: 'gallery',
    name: 'Gallery',
    group: 'Visual',
    summary:
      'Big, image-led collection tiles drawn from your color, with quiet type and a lot of air.',
    keywords: ['gallery', 'images', 'visual', 'portfolio', 'tiles', 'photography', 'creative'],
    layout: 'hub',
    scheme: 'light',
    type: {
      headline: 'Inter Tight',
      body: 'Inter Tight',
      weight: 300,
      tracking: -0.035,
      size: 16,
      scale: 1.75,
    },
    light: COOL_WHITE,
    dark: COOL_BLACK,
    radius: 6,
    border: 0,
    shadow: 'none',
    texture: 'none',
    hero: 'left',
    cards: 'art',
    header: 'clear',
    footer: 'plain',
    code: 'dark',
    callout: 'outline',
    motion: 'lift',
    tints: 'brand',
  },
  {
    id: 'poster',
    name: 'Poster',
    group: 'Visual',
    summary: 'Huge, wide headline type across a block of your color, with plain cards beneath.',
    keywords: ['poster', 'bold', 'wide', 'display', 'type', 'statement', 'campaign'],
    layout: 'hub',
    scheme: 'light',
    type: {
      headline: 'Archivo',
      body: 'Archivo',
      weight: 850,
      tracking: -0.03,
      stretch: 118,
      size: 16,
      scale: 2,
    },
    light: COOL_WHITE,
    dark: COOL_BLACK,
    radius: 4,
    border: 1,
    shadow: 'none',
    texture: 'dots',
    hero: 'poster',
    cards: 'outline',
    header: 'clear',
    footer: 'ink',
    code: 'dark',
    callout: 'outline',
    motion: 'snap',
    tints: 'brand',
  },

  /* -------------------------------------------------------- structured */
  {
    id: 'swiss',
    name: 'Swiss grid',
    group: 'Structured',
    summary:
      'A strict grid, flush-left type, numbered sections under heavy rules and one block of color.',
    keywords: ['swiss', 'grid', 'international', 'modernist', 'helvetica', 'rules', 'numbered'],
    layout: 'classic',
    scheme: 'light',
    type: {
      headline: 'Inter Tight',
      body: 'Inter Tight',
      weight: 760,
      tracking: -0.04,
      size: 16,
      scale: 1.85,
    },
    light: {
      ground: '#F2F2EF',
      surface: '#FAFAF8',
      inner: '#E8E8E4',
      ink: '#0B0B0A',
      ink2: '#30302D',
      muted: '#5A5A55',
      line: '#0B0B0A',
    },
    dark: {
      ground: '#0E0E0D',
      surface: '#161615',
      inner: '#1E1E1C',
      ink: '#F5F5F2',
      ink2: '#CDCDC8',
      muted: '#A0A09A',
      line: '#F5F5F2',
    },
    radius: 0,
    border: 0,
    shadow: 'none',
    texture: 'none',
    hero: 'left',
    cards: 'rule',
    header: 'bar',
    footer: 'rule',
    code: 'outline',
    callout: 'outline',
    motion: 'snap',
    tints: 'neutral',
  },
  {
    id: 'brutalist',
    name: 'Bold brutalist',
    group: 'Structured',
    summary:
      'Thick borders, hard offset shadows, square corners and a hero filled with your color.',
    keywords: ['brutalist', 'bold', 'borders', 'raw', 'neo brutalism', 'hard shadow', 'loud'],
    layout: 'hub',
    scheme: 'light',
    type: {
      headline: 'Space Grotesk',
      body: 'Space Grotesk',
      mono: 'JetBrains Mono',
      weight: 700,
      tracking: -0.03,
      size: 16,
      scale: 1.7,
    },
    light: {
      ground: '#F4F1EA',
      surface: '#FFFFFF',
      inner: '#ECE8DE',
      ink: '#0A0A0A',
      ink2: '#262626',
      muted: '#4D4D4D',
      line: '#0A0A0A',
    },
    dark: {
      ground: '#101010',
      surface: '#181818',
      inner: '#202020',
      ink: '#F7F7F2',
      ink2: '#D7D7D0',
      muted: '#ABABA3',
      line: '#F7F7F2',
    },
    radius: 0,
    border: 3,
    shadow: 'hard',
    texture: 'none',
    hero: 'block',
    cards: 'hard',
    header: 'bar',
    footer: 'ink',
    code: 'outline',
    callout: 'stamp',
    motion: 'press',
    tints: 'brand',
  },
  {
    id: 'mono',
    name: 'Minimal mono',
    group: 'Structured',
    summary:
      'One monospaced face, ink on white, with your color kept for links and the page you are on.',
    keywords: [
      'mono',
      'monospace',
      'minimal',
      'plain text',
      'quiet',
      'typewriter',
      'black and white',
    ],
    layout: 'docs',
    scheme: 'light',
    type: {
      headline: 'JetBrains Mono',
      body: 'JetBrains Mono',
      mono: 'JetBrains Mono',
      weight: 700,
      tracking: -0.02,
      size: 15,
      scale: 1.2,
    },
    light: {
      ground: '#FFFFFF',
      surface: '#FFFFFF',
      inner: '#F5F5F4',
      ink: '#111111',
      ink2: '#333333',
      muted: '#5F5F5F',
      line: '#DEDEDE',
    },
    dark: {
      ground: '#0B0B0B',
      surface: '#0B0B0B',
      inner: '#171717',
      ink: '#F2F2F2',
      ink2: '#CFCFCF',
      muted: '#A2A2A2',
      line: '#2A2A2A',
    },
    radius: 0,
    border: 1,
    shadow: 'none',
    texture: 'none',
    hero: 'left',
    cards: 'rule',
    header: 'bar',
    footer: 'plain',
    code: 'outline',
    callout: 'mono',
    motion: 'snap',
    tints: 'neutral',
  },
  {
    id: 'enterprise',
    name: 'Enterprise calm',
    group: 'Structured',
    summary:
      'Quiet slate surfaces, crisp borders and dense, readable type for large documentation sets.',
    keywords: ['enterprise', 'corporate', 'calm', 'b2b', 'saas', 'admin', 'professional', 'slate'],
    layout: 'docs',
    scheme: 'light',
    type: {
      headline: 'IBM Plex Sans',
      body: 'IBM Plex Sans',
      mono: 'JetBrains Mono',
      weight: 600,
      tracking: -0.015,
      size: 15.5,
      scale: 1.15,
    },
    light: SLATE,
    dark: SLATE_NIGHT,
    radius: 8,
    border: 1,
    shadow: 'soft',
    texture: 'none',
    hero: 'tint',
    cards: 'outline',
    header: 'bar',
    footer: 'rule',
    code: 'paper',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },
  {
    id: 'ledger',
    name: 'Ledger',
    group: 'Structured',
    summary:
      'Collections as a tidy table with counts in tabular figures, for finance and admin products.',
    keywords: ['ledger', 'finance', 'fintech', 'table', 'accounting', 'banking', 'tabular'],
    layout: 'classic',
    scheme: 'light',
    type: {
      headline: 'IBM Plex Sans',
      body: 'IBM Plex Sans',
      mono: 'JetBrains Mono',
      weight: 560,
      tracking: -0.02,
      size: 15.5,
      scale: 1.4,
    },
    light: {
      ground: '#F6F7F4',
      surface: '#FFFFFF',
      inner: '#EEF0EB',
      ink: '#10170F',
      ink2: '#384036',
      muted: '#5C6559',
      line: '#D9DED5',
    },
    dark: {
      ground: '#0E120E',
      surface: '#151A15',
      inner: '#1C221C',
      ink: '#EEF2EC',
      ink2: '#C4CCC1',
      muted: '#97A193',
      line: '#283027',
    },
    radius: 6,
    border: 1,
    shadow: 'none',
    texture: 'none',
    hero: 'left',
    cards: 'table',
    header: 'bar',
    footer: 'rule',
    code: 'paper',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },

  /* --------------------------------------------------------- developer */
  {
    id: 'terminal',
    name: 'Terminal',
    group: 'Developer',
    summary: 'Dark first and monospaced, with a command-line search and code that feels at home.',
    keywords: [
      'terminal',
      'cli',
      'command line',
      'developer',
      'dark',
      'hacker',
      'shell',
      'console',
    ],
    layout: 'api',
    scheme: 'dark',
    type: {
      headline: 'JetBrains Mono',
      body: 'JetBrains Mono',
      mono: 'JetBrains Mono',
      weight: 700,
      tracking: -0.025,
      size: 14.5,
      scale: 1.15,
    },
    light: {
      ground: '#F6F5F0',
      surface: '#FFFFFC',
      inner: '#ECEBE4',
      ink: '#151512',
      ink2: '#383833',
      muted: '#5E5E56',
      line: '#D8D7CE',
    },
    dark: {
      ground: '#0F100E',
      surface: '#151613',
      inner: '#1B1C19',
      ink: '#E9E8E1',
      ink2: '#C2C1B8',
      muted: '#93928A',
      line: '#2A2B26',
    },
    radius: 4,
    border: 1,
    shadow: 'none',
    texture: 'scan',
    hero: 'prompt',
    cards: 'outline',
    header: 'ink',
    footer: 'plain',
    code: 'terminal',
    callout: 'mono',
    motion: 'snap',
    tints: 'neutral',
  },
  {
    id: 'api-split',
    name: 'API-first split pane',
    group: 'Developer',
    summary:
      'Prose on the left and a dark code pane running the full height of every reference page.',
    keywords: ['api', 'reference', 'split', 'code', 'sdk', 'endpoints', 'stripe like', 'developer'],
    layout: 'api',
    scheme: 'light',
    type: {
      headline: 'Inter Tight',
      body: 'Inter Tight',
      mono: 'JetBrains Mono',
      weight: 650,
      tracking: -0.025,
      size: 15.5,
      scale: 1.2,
    },
    light: {
      ground: '#FAFAFB',
      surface: '#FFFFFF',
      inner: '#F1F1F4',
      ink: '#101014',
      ink2: '#3B3B45',
      muted: '#5F5F6B',
      line: '#E2E2E8',
    },
    dark: {
      ground: '#0E0E12',
      surface: '#15151A',
      inner: '#1C1C22',
      ink: '#F0F0F4',
      ink2: '#C6C6CF',
      muted: '#9898A3',
      line: '#2A2A32',
    },
    radius: 10,
    border: 1,
    shadow: 'none',
    texture: 'none',
    hero: 'split',
    cards: 'outline',
    header: 'bar',
    footer: 'plain',
    code: 'dark',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },
  {
    id: 'docs-portal',
    name: 'Docs portal',
    group: 'Developer',
    summary:
      'A product docs portal: the latest version beside the name, a section sidebar and a calm reading column.',
    keywords: ['docs', 'portal', 'versions', 'documentation', 'product docs', 'release', 'sidebar'],
    layout: 'docs',
    scheme: 'light',
    type: {
      headline: 'Manrope',
      body: 'Manrope',
      mono: 'JetBrains Mono',
      weight: 760,
      tracking: -0.025,
      size: 15.5,
      scale: 1.15,
    },
    light: {
      ground: '#FFFFFF',
      surface: '#FFFFFF',
      inner: '#F5F6F8',
      ink: '#0F1115',
      ink2: '#3B4049',
      muted: '#5E6470',
      line: '#E6E8EC',
    },
    dark: SLATE_NIGHT,
    radius: 10,
    border: 1,
    shadow: 'none',
    texture: 'none',
    hero: 'centered',
    cards: 'outline',
    header: 'bar',
    footer: 'rule',
    code: 'dark',
    callout: 'tint',
    motion: 'calm',
    tints: 'brand',
    versionChip: true,
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    group: 'Developer',
    summary:
      'A faint drafting grid, technical labels and precise type for hardware and engineering docs.',
    keywords: ['blueprint', 'grid', 'technical', 'engineering', 'hardware', 'drafting', 'iot'],
    layout: 'docs',
    scheme: 'light',
    type: {
      headline: 'Space Grotesk',
      body: 'IBM Plex Sans',
      mono: 'JetBrains Mono',
      weight: 640,
      tracking: -0.02,
      size: 15.5,
      scale: 1.3,
    },
    light: {
      ground: '#F4F6F8',
      surface: '#FCFDFE',
      inner: '#E9EDF1',
      ink: '#0E1824',
      ink2: '#33404F',
      muted: '#556373',
      line: '#CBD3DC',
    },
    dark: {
      ground: '#0C1219',
      surface: '#121A23',
      inner: '#18212C',
      ink: '#E8EEF4',
      ink2: '#BFCAD6',
      muted: '#93A0AE',
      line: '#26323F',
    },
    radius: 2,
    border: 1,
    shadow: 'none',
    texture: 'grid',
    hero: 'left',
    cards: 'outline',
    header: 'bar',
    footer: 'rule',
    code: 'outline',
    callout: 'outline',
    motion: 'snap',
    tints: 'neutral',
  },
  {
    id: 'night',
    name: 'Night',
    group: 'Developer',
    summary:
      'Dark first and easy on the eyes: deep ink grounds, soft contrast and no neon anywhere.',
    keywords: ['night', 'dark', 'dark mode', 'calm', 'low light', 'muted', 'developer'],
    layout: 'docs',
    scheme: 'dark',
    type: {
      headline: 'Bricolage Grotesque',
      body: 'Manrope',
      mono: 'JetBrains Mono',
      weight: 620,
      tracking: -0.02,
      size: 15.5,
      scale: 1.25,
    },
    light: {
      ground: '#F3F3F6',
      surface: '#FFFFFF',
      inner: '#EAEAF0',
      ink: '#14141C',
      ink2: '#3E3E4C',
      muted: '#60606F',
      line: '#DEDEE6',
    },
    dark: {
      ground: '#101118',
      surface: '#171822',
      inner: '#1D1F2A',
      ink: '#E7E7EE',
      ink2: '#BDBECB',
      muted: '#9293A3',
      line: '#272936',
    },
    radius: 16,
    border: 1,
    shadow: 'none',
    texture: 'grain',
    hero: 'tint',
    cards: 'surface',
    header: 'clear',
    footer: 'plain',
    code: 'dark',
    callout: 'tint',
    motion: 'calm',
    tints: 'brand',
  },

  /* --------------------------------------------------- product updates */
  {
    id: 'launch',
    name: 'Launch',
    group: 'Product updates',
    summary:
      'Changelog-led for a startup that ships: the newest release first, then a dated timeline.',
    keywords: [
      'changelog',
      'startup',
      'launch',
      'releases',
      'shipping',
      'whats new',
      'product updates',
    ],
    layout: 'changelog',
    scheme: 'light',
    type: {
      headline: 'Space Grotesk',
      body: 'Manrope',
      mono: 'JetBrains Mono',
      weight: 700,
      tracking: -0.035,
      size: 16,
      scale: 1.6,
    },
    light: {
      ground: '#F7F7F4',
      surface: '#FFFFFF',
      inner: '#EFEFEA',
      ink: '#0F0F0D',
      ink2: '#3A3A35',
      muted: '#5E5E57',
      line: '#E0E0DA',
    },
    dark: COOL_BLACK,
    radius: 14,
    border: 1,
    shadow: 'soft',
    texture: 'dots',
    hero: 'left',
    cards: 'surface',
    header: 'float',
    footer: 'plain',
    code: 'dark',
    callout: 'tint',
    motion: 'lift',
    tints: 'brand',
  },
  {
    id: 'bulletin',
    name: 'Bulletin',
    group: 'Product updates',
    summary:
      'Release notes set like a newsletter: serif headlines, dated issues and a quiet reading column.',
    keywords: [
      'bulletin',
      'newsletter',
      'release notes',
      'changelog',
      'serif',
      'updates',
      'issues',
    ],
    layout: 'changelog',
    scheme: 'light',
    type: {
      headline: 'Newsreader',
      body: 'Archivo',
      mono: 'JetBrains Mono',
      weight: 500,
      tracking: -0.02,
      size: 16,
      scale: 1.55,
    },
    light: PAPER_WHITE,
    dark: CHARCOAL,
    radius: 0,
    border: 1,
    shadow: 'none',
    texture: 'paper',
    hero: 'masthead',
    cards: 'rule',
    header: 'masthead',
    footer: 'colophon',
    code: 'paper',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },

  /* ---------------------------------------------------------- friendly */
  {
    id: 'playful',
    name: 'Playful rounded',
    group: 'Friendly',
    summary:
      'Round, chunky and warm: big soft tiles, friendly type and a little give when you press.',
    keywords: [
      'playful',
      'rounded',
      'friendly',
      'fun',
      'kids',
      'consumer',
      'soft',
      'colourful',
      'colorful',
    ],
    layout: 'hub',
    scheme: 'light',
    type: {
      headline: 'Nunito',
      body: 'Nunito',
      weight: 880,
      tracking: -0.02,
      size: 16.5,
      scale: 1.55,
    },
    light: {
      ground: '#F7F4FA',
      surface: '#FFFFFF',
      inner: '#EFEAF5',
      ink: '#1C1530',
      ink2: '#433A59',
      muted: '#635A79',
      line: '#E5DDEF',
    },
    dark: {
      ground: '#15121C',
      surface: '#1D1926',
      inner: '#252030',
      ink: '#F1EDF8',
      ink2: '#CCC4DB',
      muted: '#A39BB4',
      line: '#312B3D',
    },
    radius: 28,
    border: 0,
    shadow: 'soft',
    texture: 'none',
    hero: 'tint',
    cards: 'tile',
    header: 'float',
    footer: 'plain',
    code: 'paper',
    callout: 'tint',
    motion: 'lift',
    tints: 'pastel',
  },
  {
    id: 'community',
    name: 'Community',
    group: 'Friendly',
    summary: 'People first: a welcoming hero, a clear way to ask, popular answers and what is new.',
    keywords: ['community', 'forum', 'people', 'social', 'ask', 'members', 'welcoming'],
    layout: 'hub',
    scheme: 'light',
    type: {
      headline: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
      weight: 720,
      tracking: -0.03,
      size: 16,
      scale: 1.5,
    },
    light: {
      ground: '#F6F5F1',
      surface: '#FFFFFF',
      inner: '#EEEDE7',
      ink: '#17160F',
      ink2: '#413F35',
      muted: '#635F53',
      line: '#E2E0D7',
    },
    dark: WARM_NIGHT,
    radius: 18,
    border: 1,
    shadow: 'soft',
    texture: 'grain',
    hero: 'split',
    cards: 'surface',
    header: 'bar',
    footer: 'ink',
    code: 'dark',
    callout: 'tint',
    motion: 'lift',
    tints: 'pastel',
  },
  {
    id: 'concierge',
    name: 'Concierge',
    group: 'Friendly',
    summary:
      'A calm, hospitable serif welcome, problems answered in plain words and a person close by.',
    keywords: [
      'concierge',
      'hospitality',
      'calm',
      'serif',
      'service',
      'travel',
      'premium',
      'luxury',
    ],
    layout: 'troubleshooting',
    scheme: 'light',
    type: {
      headline: 'Newsreader',
      body: 'Manrope',
      weight: 400,
      tracking: -0.025,
      size: 16,
      scale: 1.6,
    },
    light: {
      ground: '#F7F4EF',
      surface: '#FFFFFF',
      inner: '#EFEAE2',
      ink: '#1C1915',
      ink2: '#47413A',
      muted: '#686157',
      line: '#E4DDD2',
    },
    dark: WARM_NIGHT,
    radius: 14,
    border: 1,
    shadow: 'soft',
    texture: 'grain',
    hero: 'centered',
    cards: 'soft',
    header: 'clear',
    footer: 'plain',
    code: 'paper',
    callout: 'tint',
    motion: 'calm',
    tints: 'brand',
  },

  /* ------------------------------------------------------------ guides */
  {
    id: 'academy',
    name: 'Academy',
    group: 'Guides',
    summary: 'For courses and onboarding: large serif chapter numerals and progress you can see.',
    keywords: ['academy', 'course', 'learning', 'onboarding', 'lessons', 'training', 'school'],
    layout: 'guide',
    scheme: 'light',
    type: {
      headline: 'Fraunces',
      body: 'Manrope',
      mono: 'JetBrains Mono',
      weight: 640,
      tracking: -0.025,
      size: 16.5,
      scale: 1.45,
    },
    light: {
      ground: '#F5F4F0',
      surface: '#FFFFFF',
      inner: '#ECEAE3',
      ink: '#16140F',
      ink2: '#403D35',
      muted: '#625E54',
      line: '#E1DED5',
    },
    dark: WARM_NIGHT,
    radius: 18,
    border: 1,
    shadow: 'soft',
    texture: 'none',
    hero: 'centered',
    cards: 'surface',
    header: 'bar',
    footer: 'plain',
    code: 'dark',
    callout: 'tint',
    motion: 'lift',
    tints: 'brand',
  },
  {
    id: 'field-guide',
    name: 'Field guide',
    group: 'Guides',
    summary:
      'Condensed headings, numbered plates and a sturdy serif reading column for setup guides.',
    keywords: ['field guide', 'manual', 'handbook', 'setup', 'how to', 'outdoor', 'condensed'],
    layout: 'guide',
    scheme: 'light',
    type: {
      headline: 'Archivo',
      body: 'Newsreader',
      mono: 'JetBrains Mono',
      weight: 760,
      tracking: -0.01,
      stretch: 74,
      size: 17,
      scale: 1.7,
    },
    light: NEWSPRINT,
    dark: INKPRINT,
    radius: 0,
    border: 1,
    shadow: 'none',
    texture: 'paper',
    hero: 'left',
    cards: 'rule',
    header: 'bar',
    footer: 'colophon',
    code: 'paper',
    callout: 'outline',
    motion: 'calm',
    tints: 'neutral',
  },
  {
    id: 'workshop',
    name: 'Workshop',
    group: 'Guides',
    summary:
      'Industrial labels, dashed cut lines and condensed type for repairs and hardware fixes.',
    keywords: [
      'workshop',
      'industrial',
      'repair',
      'hardware',
      'fix',
      'troubleshooting',
      'tools',
      'labels',
    ],
    layout: 'troubleshooting',
    scheme: 'light',
    type: {
      headline: 'Archivo',
      body: 'IBM Plex Sans',
      mono: 'JetBrains Mono',
      weight: 760,
      tracking: -0.01,
      stretch: 82,
      size: 15.5,
      scale: 1.6,
    },
    light: {
      ground: '#EFEFEC',
      surface: '#FAFAF7',
      inner: '#E4E4DF',
      ink: '#111110',
      ink2: '#353532',
      muted: '#5A5A55',
      line: '#B9B9B2',
    },
    dark: {
      ground: '#111211',
      surface: '#181918',
      inner: '#20211F',
      ink: '#EEEFEB',
      ink2: '#C8C9C3',
      muted: '#9C9D97',
      line: '#41423E',
    },
    radius: 2,
    border: 2,
    shadow: 'none',
    texture: 'none',
    hero: 'left',
    cards: 'outline',
    header: 'ink',
    footer: 'rule',
    code: 'outline',
    callout: 'stamp',
    motion: 'snap',
    tints: 'neutral',
  },
];

export type HelpCenterThemeId = string;

/** A theme by id; null for none (the layout's own look) or an id that is no longer offered. */
export function findHelpCenterTheme(id: string | null | undefined): HelpCenterThemeSpec | null {
  if (!id) return null;
  return HELP_CENTER_THEMES.find((theme) => theme.id === id) ?? null;
}
