/**
 * Where a new engagement starts: the template library in core
 * (`ENGAGE_TEMPLATES`, engage/templates.ts there), one or more per kind,
 * each a complete definition that saves as it is and reads well in the
 * preview. Selectors in the tour and hotspot templates are placeholders; the
 * editor points out that they need to match the app.
 */

import {
  ENGAGE_TEMPLATES,
  type EngagementKind,
  type EngageTemplate,
  engageStartingPoint,
} from '@helpwell/core/repos';

export type Template = EngageTemplate;

export const TEMPLATES: readonly Template[] = ENGAGE_TEMPLATES;

export const KIND_LABELS: Record<EngagementKind, string> = {
  modal: 'Modal',
  banner: 'Banner',
  hotspot: 'Hotspot',
  tour: 'Tour',
  survey: 'Survey',
};

export const KIND_HINTS: Record<EngagementKind, string> = {
  modal: 'A card over the page. One slide, or several as a carousel.',
  banner: 'A strip across the top or bottom of the page.',
  hotspot: 'A pulsing dot on one element, with a tooltip.',
  tour: 'Steps that point at parts of your app, across pages.',
  survey: 'NPS, CSAT, stars, choices or free text, with branching.',
};

/** A template (or a blank of a kind, `blank-<kind>`) as a definition, with an id. */
export function startingPoint(key: string): Record<string, unknown> | null {
  const base = key.startsWith('blank-') ? key.replace(/^blank-/, '') : key;
  return engageStartingPoint(key, newId(base));
}

/** `nps-k3f9`: readable, and unlikely to collide with one that exists. */
function newId(base: string): string {
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}
