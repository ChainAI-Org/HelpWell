/**
 * The help center's look as a draft (Settings → Knowledge base). The shell
 * hands each change inside `[data-draft]` here instead of saving it; the
 * changes add up into one settings patch, shown in a preview of the real help
 * center through its `?preview=` link, and saved together by "Publish
 * changes". "Discard" reloads the page, which shows what is saved.
 *
 * Standalone, the preview and its buttons are on the page. Embedded, the host
 * draws them beside the page: every change posts
 * `{ type: 'helpwell:help-center-draft', count, preview }` to the parent,
 * where `preview` is the value for `?preview=` (empty with nothing to show),
 * and the host posts `{ type: 'helpwell:help-center-draft', action }` back
 * with `publish` or `discard`. After publishing the page posts
 * `published: true` with a count of zero. While there is a draft, a hidden
 * form carries the shared `data-helpwell-dirty` marker, so leaving asks.
 */

export const HELP_CENTER_DRAFT_JS = `
(function () {
  var tag = document.currentScript;
  var API = (tag && tag.getAttribute('data-api')) || '';
  var root = document.querySelector('[data-draft="help-center"]');
  if (!root) return;
  var frame = root.querySelector('[data-draft-frame]');
  var status = root.querySelector('[data-draft-status]');
  var publishButton = root.querySelector('[data-draft-publish]');
  var discardButton = root.querySelector('[data-draft-discard]');
  var base = frame ? frame.getAttribute('src') : '';
  var draft = {};
  var paths = {};
  var embedded = window.parent && window.parent !== window;
  // The shared unsaved-changes marker (client/shell.ts), so leaving asks first here and in a host.
  var marker = document.createElement('form');
  marker.hidden = true;
  marker.setAttribute('aria-hidden', 'true');
  document.body.appendChild(marker);

  function merge(into, patch) {
    Object.keys(patch).forEach(function (key) {
      var value = patch[key];
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        if (!into[key] || typeof into[key] !== 'object' || Array.isArray(into[key])) into[key] = {};
        merge(into[key], value);
      } else {
        into[key] = value;
      }
    });
  }

  function encode(value) {
    var bytes = unescape(encodeURIComponent(JSON.stringify(value)));
    return btoa(bytes).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }

  function count() { return Object.keys(paths).length; }

  function show(published) {
    var n = count();
    var preview = n && draft.helpCenter ? encode(draft.helpCenter) : '';
    if (frame) {
      var next = preview ? base + (base.indexOf('?') < 0 ? '?' : '&') + 'preview=' + preview : base;
      if (frame.getAttribute('src') !== next || published) frame.setAttribute('src', next);
    }
    if (status) {
      status.textContent = n
        ? n + (n === 1 ? ' unpublished change' : ' unpublished changes')
        : published ? 'Published. This is your live help center.' : 'Your live help center';
    }
    if (n) marker.setAttribute('data-helpwell-dirty', '');
    else marker.removeAttribute('data-helpwell-dirty');
    if (publishButton) publishButton.hidden = !n;
    if (discardButton) discardButton.hidden = !n;
    if (embedded) {
      window.parent.postMessage(
        { type: 'helpwell:help-center-draft', count: n, preview: preview, published: !!published },
        window.location.origin
      );
    }
  }

  function publish() {
    if (!count()) return;
    if (publishButton) publishButton.disabled = true;
    fetch(API + '/admin/settings', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(draft)
    }).then(function (response) {
      if (!response.ok) throw new Error('save failed');
      draft = {};
      paths = {};
      show(true);
    }).catch(function () {
      if (status) status.textContent = 'That did not publish. Check your connection and try again.';
    }).then(function () {
      if (publishButton) publishButton.disabled = false;
    });
  }

  function discard() {
    draft = {};
    paths = {};
    marker.removeAttribute('data-helpwell-dirty');
    window.location.reload();
  }

  // One change per control: a theme is one change, though it also sets the layout.
  root.addEventListener('hw-draft', function (event) {
    var detail = event.detail || {};
    merge(draft, detail.body || {});
    if (detail.control) paths[detail.control] = true;
    show(false);
  });
  if (publishButton) publishButton.addEventListener('click', publish);
  if (discardButton) discardButton.addEventListener('click', discard);
  window.addEventListener('message', function (event) {
    if (event.origin !== window.location.origin) return;
    var data = event.data;
    if (!data || data.type !== 'helpwell:help-center-draft' || !data.action) return;
    if (data.action === 'publish') publish();
    if (data.action === 'discard') discard();
  });
  show(false);
})();
`;
