/**
 * The seam a hosted service plugs human support into.
 *
 * Open source has no inbox, no queue, no email and no file storage. It has
 * this interface instead: a host that supplies one takes over human-mode
 * threads, and the optional members below switch on the matching widget
 * features. Without an extension every one of those features stays absent,
 * rather than half-working, and nothing here names a vendor.
 *
 * Every optional member is optional so an extension written against an
 * earlier version keeps compiling and keeps working.
 *
 * HelpWell never calls an extension directly: every call goes through the
 * fail-open wrapper in fail-open.ts, so an extension that throws or times out
 * costs the visitor nothing but the feature it provides. The AI keeps
 * answering. Only a real ownership refusal ("not your conversation") reaches
 * the visitor as an error. `createRemoteSupportExtension` (remote-extension.ts)
 * is an extension that speaks HTTP to any service implementing the protocol
 * in docs/support-extension.md.
 */

import type { z } from 'zod';
import type { AgentReply, ReplyInput } from '../agent/agent.js';
import type { ToolName } from '../agent/tools.js';
import type { Citation } from '../db/schema.js';
import type { triggerSchema } from '../engage/rules.js';
import type { chatBlockSchema } from '../engage/schema.js';
import type { FormSubmissionEvent } from '../forms/hook.js';

/** A file a visitor attached, as the extension stored it. */
export interface SupportAttachment {
  id: string;
  /** Where the widget loads it from: https, or a path on the API's own origin. */
  url: string;
  name: string;
  /** The sniffed media type, never the one the browser claimed. */
  type: string;
  /** Bytes. */
  size: number;
}

export interface SupportThreadMessage {
  id: string;
  role: 'customer' | 'agent' | 'human' | 'event';
  body: string;
  citations: Citation[];
  feedback: 'helpful' | 'not_helpful' | null;
  createdAt: string;
  authorName?: string | null;
  /** The teammate's photo on a person's reply (an https URL), when they have one. */
  authorAvatarUrl?: string | null;
  attachments?: SupportAttachment[];
  /**
   * Emoji reactions on the message, grouped by emoji. The visitor reacts to
   * a person's replies; the team reacts to the visitor's messages. Who on the
   * team reacted is the extension's to keep: the widget sees only counts.
   */
  reactions?: SupportReaction[];
}

/** One emoji on a message, as the widget shows it. */
export interface SupportReaction {
  emoji: string;
  count: number;
  /** The visitor is one of those who reacted with it. */
  mine: boolean;
}

export interface SupportThread {
  id: string;
  status: string;
  mode: 'ai' | 'human';
  messages: SupportThreadMessage[];
}

/**
 * What the widget shows while a person handles the thread. Polled, so keep
 * it cheap: the widget asks every few seconds while the panel is in use.
 */
export interface SupportPresence {
  /** A teammate is typing, and the name the visitor sees. */
  typing: { name: string } | null;
  /** The id of the newest visitor message a teammate has read. */
  seenUpTo?: string;
  /**
   * A line for the visitor, e.g. how and when they will hear back. With
   * `askEmail`, the widget also offers its email card to a visitor it has no
   * address for.
   */
  notice?: { text: string; askEmail?: boolean };
  /**
   * Ask the widget to send what the visitor has typed so far with `typing`,
   * so the team can read a message before it is sent. Only the chat box is
   * ever sent, never another field, and card numbers in it are blanked out.
   */
  typingPreview?: boolean;
  /**
   * A short sound the widget plays when a person's reply arrives, named as
   * in `@helpwell/ui`'s ALERT_SOUNDS (`pop`, `ding`...). Absent: silent.
   * Browsers only let it play once the visitor has clicked or typed.
   */
  replySound?: string;
}

/**
 * Who is looking at which page, for `proactive`. The widget asks when a page
 * loads, when a single-page app changes route, and every minute while the
 * page is visible.
 */
export interface ProactiveContext {
  /** HelpWell's contact for this browser, when it has one yet. */
  contactId: string | null;
  /**
   * A random id the widget keeps in this browser's storage, so a returning
   * visitor can be recognised before HelpWell has a contact for them. Always
   * set; never an IP address or anything derived from one.
   */
  anonymousId: string;
  /** The page's path and query, e.g. `/billing?tab=invoices`. */
  path: string;
  /** Signed in through the host app's identify token. */
  identified: boolean;
  /** The screen the widget measured, or null when it did not say. */
  device?: 'desktop' | 'mobile' | null;
  /** The other site the visit came from, or empty: kept from the page the visit landed on. */
  referrer?: string;
  /** UTM values from the landing page's address, lower-cased. Kept for the visit. */
  utm?: { source?: string; medium?: string; campaign?: string };
  /** The browser's language, a BCP 47 tag such as `en-GB`, or empty. */
  locale?: string;
}

/**
 * Who `recording` is asked about: the visit, as `proactive` is told it, plus
 * the host app's own version when its page said (`data-app-version`).
 */
export interface RecordingContext extends ProactiveContext {
  /** The host app's version, e.g. `2.4.1` or a commit, when the page set one. */
  appVersion?: string;
}

/**
 * Permission to record this visit, from the extension. The widget loads
 * `scriptUrl` once and hands it `endpoint` and `token`; the recorder sends
 * what it records straight to `endpoint`, never through HelpWell. HelpWell
 * itself records nothing and keeps nothing. The script must never record
 * password fields or card details.
 */
export interface RecordingGrant {
  /** https, or a path on the API's own origin. */
  scriptUrl: string;
  /** Where the recorder posts its batches: https, or a path on the API's own origin. */
  endpoint: string;
  /** Opaque to HelpWell: what lets `endpoint` accept this visit's batches. */
  token: string;
}

/** Who a proactive chat message is from, as the visitor sees it. */
export interface ProactiveSender {
  name: string;
  /** https only. Without one, the agent shows the product's mark and a teammate their initials. */
  avatarUrl?: string | null;
  /** The support agent, rather than a person on the team. */
  isAgent: boolean;
}

/**
 * One content block, in the engagement format (engage/schema.ts): text,
 * image, gif, video, buttons, divider. A button opens a link (`url`), the
 * chat, an article or one of the install's tours (`tour`, by the ids
 * `contentSync` lists), closes the bubble (`dismiss`), or sends `value`, or
 * its label, as the visitor's reply (`reply`, on a `replyable` message).
 */
export type ProactiveBlock = z.input<typeof chatBlockSchema>;

/** When something appears, in the engagement trigger format: load, delay, scroll, exit... */
export type ProactiveTrigger = z.input<typeof triggerSchema>;

/**
 * A chat message the extension wants a visitor to see: an incoming bubble by
 * the launcher, with an unread count. Replying to a `replyable` one starts a
 * conversation, which reaches `handleMessage` with `proactiveId` set.
 */
export interface ProactiveChatItem {
  kind: 'chat';
  /** Stable for this message: 1 to 64 letters, digits, `_`, `-`, `.` or `:`. */
  id: string;
  sender: ProactiveSender;
  blocks: ProactiveBlock[];
  replyable: boolean;
  /**
   * `bubble` (the default): by the launcher. `messenger`: the widget's panel
   * opens on a chat holding the message, unless the visitor already has the
   * panel open, when it waits there as a bubble instead. Shown that way once.
   */
  display?: 'bubble' | 'messenger';
  /**
   * When it appears, rather than as the page loads: a delay, scroll depth,
   * exit intent and the rest. With several, whichever happens first.
   */
  trigger?: ProactiveTrigger;
  triggers?: ProactiveTrigger[];
}

/**
 * A pop-up, banner, hotspot, tour or survey the extension decided on, in the
 * same definition format as `engage.engagements` in Settings. HelpWell
 * validates it, ignores its targeting and schedule (the extension already
 * chose this visitor), and shows it under the global engage cap.
 */
export interface ProactiveEngagementItem {
  kind: 'engagement';
  id: string;
  definition: Record<string, unknown>;
}

export type ProactiveItem = ProactiveChatItem | ProactiveEngagementItem;

/** What the visitor did with a proactive item. Each is reported once per item. */
export type ProactiveEvent = 'seen' | 'clicked' | 'dismissed';

export interface ProactiveEventContext {
  contactId: string | null;
  anonymousId: string;
}

/** The agent's tools by the names the model sees: `search_docs`, `collect_email`... */
export type AgentToolName = ToolName;

/**
 * How a service steers the AI, besides the playbook. Tools can only be
 * switched off: one the install's Settings switched off stays off whatever
 * this says. The instructions are added after the install's own. A name
 * replaces the agent's name from Settings wherever it is shown or said: the
 * widget, the help centre's "Ask" button and the agent's own instructions.
 */
export interface AgentOverrides {
  tools?: Partial<Record<AgentToolName, boolean>>;
  instructions?: string;
  name?: string;
}

/**
 * What this install can show that a proactive item may start by id: its own
 * tours and surveys from Settings. A button with action `tour` names one.
 */
export interface EngageCatalog {
  tours: { id: string; name: string; enabled: boolean }[];
  surveys: { id: string; name: string; enabled: boolean }[];
}

/**
 * What this install has published, for a service that writes about it (a
 * newsletter, a digest). Pushed by HelpWell, because the service cannot call
 * into the install. Only what the public help centre shows: published
 * articles in public collections, published changelog entries, the roadmap.
 * URLs are absolute when the help centre's address is known, else null.
 */
export interface ContentManifest {
  version: 1;
  generatedAt: string;
  /** Changes whenever anything below does, so an unchanged push can be skipped. */
  fingerprint: string;
  product: { name: string; helpCenterUrl: string | null };
  articles: {
    slug: string;
    title: string;
    description: string | null;
    collection: string;
    url: string | null;
    updatedAt: string;
    /** The first ~600 characters of the body, as plain text. */
    excerpt: string;
  }[];
  changelog: {
    id: string;
    version: string | null;
    title: string;
    date: string | null;
    url: string | null;
    summary: string;
  }[];
  roadmap: { id: string; title: string; status: string; votes: number; url: string | null }[];
  catalog: EngageCatalog;
}

/**
 * A question the team answered before, rewritten so it applies to anyone:
 * no names, addresses, account details or anything else about one person.
 */
export interface PastAnswer {
  question: string;
  answer: string;
  /**
   * How closely it matched the question, 0 to 1. An answer that used it
   * counts this toward its confidence score. Left out, 0.5.
   */
  strength?: number;
  /**
   * The host's own id for it, such as the conversation it came from. Kept
   * with the answer that used it, so a team reviewing the answer can open it.
   */
  id?: string;
}

/** Who is asking, so a host can leave out what they should not see. */
export interface PastAnswerContext {
  conversationId: string;
  contactId: string | null;
}

/** The most past answers the AI reads for one message, and their sizes. */
export const MAX_PAST_ANSWERS = 3;
export const MAX_PAST_QUESTION_CHARS = 500;
export const MAX_PAST_ANSWER_CHARS = 2000;

/** Past answers as the AI may read them: well formed, bounded and few. */
export function cleanPastAnswers(value: unknown): PastAnswer[] {
  if (!Array.isArray(value)) return [];
  const out: PastAnswer[] = [];
  for (const item of value) {
    if (out.length >= MAX_PAST_ANSWERS) break;
    if (!item || typeof item !== 'object') continue;
    const { question, answer } = item as Record<string, unknown>;
    if (typeof question !== 'string' || typeof answer !== 'string') continue;
    const q = question.replaceAll('\0', '').trim().slice(0, MAX_PAST_QUESTION_CHARS);
    const a = answer.replaceAll('\0', '').trim().slice(0, MAX_PAST_ANSWER_CHARS);
    const raw = (item as Record<string, unknown>).strength;
    const strength =
      typeof raw === 'number' && Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0.5;
    const id = (item as Record<string, unknown>).id;
    if (q && a)
      out.push({
        question: q,
        answer: a,
        strength,
        ...(typeof id === 'string' && id.trim() ? { id: id.trim().slice(0, 200) } : {}),
      });
  }
  return out;
}

/** Optional host extension. The open-source API has no inbox, queue or email dependency. */
export interface SupportExtension {
  afterReply(conversationId: string): Promise<void>;
  handleMessage(input: ReplyInput): Promise<AgentReply | null>;
  handoff(conversationId: string, contactId: string): Promise<void>;
  markSeen?(conversationId: string, contactId: string, messageIds: string[]): Promise<void>;
  thread(conversationId: string): Promise<SupportThread | null>;
  /**
   * Which of these conversations the team has closed. The widget's Messages
   * tab marks them closed, and Home stops offering them as one to continue,
   * so a new question starts a new conversation with the agent. The visitor
   * can still open a closed one and write in it.
   */
  closed?(conversationIds: string[]): Promise<string[]>;
  playbook?(): Promise<string>;

  /**
   * The visitor reacts to a person's reply with an emoji, or takes the
   * reaction back when they already reacted with it. HelpWell checks the
   * visitor owns the conversation and that `emoji` is a single emoji before
   * calling. Returns the message's reactions after the change. Implementing
   * it switches on reactions in the widget.
   */
  react?(
    conversationId: string,
    contactId: string,
    messageId: string,
    emoji: string,
  ): Promise<SupportReaction[]>;

  /**
   * Visitor attachments. Both members together switch on the paperclip,
   * drag-and-drop and paste in the widget. `types` are media types, and
   * `image/*` style wildcards work. HelpWell checks ownership, size and the
   * file's real type (from its bytes) before `upload` is called, and never
   * accepts HTML, SVG, XML or script whatever `types` says.
   */
  uploads?: { maxBytes: number; types: string[] };
  upload?(
    conversationId: string,
    contactId: string,
    file: { name: string; type: string; bytes: Uint8Array },
  ): Promise<SupportAttachment>;

  /**
   * The visitor started or stopped typing. The widget sends at most one call
   * every 3 seconds. With `typingPreview` on in `presence`, it sends up to four
   * a second instead, with `draft`: the unsent text in the chat box so far.
   */
  typing?(
    conversationId: string,
    contactId: string,
    isTyping: boolean,
    draft?: string,
  ): Promise<void>;
  presence?(conversationId: string): Promise<SupportPresence>;

  /**
   * The visitor opened a page, or left the one they had open. Already stored
   * (repos/page-views.ts, read back with `visitorPages`); this is so a host
   * showing the visitor beside a conversation can move it on live. Called in
   * the visitor's request, so keep it quick. Errors are ignored.
   */
  pageViewed?(
    contactId: string,
    page: { url: string; title: string | null; at: Date; left: boolean },
  ): Promise<void>;

  /**
   * The visitor left an email (and maybe a name) on this conversation through
   * the widget's email card. Already saved on the contact; this is so a host
   * that follows up by email knows it now can.
   */
  contactCaptured?(
    conversationId: string,
    contactId: string,
    details: { email: string; name: string | null },
  ): Promise<void>;

  /**
   * Messages and engagements to show this visitor now, in the order to show
   * them. Pulled, never pushed: HelpWell has no outbound sender. Called
   * through `GET /proactive`, which caches each answer for a few seconds, so
   * this can be a network call. An error or an empty list shows nothing.
   */
  proactive?(context: ProactiveContext): Promise<ProactiveItem[]>;
  /** A visitor saw, clicked or dismissed an item `proactive` returned. */
  proactiveEvent?(id: string, event: ProactiveEvent, context: ProactiveEventContext): Promise<void>;

  /**
   * Someone submitted a form, and the submission was trusted (forms/abuse.ts)
   * and is not a repeat. Already stored, and the contact already updated.
   * Called from the durable retry queue, never in the visitor's request, and
   * replayed until it resolves, so it may arrive more than once: `id` is
   * stable, and the thing to deduplicate on. Shape: forms/hook.ts.
   */
  formSubmitted?(submission: FormSubmissionEvent): Promise<void>;

  /**
   * Steer the AI for its next answers: switch tools off, add instructions,
   * rename it. Asked before the AI answers and for the widget's config, and
   * the answer reused for 60 seconds, so
   * this can be a network call. An error or null means no overrides.
   */
  agentOverrides?(): Promise<AgentOverrides | null>;

  /**
   * How the team answered questions like this one before, for the AI to read
   * beside the help center passages. Asked before every answer the AI gives,
   * with the visitor's message, so keep it quick: an answer slower than the
   * wrapper's ceiling, an error or an empty list means none. Each one must be
   * a general question and answer with nothing personal in it, because the
   * visitor reading the AI's answer is never the person it came from. At most
   * `MAX_PAST_ANSWERS` are used.
   */
  pastAnswers?(query: string, context: PastAnswerContext): Promise<PastAnswer[]>;

  /**
   * Whether to record this visit, and how. Asked once per page the widget
   * loads on, and again when a visitor with no grant starts a conversation or
   * is identified (the extension may record only people it knows). Null, an
   * error or a grant that is not well formed means the visit is not recorded.
   */
  recording?(context: RecordingContext): Promise<RecordingGrant | null>;

  /**
   * This install's published content and its engage catalog. Pushed soon
   * after the content changes (a `helpwell sync`, an edit, a new release) and
   * at least once an hour otherwise, never in a visitor's request. A failure
   * is logged and the next push carries everything again.
   */
  contentSync?(manifest: ContentManifest): Promise<void>;

  /**
   * The tours and surveys a proactive item can start by id, pushed with
   * `contentSync` for an extension that wants only these.
   */
  catalog?(catalog: EngageCatalog): Promise<void>;
}
