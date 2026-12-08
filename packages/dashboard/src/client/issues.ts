/**
 * The Issues page's script (pages/issues.ts):
 * - a row opens its issue's panel when clicked anywhere but its checkbox;
 * - ticking rows shows the bulk bar (Combine into sub-issues, status, assign, merge);
 * - on the board, a card dragged to another column moves to that status;
 * - a date or estimate saves when it changes;
 * - typing # in a description (or an issue ID box) lists matching issues, and
 *   picking one writes its ID, e.g. #ACME-12;
 * - Escape closes the panel.
 * Everything here has a plain form underneath it for a page without script.
 */

export const ISSUES_JS = `
(function () {
  var script = document.currentScript;
  var api = script && script.getAttribute('data-api');
  if (window.__hwIssues) return;
  window.__hwIssues = true;

  document.addEventListener('click', function (event) {
    var row = event.target.closest && event.target.closest('tr[data-href]');
    if (!row) return;
    if (event.target.closest('input, a, button, label, select')) return;
    window.location.href = row.getAttribute('data-href');
  });

  var bulk = document.getElementById('is-bulk');
  if (bulk) {
    document.body.appendChild(bulk);
    var boxes = function () { return document.querySelectorAll('input[type="checkbox"][form="is-bulk"]'); };
    var recount = function () {
      var n = 0;
      boxes().forEach(function (box) { if (box.checked) n++; });
      bulk.hidden = n === 0;
      var label = bulk.querySelector('[data-bulk-count]');
      if (label) label.textContent = String(n);
    };
    document.addEventListener('change', function (event) {
      if (event.target.matches && event.target.matches('input[data-issue-all]')) {
        boxes().forEach(function (box) { box.checked = event.target.checked; });
      }
      recount();
    });
    recount();
  }

  document.addEventListener('change', function (event) {
    var input = event.target;
    var form = input && input.closest && input.closest('form[data-change-submit]');
    if (form && input.tagName === 'INPUT') form.requestSubmit ? form.requestSubmit() : form.submit();
  });
  document.querySelectorAll('form[data-change-submit]').forEach(function (form) {
    var save = form.querySelector('button[type="submit"]');
    if (save) save.style.display = 'none';
  });

  var move = document.getElementById('is-move');
  if (move) {
    var dragged = null;
    document.addEventListener('dragstart', function (event) {
      var card = event.target.closest && event.target.closest('[data-issue][draggable]');
      if (!card) return;
      dragged = card;
      card.classList.add('is-card--drag');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', card.getAttribute('data-issue'));
    });
    document.addEventListener('dragend', function () {
      if (dragged) dragged.classList.remove('is-card--drag');
      dragged = null;
      document.querySelectorAll('.is-col--over').forEach(function (col) { col.classList.remove('is-col--over'); });
    });
    document.addEventListener('dragover', function (event) {
      var col = event.target.closest && event.target.closest('[data-drop]');
      if (!col || !dragged) return;
      event.preventDefault();
      document.querySelectorAll('.is-col--over').forEach(function (other) { if (other !== col) other.classList.remove('is-col--over'); });
      col.classList.add('is-col--over');
    });
    document.addEventListener('drop', function (event) {
      var col = event.target.closest && event.target.closest('[data-drop]');
      if (!col || !dragged) return;
      event.preventDefault();
      var from = dragged.closest('[data-drop]');
      if (from === col) return;
      col.querySelector('.is-col__cards').appendChild(dragged);
      var empty = col.querySelector('.is-col__empty');
      if (empty) empty.remove();
      move.elements.id.value = dragged.getAttribute('data-issue');
      move.elements.statusId.value = col.getAttribute('data-status');
      move.submit();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (document.querySelector('.hw-mentions')) return;
    var close = document.querySelector('.is-panel .is-close');
    var typing = event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName);
    if (close && !typing) window.location.href = close.getAttribute('href');
  });

  // # to link an issue.
  if (!api || !window.fetch) return;
  var menu = null;
  var active = -1;
  var timer = null;
  function closeMenu() { if (menu) menu.remove(); menu = null; active = -1; }
  function tokenAt(field) {
    var upto = field.value.slice(0, field.selectionStart);
    var match = /(^|[\\s(,])#([A-Za-z0-9-]{0,20})$/.exec(upto);
    return match ? { start: upto.length - match[2].length - 1, text: match[2] } : null;
  }
  function pick(field, item) {
    var token = tokenAt(field);
    if (!token) return closeMenu();
    var before = field.value.slice(0, token.start);
    var after = field.value.slice(field.selectionStart);
    var insert = '#' + item.key + ' ';
    field.value = before + insert + after;
    var at = before.length + insert.length;
    field.setSelectionRange(at, at);
    field.focus();
    closeMenu();
  }
  function show(field, items) {
    closeMenu();
    if (!items.length) return;
    menu = document.createElement('ul');
    menu.className = 'hw-mentions';
    menu.setAttribute('role', 'listbox');
    items.forEach(function (item, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      var key = document.createElement('span');
      key.className = 'is-key';
      key.textContent = item.key;
      var title = document.createElement('span');
      title.textContent = item.title;
      li.appendChild(key);
      li.appendChild(title);
      li.addEventListener('mousedown', function (event) { event.preventDefault(); pick(field, item); });
      li.__item = item;
      menu.appendChild(li);
      if (i === 0) { li.setAttribute('aria-selected', 'true'); active = 0; }
    });
    var rect = field.getBoundingClientRect();
    menu.style.left = (rect.left + window.scrollX) + 'px';
    menu.style.top = (rect.bottom + window.scrollY + 4) + 'px';
    menu.style.minWidth = Math.min(rect.width, 420) + 'px';
    document.body.appendChild(menu);
  }
  function search(field) {
    var token = tokenAt(field);
    if (!token) return closeMenu();
    clearTimeout(timer);
    timer = setTimeout(function () {
      var url = api + '/admin/issues/search?q=' + encodeURIComponent(token.text) +
        (field.getAttribute('data-except') ? '&except=' + encodeURIComponent(field.getAttribute('data-except')) : '');
      fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' } })
        .then(function (response) { return response.ok ? response.json() : { issues: [] }; })
        .then(function (data) { if (document.activeElement === field) show(field, data.issues || []); })
        .catch(function () {});
    }, 120);
  }
  document.addEventListener('input', function (event) {
    if (event.target.matches && event.target.matches('[data-issue-mentions]')) search(event.target);
  });
  document.addEventListener('keydown', function (event) {
    if (!menu || !event.target.matches || !event.target.matches('[data-issue-mentions]')) return;
    var items = menu.querySelectorAll('li');
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (items[active]) items[active].removeAttribute('aria-selected');
      active = (active + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      items[active].setAttribute('aria-selected', 'true');
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      if (items[active]) { event.preventDefault(); pick(event.target, items[active].__item); }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
    }
  });
  document.addEventListener('focusout', function (event) {
    if (event.target.matches && event.target.matches('[data-issue-mentions]')) setTimeout(closeMenu, 150);
  });
})();
`;
