/**
 * The Issues page's script (pages/issues.ts):
 * - a row opens its issue's panel when clicked anywhere but its checkbox;
 * - ticking rows shows the bulk bar (Combine into sub-issues, status, assign, merge);
 * - on the board, a card dragged to another column moves to that status;
 * - the board reaches the bottom of the window, and whoever sets up Issues
 *   renames a column by clicking its name, recolors it from its dot, drags it
 *   by its header to a new place, and adds, moves, closes or deletes columns
 *   from its three-dot menu (all through the Statuses form);
 * - a date or estimate saves when it changes;
 * - typing # in a description (or an issue ID box) lists matching issues, and
 *   picking one writes its ID, e.g. #ACME-12;
 * - in the list, a row dragged between two others takes that place (and the
 *   list keeps "Your order"), dropped on an issue it becomes a sub-issue, and a
 *   sub-issue dragged out to the top is its own issue again; rows glide to
 *   their new places after the page comes back;
 * - an issue's sub-issues open out under it in the list;
 * - "Add an existing issue" finds issues by name or ID as you type;
 * - Copy for coding agent also moves an open issue into the Working column,
 *   and the Status field shows the move;
 * - the panel's left edge drags to resize it, kept per browser;
 * - a new issue glides into its row or column;
 * - the comment box remembers who you comment as;
 * - the issue's name and description edit in place: click the text (the name
 *   puts the cursor where you clicked); Enter or clicking away saves the name,
 *   Escape or Cancel puts either back as it was;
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
    if (form && (input.tagName === 'INPUT' || input.tagName === 'SELECT')) form.requestSubmit ? form.requestSubmit() : form.submit();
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

  // Edit in place: the name and the description open where they are.
  document.querySelectorAll('.is-edit--title, .is-edit--desc').forEach(function (details) {
    var form = details.querySelector('form');
    var field = form && form.querySelector('input[name="title"], textarea[name="description"]');
    if (!field) return;
    var original = field.value;
    var summary = details.querySelector('summary');
    var caret = null;
    summary.addEventListener('click', function (event) {
      // A link or image in the description still opens; only the text edits.
      var link = event.target.closest('a');
      if (link) {
        event.preventDefault();
        if (link.target === '_blank') window.open(link.href, '_blank', 'noopener');
        else window.location.href = link.href;
        return;
      }
      caret = null;
      var title = summary.querySelector('.is-panel__title');
      if (title && document.caretRangeFromPoint) {
        var range = document.caretRangeFromPoint(event.clientX, event.clientY);
        if (range && title.contains(range.startContainer)) {
          var before = document.createRange();
          before.setStart(title, 0);
          before.setEnd(range.startContainer, range.startOffset);
          caret = before.toString().length;
        }
      }
    });
    var close = function () { field.value = original; details.open = false; };
    details.addEventListener('toggle', function () {
      if (!details.open) return;
      field.focus();
      var at = caret === null ? field.value.length : Math.min(caret, field.value.length);
      field.setSelectionRange(at, at);
    });
    var sending = false;
    form.addEventListener('submit', function () { sending = true; });
    field.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !document.querySelector('.hw-mentions')) {
        event.preventDefault(); event.stopPropagation(); close();
      } else if (event.key === 'Enter' && (field.tagName === 'INPUT' || event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (field.value.trim() && field.value !== original) form.requestSubmit(); else close();
      }
    });
    var cancel = form.querySelector('[data-edit-cancel]');
    if (cancel) cancel.addEventListener('click', close);
    // The name saves when you click away; the description keeps its Save button.
    if (field.tagName === 'INPUT') field.addEventListener('blur', function () {
      if (sending) return;
      if (field.value.trim() && field.value !== original) form.requestSubmit(); else close();
    });
  });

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
  // On scroll an open menu follows its button, and closes once the button is out of sight.
  document.addEventListener('scroll', function () {
    document.querySelectorAll('.is-more[open], .is-addsub[open]').forEach(function (menu) {
      var at = menu.querySelector('summary').getBoundingClientRect();
      if (at.bottom < 0 || at.top > window.innerHeight || at.right < 0 || at.left > window.innerWidth) menu.open = false;
      else place(menu);
    });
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
    if (select && select.name === 'sort' && select.closest && select.closest('.is-filtermenu')) keepSort(select.value);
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

  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Copy for coding agent: the issue moves into the Working column when it sits before it.
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-issue-start]');
    if (!button || !window.fetch) return;
    var body = new URLSearchParams();
    body.append('action', 'start');
    body.append('json', '1');
    fetch(button.getAttribute('data-issue-start'), { method: 'POST', credentials: 'same-origin', body: body })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data || !data.moved || !data.status) return;
        var field = document.querySelector('.is-panel [data-issue-status]');
        var select = field && field.querySelector('select');
        if (select) select.value = data.status.id;
        var chip = document.querySelector('.is-panel__top .is-status');
        if (chip) { chip.textContent = data.status.name; chip.className = 'is-status is-status--' + data.status.color; }
        if (field) {
          field.classList.remove('is-moved');
          void field.offsetWidth;
          field.classList.add('is-moved');
        }
      })
      .catch(function () {});
  });

  // The panel's left edge resizes it: 360px up to 60% of the window, kept per browser. Where the
  // list would be left narrower than 520px, the panel covers it instead.
  var page = document.querySelector('.is-page--panel');
  var grip = document.querySelector('[data-issue-grip]');
  if (page && grip) {
    var KEY = 'hw-issue-panel-w';
    var widthNow = 440;
    var limit = function (w) { return Math.round(Math.max(360, Math.min(w, window.innerWidth * 0.6))); };
    var apply = function (w) {
      widthNow = limit(w);
      page.style.setProperty('--is-panel-w', widthNow + 'px');
      page.classList.toggle('is-page--cover', page.getBoundingClientRect().width - widthNow - 18 < 520);
      grip.setAttribute('aria-valuenow', String(widthNow));
    };
    try { var kept = Number(localStorage.getItem(KEY)); if (kept) apply(kept); else apply(440); } catch (e) { apply(440); }
    var keep = function () { try { localStorage.setItem(KEY, String(widthNow)); } catch (e) {} };
    var startX = 0, startW = 0, frame = 0, wanted = 0;
    var onMove = function (event) {
      wanted = startW + (startX - event.clientX);
      if (frame) return;
      frame = requestAnimationFrame(function () { frame = 0; apply(wanted); });
    };
    var onUp = function () {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.documentElement.classList.remove('is-resizing');
      keep();
    };
    grip.addEventListener('pointerdown', function (event) {
      if (window.innerWidth <= 760) return;
      event.preventDefault();
      startX = event.clientX;
      startW = widthNow;
      document.documentElement.classList.add('is-resizing');
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });
    // Arrow keys step it, easing to the new width.
    grip.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      page.classList.add('is-page--easing');
      apply(widthNow + (event.key === 'ArrowLeft' ? 32 : -32));
      keep();
      setTimeout(function () { page.classList.remove('is-page--easing'); }, 220);
    });
    window.addEventListener('resize', function () { apply(widthNow); });
  }

  // A new issue lands in its row or column with a short glide, and comes into view.
  var arriving = document.querySelector('[data-arrive]');
  if (arriving) {
    var id = arriving.getAttribute('data-arrive');
    var landed = document.querySelector('[data-card="' + id + '"], tr[data-issue-row="' + id + '"]');
    if (landed) {
      if (landed.scrollIntoView) landed.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (!calm && landed.animate) {
        landed.animate([
          { opacity: 0, transform: 'translateY(-18px) scale(.97)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 420, easing: 'cubic-bezier(.22,.61,.36,1)' });
      }
      landed.classList.add('is-arrived');
    }
    // The address forgets it, so a reload does not play it again.
    try {
      var clean = new URL(window.location.href);
      clean.searchParams.delete('arrive');
      clean.searchParams.delete('notice');
      history.replaceState(null, '', clean.pathname + clean.search + clean.hash);
    } catch (e) {}
  }

  // A checked-off card fades as it goes.
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form.classList || !form.classList.contains('is-done-form')) return;
    var wrap = form.closest('.is-cardwrap');
    if (wrap) wrap.classList.add('is-cardwrap--leaving');
  });

  // Who you comment as is remembered.
  document.querySelectorAll('.is-comment-box select[name="author"]').forEach(function (select) {
    try {
      var who = localStorage.getItem('hw-issue-author');
      if (who && Array.prototype.some.call(select.options, function (o) { return o.value === who; })) select.value = who;
    } catch (e) {}
    select.addEventListener('change', function () {
      try { localStorage.setItem('hw-issue-author', select.value); } catch (e) {}
    });
  });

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
  // The board reaches the bottom of the window, so its scrollbar sits there.
  var board = document.querySelector('.is-board');
  if (board) board.style.setProperty('--board-top', Math.round(board.getBoundingClientRect().top + window.scrollY) + 'px');

  // Columns are the statuses: whoever sets up Issues renames, recolors, moves,
  // adds and deletes them right on the board, through the Statuses form.
  var colForm = document.getElementById('is-cols');
  if (board && colForm && board.getAttribute('data-columns')) {
    var statuses = JSON.parse(board.getAttribute('data-columns'));
    var counts = JSON.parse(board.getAttribute('data-counts') || '{}');
    var at = function (id) { for (var i = 0; i < statuses.length; i++) if (statuses[i].id === id) return i; return -1; };
    var shownIds = function () {
      return Array.prototype.map.call(board.querySelectorAll('.is-col[data-status]'), function (col) { return col.getAttribute('data-status'); });
    };
    var save = function () {
      colForm.querySelectorAll('[data-col-field]').forEach(function (input) { input.remove(); });
      var add = function (name, value) {
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value == null ? '' : String(value);
        input.setAttribute('data-col-field', '');
        colForm.appendChild(input);
      };
      statuses.forEach(function (s, i) {
        add('id', s.id); add('name', s.name); add('color', s.color);
        add('roadmapStage', s.roadmapStage); add('githubStatus', s.githubStatus);
        if (s.closed) add('closed', i);
        if (s.completion) add('completion', i);
        if (s.started) add('started', i);
      });
      colForm.submit();
    };
    var columnOf = function (el) { var col = el.closest('.is-col'); return col && col.getAttribute('data-status'); };

    // Rename in place: Enter or clicking away saves, Escape leaves it as it was.
    var rename = function (id) {
      var col = board.querySelector('.is-col[data-status="' + id + '"]');
      var label = col && col.querySelector('[data-col-name]');
      var status = statuses[at(id)];
      if (!label || !status) return;
      var head = label.closest('.is-col__head');
      var input = document.createElement('input');
      input.className = 'is-col__name';
      input.value = status.name;
      input.maxLength = 40;
      input.spellcheck = false;
      input.setAttribute('aria-label', 'Column name');
      head.draggable = false;
      label.replaceWith(input);
      input.select();
      var left = false;
      var done = function (keep) {
        if (left) return;
        left = true;
        head.draggable = true;
        var name = input.value.trim();
        if (!keep || !name || name === status.name) { input.replaceWith(label); return; }
        status.name = name;
        save();
      };
      input.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') { event.preventDefault(); done(true); }
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done(false); }
      });
      input.addEventListener('blur', function () { done(true); });
    };
    board.addEventListener('click', function (event) {
      var t = event.target;
      if (!t.closest) return;
      var name = t.closest('[data-col-name]');
      if (name) { rename(columnOf(name)); return; }
      var dot = t.closest('[data-col-open]');
      if (dot) {
        event.stopPropagation();
        var menu = dot.closest('.is-col__head').querySelector('.is-colmenu');
        menu.open = !menu.open;
        return;
      }
      var color = t.closest('[data-col-color]');
      if (color) { statuses[at(columnOf(color))].color = color.getAttribute('data-col-color'); save(); return; }
      if (t.closest('[data-col-add]')) {
        var label = 'New column';
        var taken = function (n) { return statuses.some(function (s) { return s.name.toLowerCase() === n.toLowerCase(); }); };
        for (var n = 2; taken(label); n++) label = 'New column ' + n;
        var firstClosed = -1;
        for (var k = 0; k < statuses.length; k++) if (statuses[k].closed) { firstClosed = k; break; }
        statuses.splice(firstClosed < 0 ? statuses.length : firstClosed, 0, { id: '', name: label, color: 'blue', closed: false, roadmapStage: null, githubStatus: null, completion: false, started: false });
        try { sessionStorage.setItem('hw-col-rename', label); } catch (e) {}
        save();
        return;
      }
      var act = t.closest('[data-col-act]');
      if (!act) return;
      var id = columnOf(act);
      var i = at(id);
      var what = act.getAttribute('data-col-act');
      if (what === 'rename') { act.closest('.is-colmenu').open = false; setTimeout(function () { rename(id); }, 0); return; }
      // Mark as Completed (always closed) or Working (always open); a second column can't take a held role.
      if (what === 'completion' || what === 'started') {
        var on = !statuses[i][what];
        statuses.forEach(function (s) { s[what] = false; });
        statuses[i][what] = on;
        if (on && what === 'completion') { statuses[i].closed = true; statuses[i].started = false; }
        if (on && what === 'started') statuses[i].closed = false;
        save();
        return;
      }
      if (what === 'delete') {
        var rest = statuses.filter(function (s) { return s.id !== id; });
        var to = rest.filter(function (s) { return s.closed === statuses[i].closed; })[0] || rest[0];
        if (!act.classList.contains('is-armed')) {
          // A second click deletes: say first where its issues go.
          event.stopPropagation();
          act.classList.add('is-armed');
          var n = counts[id] || 0;
          act.querySelector('strong').textContent = n
            ? 'Delete, and move ' + n + (n === 1 ? ' issue' : ' issues') + ' to ' + (to ? to.name : 'the first status')
            : 'Click again to delete';
          return;
        }
        statuses = rest;
        save();
        return;
      }
      if (what === 'left' || what === 'right') {
        var shown = shownIds();
        var next = shown[shown.indexOf(id) + (what === 'left' ? -1 : 1)];
        if (!next) return;
        var moved = statuses.splice(i, 1)[0];
        var j = at(next);
        statuses.splice(what === 'left' ? j : j + 1, 0, moved);
        save();
      }
    });
    board.addEventListener('keydown', function (event) {
      var name = event.target.closest && event.target.closest('strong[data-col-name]');
      if (name && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); rename(columnOf(name)); }
    });
    try {
      var fresh = sessionStorage.getItem('hw-col-rename');
      if (fresh) {
        sessionStorage.removeItem('hw-col-rename');
        var added = statuses.filter(function (s) { return s.name === fresh; })[0];
        if (added) {
          var addedCol = board.querySelector('.is-col[data-status="' + added.id + '"]');
          if (addedCol) addedCol.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          rename(added.id);
        }
      }
    } catch (e) {}

    // Drag a column by its header to a new place.
    var movingCol = null;
    var clearCols = function () {
      board.querySelectorAll('.is-col--before, .is-col--after').forEach(function (el) { el.classList.remove('is-col--before', 'is-col--after'); });
    };
    board.addEventListener('dragstart', function (event) {
      var head = event.target.closest && event.target.closest('[data-col-drag]');
      if (!head || event.target.closest('[data-issue]')) return;
      var col = head.closest('.is-col');
      movingCol = head.getAttribute('data-col-drag');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('application/x-helpwell-column', movingCol);
      if (event.dataTransfer.setDragImage) event.dataTransfer.setDragImage(col, 24, 18);
      setTimeout(function () { col.classList.add('is-col--moving'); }, 0);
    });
    board.addEventListener('dragend', function () {
      movingCol = null;
      board.querySelectorAll('.is-col--moving').forEach(function (el) { el.classList.remove('is-col--moving'); });
      clearCols();
    });
    var side = function (col, event) {
      var box = col.getBoundingClientRect();
      return event.clientX < box.left + box.width / 2 ? 'before' : 'after';
    };
    board.addEventListener('dragover', function (event) {
      if (!movingCol) return;
      var col = event.target.closest && event.target.closest('.is-col[data-status]');
      if (!col || col.getAttribute('data-status') === movingCol) return;
      event.preventDefault();
      var where = 'is-col--' + side(col, event);
      if (col.classList.contains(where)) return;
      clearCols();
      col.classList.add(where);
    });
    board.addEventListener('drop', function (event) {
      if (!movingCol) return;
      var col = event.target.closest && event.target.closest('.is-col[data-status]');
      if (!col || col.getAttribute('data-status') === movingCol) return;
      event.preventDefault();
      event.stopPropagation();
      var where = side(col, event);
      clearCols();
      var moved = statuses.splice(at(movingCol), 1)[0];
      var j = at(col.getAttribute('data-status'));
      statuses.splice(where === 'after' ? j + 1 : j, 0, moved);
      movingCol = null;
      save();
    });
  }
})();
`;
