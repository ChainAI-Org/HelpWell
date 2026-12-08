/**
 * Session recording over HTTP: whether the support extension wants this
 * visit recorded, and with what.
 *
 *   GET /recording?path=&anon=&version=   a grant, or `{ recording: null }`
 *
 * Only with an extension that implements `recording`; without one the answer
 * is always null and the widget never asks (`/config` says so). HelpWell
 * records nothing itself: the grant names a script and an endpoint of the
 * extension's, and the widget hands the one to the other (api/recording.ts).
 * The visit is described as `GET /proactive` describes it, plus the host
 * app's version when the page set `data-app-version`.
 */

import { visitFromQuery } from '../../engage/targeting.js';
import { isIdentified } from '../../repos/contacts.js';
import type { RequestContext } from '../context.js';
import { cleanAppVersion, cleanRecordingGrant } from '../recording.js';
import { json, type Router } from '../router.js';
import type { RecordingContext } from '../support-extension.js';
import { anonymousIdFrom, enforce, pathFrom } from './proactive.js';

const NONE = () => json({ recording: null }, { headers: { 'cache-control': 'no-store' } });

export function recordingRoutes(router: Router<RequestContext>): Router<RequestContext> {
  router.get('/recording', async ({ query, context }) => {
    const support = context.config.support;
    if (!support?.recording) return NONE();

    await enforce(context, `recording:${context.visitorKey()}`, 30, 60);
    const contactId = context.peekContactId();
    const identified = await isIdentified(context.db, contactId);
    const visit = visitFromQuery(
      query,
      { contactId, identified },
      context.config.now?.() ?? new Date(),
    );
    const appVersion = cleanAppVersion(query.get('version'));
    const asked: RecordingContext = {
      contactId,
      anonymousId: anonymousIdFrom(query.get('anon'), contactId),
      path: pathFrom(query.get('path')),
      identified,
      device: visit.device,
      referrer: visit.referrer,
      locale: visit.language,
      ...(appVersion ? { appVersion } : {}),
    };
    const grant = cleanRecordingGrant(await support.recording(asked));
    if (!grant) return NONE();
    return json({ recording: grant }, { headers: { 'cache-control': 'no-store' } });
  });
  return router;
}
