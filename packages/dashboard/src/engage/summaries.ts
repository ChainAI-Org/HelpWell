/**
 * The editor's steps in words: one plain sentence each for what it says, who
 * sees it, when it shows, how often and its goal, so an engagement can be
 * read without opening a single control.
 *
 * The same sentences come back with every preview draft, so they follow the
 * controls as they change.
 */

import { type Engagement, isEventCondition, isGroup } from '@helpwell/core/repos';
import { formatDate } from '../components.js';
import { itemTitle } from './content.js';

export interface Summaries {
  /** What it says: how much of it there is, how it sits, and its first words. */
  content: string;
  audience: string;
  /** The trigger alone, lower case, to go inside another sentence. */
  trigger: string;
  /** The dates it runs between, as a sentence; empty when it has none. */
  dates: string;
  /** When it shows: the trigger, then its dates. */
  when: string;
  frequency: string;
  goal: string;
  /** Where and when together, for the line under the preview. */
  moment: string;
}

const AUDIENCE: Record<Engagement['targeting']['audience'], string> = {
  all: 'Everyone',
  identified: 'Signed-in people',
  anonymous: 'Anonymous visitors',
};

export function summaries(
  e: Engagement,
  options: { segmentName?: string | null; locale?: string; timeZone?: string } = {},
): Summaries {
  const where = pagesText(e);
  const trigger = triggerText(e);
  const dates = datesText(e, options);
  return {
    content: contentText(e),
    audience: audienceText(e, where, options.segmentName ?? null),
    trigger,
    dates,
    when: `${capitalise(trigger)}.${dates ? ` ${dates}` : ''}`,
    frequency: frequencyText(e),
    goal: goalText(e),
    moment: `${capitalise(trigger)}, ${where}`,
  };
}

/** `lead: “its first words”.`, or the lead alone when nothing is written yet. */
function withWords(lead: string, words: string): string {
  if (!words) return `${lead}.`;
  return `${lead}: “${words}”${/[.!?…]$/.test(words) ? '' : '.'}`;
}

const count = (n: number, one: string, many: string, none: string) =>
  n === 0 ? none : n === 1 ? `One ${one}` : `${n} ${many}`;

function contentText(e: Engagement): string {
  switch (e.kind) {
    case 'modal': {
      // A form's rules are worded through a modal stand-in that has no slides.
      const slides = e.modal?.slides ?? [];
      const layout = { top: 'media on top', side: 'side by side', background: 'full-bleed' }[
        e.modal?.mediaPosition ?? 'top'
      ];
      return withWords(
        `${count(slides.length, 'slide', 'slides', 'No slides yet')}, ${layout}`,
        itemTitle(slides[0]?.blocks ?? [], ''),
      );
    }
    case 'banner':
      return withWords(
        `${e.banner.position === 'bottom' ? 'Bottom' : 'Top'} of the page, ${e.banner.style === 'floating' ? 'floating over it' : 'inline'}`,
        itemTitle(e.banner.blocks, ''),
      );
    case 'hotspot':
      return withWords(
        e.hotspot.target
          ? `A beacon on ${e.hotspot.target}`
          : 'A beacon with no element chosen yet',
        itemTitle(e.hotspot.blocks, ''),
      );
    case 'tour':
      return withWords(
        count(e.tour.steps.length, 'step', 'steps', 'No steps yet'),
        itemTitle(e.tour.steps[0]?.blocks ?? [], ''),
      );
    case 'survey': {
      const prompt = e.survey.questions[0]?.prompt.trim() ?? '';
      return withWords(
        count(e.survey.questions.length, 'question', 'questions', 'No questions yet'),
        prompt.length > 60 ? `${prompt.slice(0, 57)}…` : prompt,
      );
    }
  }
}

function audienceText(e: Engagement, where: string, segmentName: string | null): string {
  const t = e.targeting;
  const parts = [AUDIENCE[t.audience]];
  if (t.segmentId)
    parts.push(`in ${segmentName ? `“${segmentName}”` : 'a segment that no longer exists'}`);
  if (t.conditions) {
    const leaves = countLeaves(t.conditions);
    parts.push(`matching ${leaves === 1 ? 'one condition' : `${leaves} conditions`}`);
  }
  // "Everyone on /pricing", but "Everyone, on every page".
  let text = `${parts.join(' ')}${where.startsWith('on every page') ? ',' : ''} ${where}`;
  if (t.devices.length === 1) text += `, on ${t.devices[0] === 'mobile' ? 'phones' : 'desktop'}`;
  if (t.devices.length === 0) text += ', on no device';
  if (t.referrer.include.length > 0) text += `, from ${list(t.referrer.include)}`;
  const campaigns = [...t.utm.source, ...t.utm.campaign];
  if (campaigns.length > 0) text += `, from ${list(campaigns)}`;
  if (t.languages.length > 0) text += `, in ${list(t.languages)}`;
  return `${text}.`;
}

function pagesText(e: Engagement): string {
  const { include, exclude } = e.targeting.pages;
  const everywhere = include.length === 0 || include.includes('**');
  const text = everywhere ? 'on every page' : `on ${list(include)}`;
  return exclude.length > 0 ? `${text} except ${list(exclude)}` : text;
}

/** Each trigger in words, "or" between them: whichever happens first. */
function triggerText(e: Engagement): string {
  const said = e.triggers.map(oneTrigger);
  return said.length > 2 ? `${said.slice(0, -1).join(', ')} or ${said.at(-1)}` : said.join(', or ');
}

function oneTrigger(t: Engagement['triggers'][number]): string {
  switch (t.type) {
    case 'load':
      return 'as the page loads';
    case 'delay':
      return `${seconds(t.seconds)} after the page loads`;
    case 'scroll':
      return `at ${t.percent}% scroll`;
    case 'exit':
      return 'when they go to leave, on desktop';
    case 'time_on_page':
      return `after ${seconds(t.seconds)} on the page`;
    case 'inactivity':
      return `after ${seconds(t.seconds)} with nothing done`;
    case 'click':
      return t.selector
        ? `when ${t.selector} is clicked`
        : 'when an element is clicked (not set yet)';
    case 'event':
      return t.name
        ? `when your app tracks ${t.name}`
        : 'when your app tracks an event (not named yet)';
    case 'manual':
      return 'only when your code shows it';
  }
}

/** The dates it runs between, which belong with when it shows. */
function datesText(e: Engagement, options: { locale?: string; timeZone?: string }): string {
  const date = (iso: string) => formatDate(iso, options);
  const { start, end } = e.schedule;
  if (start && end) return `Runs ${date(start)} to ${date(end)}.`;
  if (start) return `Starts ${date(start)}.`;
  if (end) return `Stops ${date(end)}.`;
  return '';
}

function frequencyText(e: Engagement): string {
  const f = e.frequency;
  let text =
    f === 'once'
      ? 'Once per person'
      : f === 'always'
        ? 'Every time the rules match'
        : `Again every ${f.everyDays} ${f.everyDays === 1 ? 'day' : 'days'}`;
  text += '. Stops once they close or finish it.';
  // Said only when it is set: most engagements leave the order alone.
  if (e.priority > 0) text += ` Priority ${e.priority}: it goes ahead of lower ones.`;
  return text;
}

function goalText(e: Engagement): string {
  switch (e.kind) {
    case 'tour':
      return 'Finished the tour.';
    case 'survey':
      return 'Finished the survey. Partial answers are saved too.';
    case 'hotspot':
      return 'Opened the beacon, or clicked a button in it.';
    default:
      return 'Clicked its button.';
  }
}

function countLeaves(node: unknown): number {
  if (!node || typeof node !== 'object') return 0;
  const group = node as { all?: unknown[]; any?: unknown[] };
  if (isGroup(node as never)) {
    return [...(group.all ?? []), ...(group.any ?? [])].reduce<number>(
      (sum, child) => sum + countLeaves(child),
      0,
    );
  }
  return isEventCondition(node as never) || 'field' in (node as object) ? 1 : 0;
}

function list(items: readonly string[]): string {
  const shown = items.slice(0, 3);
  const more = items.length - shown.length;
  return `${shown.join(', ')}${more > 0 ? ` and ${more} more` : ''}`;
}

function seconds(value: number): string {
  if (value % 60 === 0 && value >= 60) {
    const minutes = value / 60;
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  }
  return `${value} ${value === 1 ? 'second' : 'seconds'}`;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
