/**
 * "Require work email": which domains are turned away, and the widget's copy
 * of the lists, which answers as the visitor types, matching the server's.
 */

import { describe, expect, it } from 'vitest';
import * as widget from '../../widget/src/work-email.js';
import { parseSettings } from '../src/settings/schema.js';
import {
  DISPOSABLE_EMAIL_DOMAINS,
  FREE_EMAIL_DOMAINS,
  WORK_EMAIL_MESSAGE,
  workEmailProblem,
} from '../src/work-email.js';

describe('workEmailProblem', () => {
  it('names free and throwaway providers, and passes a company domain', () => {
    expect(workEmailProblem('Ada@Gmail.com')).toBe('free');
    expect(workEmailProblem('ada@proton.me')).toBe('free');
    expect(workEmailProblem('ada@mailinator.com')).toBe('disposable');
    expect(workEmailProblem('ada@acme.com')).toBeNull();
    expect(workEmailProblem('not an address')).toBeNull();
  });

  it('is the same in the widget as on the server', () => {
    expect(widget.FREE_EMAIL_DOMAINS).toEqual(FREE_EMAIL_DOMAINS);
    expect(widget.DISPOSABLE_EMAIL_DOMAINS).toEqual(DISPOSABLE_EMAIL_DOMAINS);
    expect(widget.WORK_EMAIL_MESSAGE).toBe(WORK_EMAIL_MESSAGE);
  });
});

describe('the consent line', () => {
  it('defaults to saying what the address is for, and moves the old default to the new one', () => {
    const fresh = parseSettings({});
    expect(fresh.widget.preChat.consentLine).toBe(
      "We'll use this to respond if we don't catch you here.",
    );
    expect(fresh.widget.preChat.requireWorkEmail).toBe(false);
    const old = parseSettings({
      widget: { preChat: { consentLine: 'We use it for this conversation and nothing else.' } },
    });
    expect(old.widget.preChat.consentLine).toBe(
      "We'll use this to respond if we don't catch you here.",
    );
    const own = parseSettings({ widget: { preChat: { consentLine: 'Only for this chat.' } } });
    expect(own.widget.preChat.consentLine).toBe('Only for this chat.');
  });
});
