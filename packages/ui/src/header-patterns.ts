/**
 * The widget's header patterns: drawn in white over the accent colour, so one
 * definition serves the widget's header and the dashboard's picker, and the
 * picker shows exactly what the header will.
 *
 * Gradients for the simple ones; noise, confetti, contours and zigzag are
 * small SVG tiles. A host page whose Content-Security-Policy refuses `data:` images
 * shows those as a plain header, which is the right way for a decoration to fail.
 */

export type HeaderPattern =
  | 'none'
  | 'waves'
  | 'dots'
  | 'grid'
  | 'diagonal'
  | 'noise'
  | 'confetti'
  | 'contours'
  | 'zigzag'
  | 'image';

export const HEADER_PATTERNS: { value: HeaderPattern; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'dots', label: 'Dots' },
  { value: 'waves', label: 'Waves' },
  { value: 'grid', label: 'Grid' },
  { value: 'diagonal', label: 'Diagonal' },
  { value: 'noise', label: 'Grain' },
  { value: 'confetti', label: 'Confetti' },
  { value: 'contours', label: 'Contours' },
  { value: 'zigzag', label: 'Zigzag' },
  { value: 'image', label: 'Your image' },
];

export interface PatternFill {
  /** A CSS `background-image` value. */
  image: string;
  /** A CSS `background-size` value. */
  size: string;
}

const svgUrl = (body: string, size: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>${body}</svg>`,
  )}")`;

const FILLS: Record<Exclude<HeaderPattern, 'none' | 'image'>, PatternFill> = {
  dots: {
    image: 'radial-gradient(circle at 1.5px 1.5px, rgba(255,255,255,.55) 1.2px, transparent 1.6px)',
    size: '14px 14px',
  },
  waves: {
    image:
      'radial-gradient(circle at 50% 100%, transparent 8px, rgba(255,255,255,.4) 8.5px, rgba(255,255,255,.4) 9.8px, transparent 10.3px), radial-gradient(circle at 0 0, transparent 8px, rgba(255,255,255,.4) 8.5px, rgba(255,255,255,.4) 9.8px, transparent 10.3px), radial-gradient(circle at 100% 0, transparent 8px, rgba(255,255,255,.4) 8.5px, rgba(255,255,255,.4) 9.8px, transparent 10.3px)',
    size: '24px 12px',
  },
  grid: {
    image:
      'linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)',
    size: '18px 18px',
  },
  diagonal: {
    image:
      'repeating-linear-gradient(135deg, rgba(255,255,255,.32) 0 1.5px, transparent 1.5px 10px)',
    size: 'auto',
  },
  noise: {
    image: svgUrl(
      "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.1 -.35'/></filter><rect width='100%' height='100%' filter='url(#n)'/>",
      140,
    ),
    size: '140px 140px',
  },
  confetti: {
    image: svgUrl(
      "<g fill='#fff'><rect x='8' y='10' width='7' height='3' rx='1.5' transform='rotate(28 11 11)' opacity='.75'/><circle cx='46' cy='14' r='2.2' opacity='.6'/><rect x='62' y='34' width='8' height='3' rx='1.5' transform='rotate(-35 66 35)' opacity='.7'/><circle cx='22' cy='44' r='1.7' opacity='.8'/><rect x='36' y='56' width='6' height='3' rx='1.5' transform='rotate(62 39 57)' opacity='.55'/><circle cx='70' cy='66' r='2.6' opacity='.45'/><rect x='4' y='66' width='7' height='3' rx='1.5' transform='rotate(-14 7 67)' opacity='.6'/><circle cx='54' cy='40' r='1.3' opacity='.9'/></g>",
      80,
    ),
    size: '80px 80px',
  },
  contours: {
    image: svgUrl(
      "<g fill='none' stroke='#fff' stroke-width='1.1' opacity='.42'><path d='M-10 30c20-14 34 10 54-2s30-24 56-8'/><path d='M-10 46c22-12 36 12 56 0s32-22 54-6'/><path d='M-10 62c20-10 38 14 58 2s30-20 52-4'/><path d='M-10 14c18-12 36 8 56-4s32-22 54-8'/><path d='M-10 78c22-8 36 12 56 2s32-18 54-4'/></g>",
      90,
    ),
    size: '90px 90px',
  },
  zigzag: {
    image: svgUrl(
      "<path d='M0 11l7-7 7 7 7-7 7 7M0 25l7-7 7 7 7-7 7 7' fill='none' stroke='#fff' stroke-width='1.4' stroke-linejoin='round' opacity='.45'/>",
      28,
    ),
    size: '28px 28px',
  },
};

/** The fill for a pattern, or null for none, an image, or a name this version does not know. */
export function headerPatternFill(pattern: string): PatternFill | null {
  return Object.hasOwn(FILLS, pattern) ? FILLS[pattern as keyof typeof FILLS] : null;
}
