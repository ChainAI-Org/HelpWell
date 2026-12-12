/**
 * The dashboard's HelpWell Cloud routes (cloud-offers.ts):
 *
 * - `GET /cloud/:feature` is a feature's preview page.
 * - `POST /cloud` hides or shows the previews, puts the Get set up card away, or asks HelpWell
 *   for tips and updates by email with the address the person typed. That one request leaves this
 *   server only then, and only with the address (`subscribeToUpdates` in @helpwell/core).
 */

import { subscribeToUpdates, VERSION } from '@helpwell/core';
import { cloudOffersState, updateCloudOffersState } from '@helpwell/core/repos';
import { cloudFeature, cloudPreviewPage } from './cloud-offers.js';
import type { DashboardContext } from './layout.js';
import { htmlPage, redirect } from './respond.js';
import type { DashboardConfig } from './server.js';

/** What the person chose about the previews, for this request; undefined when they are off. */
export async function cloudOffersFor(config: DashboardConfig) {
  if (!(config.cloudOffers ?? !config.embedded)) return undefined;
  const state = await cloudOffersState(config.db);
  return {
    shown: !state.hiddenAt,
    card: !state.cardHiddenAt,
    subscribed: Boolean(state.subscribedAt),
  };
}

export function cloudScreen(context: DashboardContext, key: string | undefined): Response | null {
  const feature = cloudFeature(key);
  if (!context.cloud || !feature) return null;
  return htmlPage(
    context,
    'cloud',
    { title: feature.label, subtitle: 'Part of HelpWell Cloud.', tab: feature.key },
    cloudPreviewPage(context, feature),
  );
}

export async function cloudPost(
  config: DashboardConfig,
  context: DashboardContext,
  request: Request,
): Promise<Response> {
  const form = await request.formData();
  const action = String(form.get('action') ?? '');
  const home = `${context.basePath}/home`;
  if (!context.cloud) return redirect(home);
  if (action === 'hide' || action === 'show') {
    await updateCloudOffersState(config.db, { hidden: action === 'hide' });
    return redirect(
      form.get('back') === 'settings' ? `${context.basePath}/settings` : `${context.basePath}/`,
    );
  }
  if (action === 'card-hide') {
    await updateCloudOffersState(config.db, { cardHidden: true });
    return redirect(home);
  }
  if (action === 'subscribe') {
    const result = await subscribeToUpdates({
      email: String(form.get('email') ?? ''),
      source: 'dashboard',
      version: VERSION,
      ...(config.updatesFetch ? { fetch: config.updatesFetch } : {}),
    });
    if (result.ok) await updateCloudOffersState(config.db, { subscribed: true });
    return redirect(`${home}?updates=${result.ok ? 'ok' : result.reason}#db-cloudcard-title`);
  }
  return redirect(home);
}
