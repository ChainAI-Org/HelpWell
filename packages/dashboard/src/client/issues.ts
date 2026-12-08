/**
 * The Issues page's script (pages/issues.ts):
 * - a row opens its issue's panel when clicked anywhere but its checkbox;
 * - ticking rows shows the bulk bar (Combine into sub-issues, status, assign, merge);
 * - on the board, a card dragged to another column moves to that status;
 * - a date or estimate saves when it changes;
 * - typing # in a description (or an issue ID box) lists matching issues, and
 *   picking one writes its ID, e.g. #ACME-12;
 * - in the list, a row dragged between two others takes that place (and the
 *   list keeps "Your order"), dropped on an issue it becomes a sub-issue, and a
 *   sub-issue dragged out to the top is its own issue again; rows glide to
 *   their new places after the page comes back;
 * - an issue's sub-issues open out under it in the list;
 * - "Add an existing issue" finds issues by name or ID as you type;
 * - Escape closes the panel and any open menu.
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
    var menus = document.querySelectorAll('.is-more[open], .is-addsub[open]');
    if (menus.length) { menus.forEach(function (menu) { menu.open = false; }); return; }
    var close = document.querySelector('.is-panel .is-close');
    var typing = event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName);
    if (close && !typing) window.location.href = close.getAttribute('href');
  });

  // An open menu sits on the page, not inside the panel that scrolls, so nothing clips it.
  function place(details) {
    var menu = details.querySelector('.is-menu');
    var summary = details.querySelector('summary');
    if (!menu || !summary) return;
    if (!details.open) { menu.classList.remove('is-menu--placed'); menu.style.cssText = ''; return; }
    var at = summary.getBoundingClientRect();
    menu.classList.add('is-menu--placed');
    // Where "fixed" starts from: the page, or an ancestor that moves (an animation can make one).
    menu.style.left = '0px';
    menu.style.top = '0px';
    menu.style.right = 'auto';
    var origin = menu.getBoundingClientRect();
    var width = menu.offsetWidth;
    var left = details.classList.contains('is-more') ? at.right - width : at.left;
    left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
    var top = at.bottom + 8;
    if (top + menu.offsetHeight > window.innerHeight - 12) top = Math.max(12, at.top - 8 - menu.offsetHeight);
    menu.style.left = (left - origin.left) + 'px';
    menu.style.top = (top - origin.top) + 'px';
  }
  document.querySelectorAll('.is-more, .is-addsub').forEach(function (details) {
    details.addEventListener('toggle', function () { place(details); });
  });
  document.addEventListener('scroll', function () {
    document.querySelectorAll('.is-more[open], .is-addsub[open]').forEach(function (menu) { menu.open = false; });
  }, true);

  // A menu closes when you click anywhere else.
  document.addEventListener('click', function (event) {
    document.querySelectorAll('.is-more[open], .is-addsub[open]').forEach(function (menu) {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });

  // "Your order" is kept for next time, in a cookie the server reads.
  function keepSort(value) {
    var path = (script && script.getAttribute('data-base')) || '/';
    document.cookie = 'hw_issue_sort=' + (value === 'manual' ? 'manual' : '') + '; path=' + path +
      '; samesite=lax' + (value === 'manual' ? '; max-age=31536000' : '; max-age=0');
  }
  document.addEventListener('change', function (event) {
    var select = event.target;
    if (select && select.name === 'sort' && select.closest && select.closest('.is-filters')) keepSort(select.value);
  }, true);

  // Sub-issues open out under their issue.
  function setOpen(button, open) {
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    var id = button.getAttribute('data-issue-expand');
    document.querySelectorAll('tr[data-parent="' + id + '"]').forEach(function (row) { row.hidden = !open; });
  }
  document.querySelectorAll('[data-issue-expand]').forEach(function (button) {
    var id = button.getAttribute('data-issue-expand');
    var kept = false;
    try { kept = sessionStorage.getItem('hw-issue-open-' + id) === '1'; } catch (e) {}
    if (kept || button.getAttribute('aria-expanded') === 'true') setOpen(button, true);
  });
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-issue-expand]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    var open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(button, open);
    try { sessionStorage.setItem('hw-issue-open-' + button.getAttribute('data-issue-expand'), open ? '1' : '0'); } catch (e) {}
  }, true);

  // After a drop the page comes back; every row glides from where it was.
  var GLIDE = 'hw-issue-glide';
  function rowsNow() {
    var out = {};
    document.querySelectorAll('tr[data-issue-row]').forEach(function (row) {
      if (!row.hidden) out[row.getAttribute('data-issue-row')] = row.getBoundingClientRect().top + window.scrollY;
    });
    return out;
  }
  (function settle() {
    var was = null;
    try { was = JSON.parse(sessionStorage.getItem(GLIDE) || 'null'); sessionStorage.removeItem(GLIDE); } catch (e) {}
    if (!was || !document.documentElement.animate) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var now = rowsNow();
    Object.keys(now).forEach(function (id) {
      var row = document.querySelector('tr[data-issue-row="' + id + '"]');
      if (!row) return;
      if (was[id] === undefined) {
        row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-in-out' });
        return;
      }
      var dy = was[id] - now[id];
      if (Math.abs(dy) < 1) return;
      row.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22,.61,.36,1)' });
    });
  })();

  // Dragging rows in the list.
  var listBox = document.querySelector('[data-issue-order]');
  if (listBox) {
    var table = listBox.querySelector('table');
    var dragging = null;
    var order = listBox.getAttribute('data-issue-order');
    var info = function (row) {
      var parent = row.getAttribute('data-parent');
      return {
        id: row.getAttribute('data-issue-row'),
        parent: parent,
        carries: !parent && document.querySelector('tr[data-parent="' + row.getAttribute('data-issue-row') + '"]') !== null
      };
    };
    var clear = function () {
      table.querySelectorAll('.drop-before, .drop-after, .drop-into').forEach(function (row) {
        row.classList.remove('drop-before', 'drop-after', 'drop-into');
      });
    };
    var opened = function (id) {
      var button = document.querySelector('[data-issue-expand="' + id + '"]');
      return button && button.getAttribute('aria-expanded') === 'true';
    };
    var zoneOf = function (row, y) {
      if (!dragging) return null;
      var moved = info(dragging);
      var target = info(row);
      if (moved.id === target.id) return null;
      var box = row.getBoundingClientRect();
      var at = (y - box.top) / Math.max(1, box.height);
      if (target.parent) return moved.carries ? null : at < 0.5 ? 'before' : 'after';
      var canNest = !moved.carries && moved.parent !== target.id;
      var open = opened(target.id);
      if (canNest && at > 0.3 && (open || at < 0.7)) return 'into';
      // Under an open issue come its sub-issues, so "after" it has no place to show.
      if (open) return at < 0.5 ? 'before' : null;
      return at < 0.5 ? 'before' : 'after';
    };
    var send = function (fields) {
      var body = new URLSearchParams();
      Object.keys(fields).forEach(function (key) {
        [].concat(fields[key]).forEach(function (value) { body.append(key, value); });
      });
      try { sessionStorage.setItem(GLIDE, JSON.stringify(rowsNow())); } catch (e) {}
      return fetch(order, {
        method: 'POST',
        credentials: 'same-origin',
        body: body,
        redirect: 'follow'
      }).then(function (response) { window.location.href = response.url || window.location.href; })
        .catch(function () { window.location.reload(); });
    };
    var drop = function (row, zone) {
      var moved = info(dragging);
      var target = info(row);
      if (zone === 'into') {
        try { sessionStorage.setItem('hw-issue-open-' + target.id, '1'); } catch (e) {}
        // It goes last among that issue's sub-issues.
        var under = [];
        table.querySelectorAll('tr[data-parent="' + target.id + '"]').forEach(function (r) { under.push(r.getAttribute('data-issue-row')); });
        under.push(moved.id);
        return send({ ids: under, parentId: target.id, moved: moved.id });
      }
      var level = target.parent
        ? table.querySelectorAll('tr[data-parent="' + target.parent + '"]')
        : table.querySelectorAll('tr[data-issue-row]:not([data-parent])');
      var ids = [];
      level.forEach(function (r) { var id = r.getAttribute('data-issue-row'); if (id !== moved.id) ids.push(id); });
      ids.splice(ids.indexOf(target.id) + (zone === 'after' ? 1 : 0), 0, moved.id);
      if (!target.parent) keepSort('manual');
      return send({ ids: ids, parentId: target.parent || '', moved: moved.id });
    };
    table.addEventListener('dragstart', function (event) {
      var row = event.target.closest && event.target.closest('tr[draggable="true"]');
      if (!row) return;
      dragging = row;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', row.getAttribute('data-issue-row'));
      setTimeout(function () { row.classList.add('is-row--dragging'); }, 0);
      table.classList.add('is-dragging');
    });
    table.addEventListener('dragend', function () {
      if (dragging) dragging.classList.remove('is-row--dragging');
      dragging = null;
      table.classList.remove('is-dragging');
      clear();
    });
    table.addEventListener('dragover', function (event) {
      var row = event.target.closest && event.target.closest('tr[data-issue-row]');
      if (!row || !dragging) return;
      var zone = zoneOf(row, event.clientY);
      if (!zone) { clear(); return; }
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (row.classList.contains('drop-' + zone)) return;
      clear();
      row.classList.add('drop-' + zone);
    });
    table.addEventListener('drop', function (event) {
      var row = event.target.closest && event.target.closest('tr[data-issue-row]');
      if (!row || !dragging) return;
      var zone = zoneOf(row, event.clientY);
      if (!zone) return;
      event.preventDefault();
      clear();
      drop(row, zone);
    });
  }

  // # to link an issue.
  if (!api || !window.fetch) return;
  var menu = null;
  var active = -1;
  var timer = null;
  function closeMenu() { if (menu) menu.remove(); menu = null; active = -1; }
  function tokenAt(field) {
    // "Add an existing issue": the whole box is the search, by name or ID.
    if (field.hasAttribute('data-issue-find')) return { start: 0, text: field.value.replace(/^#/, ''), whole: true };
    var upto = field.value.slice(0, field.selectionStart);
    var match = /(^|[\\s(,])#([A-Za-z0-9-]{0,20})$/.exec(upto);
    return match ? { start: upto.length - match[2].length - 1, text: match[2] } : null;
  }
  function pick(field, item) {
    var token = tokenAt(field);
    if (!token) return closeMenu();
    if (token.whole) {
      field.value = '#' + item.key;
      closeMenu();
      if (field.form) field.form.requestSubmit ? field.form.requestSubmit() : field.form.submit();
      return;
    }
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
        (field.getAttribute('data-except') ? '&except=' + encodeURIComponent(field.getAttribute('data-except')) : '') +
        (field.hasAttribute('data-free') ? '&free=1' : '');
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
