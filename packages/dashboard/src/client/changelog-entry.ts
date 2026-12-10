/**
 * The changelog entry editor (pages/publishing.ts): the Preview window
 * (pages/changelog-entry-preview.ts). The Preview button shows once this has
 * run; it opens the window, which draws the entry from the form as it stands:
 * the version, date and tags the way the public page and the widget order
 * them, and the body rendered by the dashboard with the readers' own renderer.
 * While it is open, a change to the form redraws it.
 */

export const CHANGELOG_ENTRY_JS = `
(function () {
  var form = document.getElementById('db-changelog');
  var dialog = document.getElementById('cl-preview');
  if (!form || !dialog || typeof dialog.showModal !== 'function') return;
  var opener = document.querySelector('[data-clv-open]');
  if (opener) opener.hidden = false;
  var url = form.getAttribute('data-preview');
  var byDate = dialog.getAttribute('data-group') === 'date';
  var dateLabel = dialog.getAttribute('data-date') || '';
  var sent = null;
  var timer = null;

  function value(name) {
    var el = form.elements.namedItem(name);
    return el && typeof el.value === 'string' ? el.value : '';
  }
  function tags() {
    return value('tags').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
  }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function each(name, fn) {
    dialog.querySelectorAll('[data-clv="' + name + '"]').forEach(fn);
  }
  function top(holder, withTags) {
    // The unread dot (in the widget's feed card) stays first.
    Array.prototype.slice.call(holder.children).forEach(function (child) {
      if (!child.classList.contains('clv-unread')) child.remove();
    });
    var version = value('version').trim();
    var v = version ? el('span', 'clv-tag', version) : null;
    var d = el('span', 'clv-date', dateLabel);
    var first = byDate ? d : v;
    var second = byDate ? v : d;
    if (first) holder.appendChild(first);
    if (second) holder.appendChild(second);
    if (withTags) tags().forEach(function (t) { holder.appendChild(el('span', 'clv-chip', t)); });
  }

  function draw() {
    var title = value('title').trim() || 'Untitled entry';
    each('title', function (node) { node.textContent = title; });
    each('summary', function (node) { node.textContent = value('summary').trim(); });
    each('top', function (node) { top(node, true); });
    each('top-plain', function (node) { top(node, false); });
    each('tags', function (node) {
      node.textContent = '';
      tags().forEach(function (t) { node.appendChild(el('span', 'clv-chip', t)); });
    });
    var version = value('version').trim();
    var address = dialog.querySelector('[data-clv-url]');
    if (address) address.textContent = '/changelog' + (version ? '/' + version : '');
    body();
  }

  function body() {
    var markdown = value('body');
    if (markdown === sent) return;
    sent = markdown;
    if (!markdown.trim()) {
      each('body', function (node) {
        node.textContent = '';
        node.appendChild(el('p', 'clv-empty', 'Nothing in the body yet.'));
      });
      return;
    }
    if (!url || !window.fetch) return;
    fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ markdown: markdown })
    }).then(function (response) {
      if (!response.ok) throw new Error('preview failed');
      return response.json();
    }).then(function (data) {
      if (sent !== markdown) return;
      each('body', function (node) { node.innerHTML = data.html; });
    }).catch(function () { sent = null; });
  }

  function select(name) {
    dialog.querySelectorAll('[data-clv-tab]').forEach(function (tab) {
      var on = tab.getAttribute('data-clv-tab') === name;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      var pane = document.getElementById(tab.getAttribute('aria-controls'));
      if (pane) pane.hidden = !on;
    });
  }

  if (opener) opener.addEventListener('click', function () {
    draw();
    dialog.showModal();
  });
  dialog.addEventListener('click', function (event) {
    var tab = event.target.closest('[data-clv-tab]');
    if (tab) { select(tab.getAttribute('data-clv-tab')); return; }
    if (event.target.closest('[data-clv-close]') || event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    var tab = event.target.closest('[data-clv-tab]');
    if (!tab) return;
    var next = tab.getAttribute('data-clv-tab') === 'page' ? 'widget' : 'page';
    select(next);
    var other = dialog.querySelector('[data-clv-tab="' + next + '"]');
    if (other) other.focus();
  });
  form.addEventListener('input', function () {
    if (!dialog.open) return;
    clearTimeout(timer);
    timer = setTimeout(draw, 250);
  });
})();
`;
