/**
 * The Issues page's script (pages/issues.ts):
 * - a row opens its issue's panel when clicked anywhere but its checkbox;
 * - ticking rows shows the bulk bar (Combine into sub-issues, status, assign, merge);
 * - on the board, a card is carried up or down its column or into another one
 *   (which moves it to that status); the other cards glide aside to show where it
 *   lands, and the board and list keep that order ("Your order");
 * - the board reaches the bottom of the window, and whoever sets up Issues
 *   renames a column by clicking its name, recolors it from its dot, drags it
 *   by its header to a new place, and adds, moves, closes or deletes columns
 *   from its three-dot menu (all through the Statuses form);
 * - a date or estimate saves when it changes;
 * - typing # in a description (or an issue ID box) lists matching issues, and
 *   picking one writes its ID, e.g. #ACME-12; typing @ in a description or
 *   comment lists the people, and picking one writes @Name; while typing, a
 *   known #ID shows as a purple chip and an @Name as a blue tag;
 * - in the list, a carried row makes room for itself the same way and the list
 *   keeps that order; held over the middle of an issue it becomes a sub-issue,
 *   and a sub-issue carried out to the top is its own issue again; rows glide to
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

  // Where an element sits in the layout, leaving out any glide it is in the middle of.
  function layoutBox(el) {
    var box = el.getBoundingClientRect();
    var t = getComputedStyle(el).transform;
    var dx = 0;
    var dy = 0;
    if (t && t !== 'none' && window.DOMMatrixReadOnly) {
      var m = new DOMMatrixReadOnly(t);
      dx = m.m41;
      dy = m.m42;
    }
    return { top: box.top - dy, height: box.height, left: box.left - dx, width: box.width };
  }
  // Moves things on the page, and every element in scope that changed place glides there from
  // where it was, picking up from wherever an earlier glide had got to.
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function glideAside(scope, change) {
    var was = scope.map(function (el) { return el.getBoundingClientRect(); });
    change();
    scope.forEach(function (el) {
      if (el.getAnimations) el.getAnimations().forEach(function (a) { if (a.id === 'glide-aside') a.cancel(); });
    });
    if (still || !document.documentElement.animate) return;
    scope.forEach(function (el, i) {
      if (!el.isConnected) return;
      var now = el.getBoundingClientRect();
      var dx = was[i].left - now.left;
      var dy = was[i].top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      var glide = el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'translate(0,0)' }], { duration: 240, easing: 'cubic-bezier(.2,.7,.25,1)' });
      glide.id = 'glide-aside';
    });
  }

  // The board: a card is carried to a new place in its column or another one. While carried,
  // the others move aside so the board shows where it will land; dropped, it stays there
  // (another column changes its status) and the board and list keep that order.
  var move = document.getElementById('is-move');
  if (move) {
    var carried = null;
    var dropped = false;
    var home = null;
    var boardEl = document.querySelector('.is-board');
    var allCards = function () { return Array.prototype.slice.call(boardEl.querySelectorAll('[data-card]')); };
    var unmark = function () {
      document.querySelectorAll('.is-col--over').forEach(function (col) { col.classList.remove('is-col--over'); });
    };
    // Nesting asks for a moment's hold: the card pulses for a second first, so a card only
    // passing over another is never nested by surprise.
    var nestTimer = null;
    var clearInto = function () {
      clearTimeout(nestTimer);
      document.querySelectorAll('.is-cardwrap--into, .is-cardwrap--wait').forEach(function (el) { el.classList.remove('is-cardwrap--into', 'is-cardwrap--wait'); });
    };
    // A card's sub-issues fold under it; which are open is kept for this tab.
    var OPEN = 'hw-card-subs';
    var openSubs = [];
    try { openSubs = JSON.parse(sessionStorage.getItem(OPEN) || '[]'); } catch (e) {}
    document.querySelectorAll('[data-card-subs]').forEach(function (toggle) {
      var id = toggle.getAttribute('data-card-subs');
      var list = document.querySelector('[data-card-subs-list="' + id + '"]');
      var set = function (open) {
        list.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      if (openSubs.indexOf(id) >= 0) set(true);
      toggle.addEventListener('click', function () {
        var open = list.hidden;
        set(open);
        openSubs = openSubs.filter(function (x) { return x !== id; });
        if (open) openSubs.push(id);
        try { sessionStorage.setItem(OPEN, JSON.stringify(openSubs)); } catch (e) {}
      });
    });
    // A sub-issue carried out: a stand-in card shows where it would land as its own issue.
    var lifted = null;
    document.addEventListener('dragstart', function (event) {
      var sub = event.target.closest && event.target.closest('[data-sub-row]');
      if (!sub) return;
      var wrap = sub.closest('[data-card]');
      var ghost = document.createElement('div');
      ghost.className = 'is-cardwrap is-cardwrap--carried is-cardwrap--ghost';
      ghost.setAttribute('data-card', sub.getAttribute('data-sub-row'));
      ghost.setAttribute('data-from', sub.getAttribute('data-from'));
      ghost.setAttribute('data-parent', sub.getAttribute('data-parent'));
      ghost.setAttribute('data-subs', '0');
      ghost.innerHTML = '<div class="is-card" style="height:56px"></div>';
      carried = ghost;
      lifted = sub;
      dropped = false;
      home = null;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', sub.getAttribute('data-sub-row'));
      if (event.dataTransfer.setDragImage) event.dataTransfer.setDragImage(sub, 16, 14);
      setTimeout(function () {
        if (carried !== ghost) return;
        sub.classList.add('is-card__sub--lifted');
        boardEl.classList.add('is-board--carrying');
        glideAside(allCards(), function () { wrap.parentElement.insertBefore(ghost, wrap.nextSibling); });
      }, 0);
    });
    document.addEventListener('dragstart', function (event) {
      if (event.target.closest && event.target.closest('[data-sub-row]')) return;
      var card = event.target.closest && event.target.closest('[data-issue][draggable]');
      if (!card) return;
      lifted = null;
      carried = card.closest('[data-card]') || card;
      dropped = false;
      home = { parent: carried.parentElement, next: carried.nextElementSibling };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', card.getAttribute('data-issue'));
      // After the browser has taken its picture of the card, its place shows as a soft slot.
      var it = carried;
      setTimeout(function () {
        if (carried !== it) return;
        it.classList.add('is-cardwrap--carried');
        boardEl.classList.add('is-board--carrying');
      }, 0);
    });
    document.addEventListener('dragend', function () {
      if (!carried) return;
      var was = carried;
      carried = null;
      was.classList.remove('is-cardwrap--carried');
      boardEl.classList.remove('is-board--carrying');
      unmark();
      clearInto();
      if (lifted) {
        lifted.classList.remove('is-card__sub--lifted');
        lifted = null;
        if (!dropped) glideAside(allCards(), function () { was.remove(); });
        return;
      }
      // Let go somewhere else: it glides back to where it was.
      if (!dropped && home && was.parentElement) {
        var spot = home;
        glideAside(allCards(), function () { spot.parent.insertBefore(was, spot.next && spot.next.parentElement === spot.parent ? spot.next : null); });
      }
    });
    document.addEventListener('dragover', function (event) {
      var col = event.target.closest && event.target.closest('[data-drop]');
      if (!col || !carried) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (!col.classList.contains('is-col--over')) { unmark(); col.classList.add('is-col--over'); }
      var stack = col.querySelector('.is-col__cards');
      if (!stack) return;
      var y = event.clientY;
      // Held over the middle of another card: it goes in as that card's sub-issue.
      var over = event.target.closest && event.target.closest('[data-card]');
      if (over && over !== carried && !over.classList.contains('is-cardwrap--ghost')) {
        var obox = layoutBox(over);
        var at = (y - obox.top) / Math.max(1, obox.height);
        var canNest = carried.getAttribute('data-subs') === '0' && carried.getAttribute('data-parent') !== over.getAttribute('data-card');
        if (canNest && at > 0.3 && at < 0.7) {
          if (!over.classList.contains('is-cardwrap--into') && !over.classList.contains('is-cardwrap--wait')) {
            clearInto();
            over.classList.add('is-cardwrap--wait');
            var waiting = over;
            nestTimer = setTimeout(function () {
              if (!waiting.classList.contains('is-cardwrap--wait')) return;
              waiting.classList.remove('is-cardwrap--wait');
              waiting.classList.add('is-cardwrap--into');
            }, 1000);
          }
          return;
        }
      }
      clearInto();
      // The carried card goes before the first card whose middle is below the pointer.
      var next = null;
      var cards = stack.querySelectorAll('[data-card]');
      for (var i = 0; i < cards.length; i++) {
        if (cards[i] === carried) continue;
        var box = layoutBox(cards[i]);
        if (box.top + box.height / 2 > y) { next = cards[i]; break; }
      }
      var after = carried.nextElementSibling;
      while (after && !after.hasAttribute('data-card')) after = after.nextElementSibling;
      if (carried.parentElement === stack && after === next) return;
      var it = carried;
      glideAside(allCards(), function () {
        // The New issue tile stays last: a card dropped at the end goes above it.
        stack.insertBefore(it, next || stack.querySelector('[data-col-new]'));
      });
    });
    document.addEventListener('drop', function (event) {
      var col = event.target.closest && event.target.closest('[data-drop]');
      if (!col || !carried) return;
      event.preventDefault();
      dropped = true;
      unmark();
      var id = carried.getAttribute('data-card');
      var fields = new URLSearchParams();
      var into = document.querySelector('.is-cardwrap--into');
      clearInto();
      if (into) {
        // Into another card: it becomes that issue's sub-issue, last among them.
        fields.append('ids', id);
        fields.append('parentId', into.getAttribute('data-card'));
        fields.append('moved', id);
        fields.append('back', move.elements.back.value);
        try { var keep = JSON.parse(sessionStorage.getItem(OPEN) || '[]'); keep.push(into.getAttribute('data-card')); sessionStorage.setItem(OPEN, JSON.stringify(keep)); } catch (e) {}
        fetch(move.action.replace(/\\/move$/, '/order'), { method: 'POST', credentials: 'same-origin', body: fields, redirect: 'follow' })
          .then(function (response) { window.location.href = response.url || window.location.href; })
          .catch(function () { window.location.reload(); });
        return;
      }
      // The board as it shows now, column by column: the new order.
      allCards().forEach(function (card) { fields.append('ids', card.getAttribute('data-card')); });
      fields.append('moved', id);
      var statusId = col.getAttribute('data-status');
      if (carried.getAttribute('data-from') !== statusId) fields.append('statusId', statusId);
      var back = new URL(move.elements.back.value, window.location.href);
      back.searchParams.set('sort', 'manual');
      fields.append('back', back.pathname + back.search);
      keepSort('manual');
      try { sessionStorage.setItem(GLIDE, JSON.stringify(rowsNow())); } catch (e) {}
      fetch(move.action.replace(/\\/move$/, '/order'), { method: 'POST', credentials: 'same-origin', body: fields, redirect: 'follow' })
        .then(function (response) { window.location.href = response.url || window.location.href; })
        .catch(function () { window.location.reload(); });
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
    // A description being typed is kept through anything that reloads the page (a new
    // assignee, status or due date), and comes back open with the cursor at its end.
    var draftKey = field.tagName === 'TEXTAREA' ? 'hw-desc-draft:' + form.getAttribute('action') : null;
    var forget = function () { if (draftKey) try { sessionStorage.removeItem(draftKey); } catch (e) {} };
    if (draftKey) {
      field.addEventListener('input', function () {
        try {
          if (field.value !== original) sessionStorage.setItem(draftKey, field.value);
          else sessionStorage.removeItem(draftKey);
        } catch (e) {}
      });
      try {
        var kept = sessionStorage.getItem(draftKey);
        if (kept !== null && kept !== original) { field.value = kept; details.open = true; }
        else forget();
      } catch (e) {}
    }
    var close = function () { forget(); field.value = original; details.open = false; };
    // The description saves itself a moment after typing stops, and when the field is left;
    // Done (or Escape) shows it saved. The heading says whether what is shown is saved.
    var state = draftKey && details.closest('.is-section') && details.closest('.is-section').querySelector('[data-save-state]');
    var autoTimer = null;
    var autoBusy = false;
    var shown = function (text, kind) {
      if (!state) return;
      state.textContent = text;
      state.className = 'is-save-state' + (kind ? ' is-save-state--' + kind : '');
    };
    var autosave = function () {
      clearTimeout(autoTimer);
      if (!draftKey || autoBusy || field.value === original) return;
      var value = field.value;
      autoBusy = true;
      shown('Saving…', '');
      var body = new URLSearchParams(new FormData(form));
      fetch(form.getAttribute('action'), { method: 'POST', credentials: 'same-origin', body: body, redirect: 'follow' })
        .then(function (response) {
          if (!response.ok) throw new Error('not saved');
          original = value;
          forget();
          shown(field.value === original ? 'Saved' : 'Unsaved changes', field.value === original ? 'saved' : 'dirty');
        })
        .catch(function () { shown('Not saved', 'failed'); })
        .then(function () {
          autoBusy = false;
          if (field.value !== original) autoTimer = setTimeout(autosave, 900);
        });
    };
    if (draftKey) {
      field.addEventListener('input', function () {
        if (field.value === original) { clearTimeout(autoTimer); shown('Saved', 'saved'); return; }
        shown('Unsaved changes', 'dirty');
        clearTimeout(autoTimer);
        autoTimer = setTimeout(autosave, 900);
      });
      field.addEventListener('blur', function () { if (!sending) autosave(); });
    }
    details.addEventListener('toggle', function () {
      if (!details.open) return;
      field.focus();
      var at = caret === null ? field.value.length : Math.min(caret, field.value.length);
      field.setSelectionRange(at, at);
    });
    var sending = false;
    form.addEventListener('submit', function () { sending = true; clearTimeout(autoTimer); forget(); });
    field.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !document.querySelector('.hw-mentions')) {
        event.preventDefault(); event.stopPropagation();
        if (draftKey) { clearTimeout(autoTimer); if (form.requestSubmit) form.requestSubmit(); else form.submit(); return; }
        close();
      } else if (event.key === 'Enter' && (field.tagName === 'INPUT' || event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (draftKey) { form.requestSubmit(); return; }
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

  // Search: the icon slides a field open below the title row and puts the cursor in it; pressing
  // it again (or Escape in an empty field) closes it, and a search that was on is cleared.
  var searchButton = document.querySelector('[data-is-search]');
  var searchBar = document.getElementById('is-searchbar');
  if (searchButton && searchBar) {
    var searchField = searchBar.querySelector('input[type=search]');
    var setSearch = function (open) {
      searchBar.classList.toggle('is-searchbar--open', open);
      searchBar.firstElementChild.toggleAttribute('inert', !open);
      searchButton.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { if (searchField) searchField.focus({ preventScroll: true }); return; }
      searchButton.focus();
      var clear = searchButton.getAttribute('data-clear');
      if (clear) window.location.href = clear;
    };
    searchButton.addEventListener('click', function () {
      setSearch(searchButton.getAttribute('aria-expanded') !== 'true');
    });
    if (searchField) searchField.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !searchField.value) { event.preventDefault(); event.stopPropagation(); setSearch(false); }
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
    document.querySelectorAll('tr[data-issue-row], [data-card]').forEach(function (row) {
      if (row.hidden) return;
      var box = row.getBoundingClientRect();
      // Where it rests, leaving out a glide it is in the middle of.
      var t = getComputedStyle(row).transform;
      var m = t && t !== 'none' && window.DOMMatrixReadOnly ? new DOMMatrixReadOnly(t) : null;
      out[row.getAttribute('data-issue-row') || row.getAttribute('data-card')] = {
        x: box.left + window.scrollX - (m ? m.m41 : 0),
        y: box.top + window.scrollY - (m ? m.m42 : 0)
      };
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
      var row = document.querySelector('tr[data-issue-row="' + id + '"], [data-card="' + id + '"]');
      if (!row) return;
      if (was[id] === undefined || typeof was[id] !== 'object') {
        row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-in-out' });
        return;
      }
      var dx = was[id].x - now[id].x;
      var dy = was[id].y - now[id].y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      row.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22,.61,.36,1)' });
    });
  })();

  // Dragging rows in the list. While a row is carried the others make room for it, so the list
  // shows where it will land; dropped, it stays there (and the list keeps "Your order"). Held
  // over the middle of an issue, it becomes that issue's sub-issue; among an issue's sub-issues
  // it joins them; a sub-issue carried out to the top is its own issue again.
  var listBox = document.querySelector('[data-issue-order]');
  if (listBox) {
    var table = listBox.querySelector('table');
    var body = table.querySelector('tbody') || table;
    var carriedRow = null;
    var rowDropped = false;
    var order = listBox.getAttribute('data-issue-order');
    var rows = function () { return Array.prototype.slice.call(body.querySelectorAll('tr[data-issue-row]')); };
    var shownRows = function () { return rows().filter(function (r) { return !r.hidden; }); };
    var isSub = function (row) { return Boolean(row && row.hasAttribute('data-parent')); };
    var carries = function (row) {
      return !isSub(row) && body.querySelector('tr[data-parent="' + row.getAttribute('data-issue-row') + '"]') !== null;
    };
    var clearInto = function () {
      table.querySelectorAll('.drop-into').forEach(function (row) { row.classList.remove('drop-into'); });
    };
    /** The next row that shows, after this one (and after the carried row). */
    var nextShown = function (row) {
      var el = row.nextElementSibling;
      while (el && (el.hidden || el === carriedRow)) el = el.nextElementSibling;
      return el;
    };
    /** Puts the carried row before ref, under parent (or at the top level). */
    var moveTo = function (ref, parent) {
      var row = carriedRow;
      if (nextShown(row) === ref && row.nextElementSibling === ref && (row.getAttribute('data-parent') || null) === parent) return;
      glideAside(shownRows(), function () {
        body.insertBefore(row, ref);
        if (parent) { row.setAttribute('data-parent', parent); row.classList.add('is-row--sub'); }
        else { row.removeAttribute('data-parent'); row.classList.remove('is-row--sub'); }
      });
    };
    var send = function (fields) {
      var data = new URLSearchParams();
      Object.keys(fields).forEach(function (key) {
        [].concat(fields[key]).forEach(function (value) { data.append(key, value); });
      });
      try { sessionStorage.setItem(GLIDE, JSON.stringify(rowsNow())); } catch (e) {}
      return fetch(order, { method: 'POST', credentials: 'same-origin', body: data, redirect: 'follow' })
        .then(function (response) { window.location.href = response.url || window.location.href; })
        .catch(function () { window.location.reload(); });
    };
    var home = null;
    table.addEventListener('dragstart', function (event) {
      var row = event.target.closest && event.target.closest('tr[draggable="true"]');
      if (!row) return;
      carriedRow = row;
      rowDropped = false;
      home = { parent: row.getAttribute('data-parent'), ids: levelIds(row.getAttribute('data-parent')) };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', row.getAttribute('data-issue-row'));
      // After the browser has taken its picture of the row. An open issue's sub-issues go with
      // it, so they fold away while it is carried.
      setTimeout(function () {
        if (carriedRow !== row) return;
        row.classList.add('is-row--dragging');
        table.classList.add('is-dragging');
        var subs = body.querySelectorAll('tr[data-parent="' + row.getAttribute('data-issue-row') + '"]:not([hidden])');
        if (subs.length) glideAside(shownRows(), function () { subs.forEach(function (r) { r.hidden = true; r.setAttribute('data-folded', ''); }); });
      }, 0);
    });
    table.addEventListener('dragend', function () {
      var was = carriedRow;
      if (!was) return;
      carriedRow = null;
      was.classList.remove('is-row--dragging');
      table.classList.remove('is-dragging');
      clearInto();
      // Let go somewhere else: the list comes back as it was.
      if (!rowDropped) window.location.reload();
    });
    table.addEventListener('dragover', function (event) {
      if (!carriedRow) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      var row = event.target.closest && event.target.closest('tr[data-issue-row]');
      if (!row || row === carriedRow) { clearInto(); return; }
      var moved = carriedRow;
      var big = carries(moved);
      var box = layoutBox(row);
      var at = (event.clientY - box.top) / Math.max(1, box.height);
      var targetSub = isSub(row);
      var id = row.getAttribute('data-issue-row');
      var canNest = !targetSub && !big && moved.getAttribute('data-parent') !== id;
      if (canNest && at > 0.3 && at < 0.7) {
        if (row.classList.contains('drop-into')) return;
        clearInto();
        row.classList.add('drop-into');
        return;
      }
      clearInto();
      if (at < 0.5) {
        // Before a sub-issue is among its parent's sub-issues.
        if (targetSub && big) return;
        return moveTo(row, targetSub ? row.getAttribute('data-parent') : null);
      }
      // After an issue whose sub-issues show is first among them.
      var next = nextShown(row);
      var parent = targetSub ? row.getAttribute('data-parent') : isSub(next) ? id : null;
      if (parent && big) return;
      moveTo(next, parent);
    });
    /** One level of the list, as it shows now: the top, or one issue's sub-issues. */
    var levelIds = function (parent) {
      return rows()
        .filter(function (r) { return parent ? r.getAttribute('data-parent') === parent : !isSub(r); })
        .map(function (r) { return r.getAttribute('data-issue-row'); });
    };
    table.addEventListener('drop', function (event) {
      if (!carriedRow) return;
      event.preventDefault();
      rowDropped = true;
      var moved = carriedRow.getAttribute('data-issue-row');
      var into = table.querySelector('.drop-into');
      clearInto();
      if (into) {
        var target = into.getAttribute('data-issue-row');
        try { sessionStorage.setItem('hw-issue-open-' + target, '1'); } catch (e) {}
        // It goes last among that issue's sub-issues.
        var under = levelIds(target).filter(function (x) { return x !== moved; });
        under.push(moved);
        return send({ ids: under, parentId: target, moved: moved });
      }
      var parent = carriedRow.getAttribute('data-parent') || null;
      var ids = levelIds(parent);
      // Put down where it was picked up: nothing changes.
      if (parent === home.parent && ids.join() === home.ids.join()) {
        var it = carriedRow;
        glideAside(rows(), function () {
          body.querySelectorAll('tr[data-folded]').forEach(function (r) { r.hidden = false; r.removeAttribute('data-folded'); });
          // A folded issue's sub-issues come back right under it.
          var after = it;
          body.querySelectorAll('tr[data-parent="' + moved + '"]').forEach(function (r) { after.after(r); after = r; });
        });
        return;
      }
      if (parent) {
        try { sessionStorage.setItem('hw-issue-open-' + parent, '1'); } catch (e) {}
      } else keepSort('manual');
      send({ ids: ids, parentId: parent || '', moved: moved });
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

  // # to link an issue, @ to tag someone.
  if (!api || !window.fetch) return;
  var pageEl = document.querySelector('.is-page');
  var people = [];
  try { people = JSON.parse((pageEl && pageEl.getAttribute('data-people')) || '[]'); } catch (e) {}
  var menu = null;
  var active = -1;
  var timer = null;
  function closeMenu() { if (menu) menu.remove(); menu = null; active = -1; }
  function initials(name) {
    return name.split(/s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('') || '?';
  }
  function tokenAt(field) {
    // "Add an existing issue": the whole box is the search, by name or ID.
    if (field.hasAttribute('data-issue-find')) return { start: 0, text: field.value.replace(/^#/, ''), whole: true };
    var upto = field.value.slice(0, field.selectionStart);
    var match = /(^|[\\s(,])#([A-Za-z0-9-]{0,20})$/.exec(upto);
    if (match) return { start: upto.length - match[2].length - 1, text: match[2] };
    // @ tags someone, in a description or comment.
    var tag = field.tagName === 'TEXTAREA' && people.length && /(^|[\\s(,])@([^\\s@#]{0,30})$/.exec(upto);
    return tag ? { start: upto.length - tag[2].length - 1, text: tag[2], person: true } : null;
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
    var insert = (item.person ? '@' + item.title : '#' + item.key) + ' ';
    field.value = before + insert + after;
    var at = before.length + insert.length;
    field.setSelectionRange(at, at);
    field.focus();
    closeMenu();
    field.dispatchEvent(new Event('input', { bubbles: true }));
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
      key.className = item.person ? 'is-who__dot' : 'is-key';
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
    if (token.person) {
      var q = token.text.toLowerCase();
      var found = people
        .filter(function (p) { return p.name.toLowerCase().split(/s+/).some(function (w) { return w.indexOf(q) === 0; }) || p.name.toLowerCase().indexOf(q) === 0; })
        .slice(0, 8)
        .map(function (p) { return { person: true, key: initials(p.name), title: p.name }; });
      if (found.length) show(field, found); else closeMenu();
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(function () {
      var url = api + '/admin/issues/search?q=' + encodeURIComponent(token.text) +
        (field.getAttribute('data-except') ? '&except=' + encodeURIComponent(field.getAttribute('data-except')) : '') +
        (field.hasAttribute('data-free') ? '&free=1' : '');
      fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' } })
        .then(function (response) { return response.ok ? response.json() : { issues: [] }; })
        .then(function (data) {
          // Still typing that same #ID (not something since): its matches show.
          var now = tokenAt(field);
          if (document.activeElement === field && now && !now.person && now.text === token.text) show(field, data.issues || []);
        })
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
  // While typing, a known #ID shows as a purple chip and an @Name as a blue tag. The text is
  // drawn again on a copy laid exactly over the box, whose own text is see-through (its caret
  // and selection are not), so the box still edits plainly. Each #ID is looked up once.
  var known = {};
  var namesByLength = people.map(function (p) { return p.name; }).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
  function escapeHtml(text) {
    return text.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function lookUp(key, field) {
    if (known[key] !== undefined) return;
    known[key] = 'asking';
    fetch(api + '/admin/issues/search?q=' + encodeURIComponent(key), { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(function (response) { return response.ok ? response.json() : { issues: [] }; })
      .then(function (data) {
        known[key] = (data.issues || []).some(function (i) { return i.key === key; });
        paint(field);
      })
      .catch(function () { known[key] = false; });
  }
  function marked(field) {
    var text = field.value;
    var out = '';
    var i = 0;
    var ref = /#([A-Z][A-Z0-9]{0,9}-\\d{1,7})\\b/y;
    while (i < text.length) {
      var c = text[i];
      var before = i === 0 ? '' : text[i - 1];
      var boundary = !before || !/[\\w@#]/.test(before);
      if (c === '#' && boundary) {
        ref.lastIndex = i;
        var m = ref.exec(text);
        // The one being typed lights up once finished.
        if (m && !(field === document.activeElement && field.selectionStart === i + m[0].length && i + m[0].length === text.length)) {
          lookUp(m[1], field);
          if (known[m[1]] === true) {
            out += '<mark class="hw-hl__ref">' + escapeHtml(m[0]) + '</mark>';
            i += m[0].length;
            continue;
          }
        }
      }
      if (c === '@' && boundary) {
        var name = null;
        for (var n = 0; n < namesByLength.length; n++) {
          var candidate = namesByLength[n];
          if (text.substr(i + 1, candidate.length) === candidate && !/\\w/.test(text.charAt(i + 1 + candidate.length) || ' ')) { name = candidate; break; }
        }
        if (name) {
          out += '<mark class="hw-hl__tag">' + escapeHtml('@' + name) + '</mark>';
          i += name.length + 1;
          continue;
        }
      }
      out += escapeHtml(c);
      i++;
    }
    // A last line break still takes a line.
    return out + (text.slice(-1) === '\\n' ? ' ' : '');
  }
  function paint(field) {
    var back = field.__hwBack;
    if (!back) return;
    var style = getComputedStyle(field);
    ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'textIndent', 'tabSize', 'borderRadius'].forEach(function (prop) {
      back.style[prop] = style[prop];
    });
    var bl = parseFloat(style.borderLeftWidth) || 0;
    var bt = parseFloat(style.borderTopWidth) || 0;
    back.style.left = (field.offsetLeft + bl) + 'px';
    back.style.top = (field.offsetTop + bt) + 'px';
    back.style.width = field.clientWidth + 'px';
    back.style.height = field.clientHeight + 'px';
    back.style.boxSizing = 'border-box';
    back.innerHTML = marked(field);
    back.scrollTop = field.scrollTop;
  }
  function highlight(field) {
    if (field.__hwBack || !field.parentNode) return;
    var wrap = document.createElement('div');
    wrap.className = 'hw-hl';
    var back = document.createElement('div');
    back.className = 'hw-hl__back';
    back.setAttribute('aria-hidden', 'true');
    field.parentNode.insertBefore(wrap, field);
    wrap.appendChild(back);
    wrap.appendChild(field);
    field.classList.add('hw-hl__field');
    field.__hwBack = back;
    var again = function () { paint(field); };
    field.addEventListener('input', again);
    field.addEventListener('focus', again);
    field.addEventListener('blur', again);
    field.addEventListener('keyup', again);
    field.addEventListener('scroll', function () { back.scrollTop = field.scrollTop; });
    if (window.ResizeObserver) new ResizeObserver(again).observe(field);
    paint(field);
  }
  document.querySelectorAll('textarea[data-issue-mentions]').forEach(highlight);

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

    // A column is carried by its title area, like a card: the others glide aside to show where
    // it lands, and letting go anywhere off the board puts every column back.
    var movingCol = null;
    var carriedCol = null;
    var startCols = [];
    var colDropped = false;
    var colsNow = function () { return Array.prototype.slice.call(board.querySelectorAll('.is-col[data-status]')); };
    board.addEventListener('dragstart', function (event) {
      var head = event.target.closest && event.target.closest('[data-col-drag]');
      if (!head || event.target.closest('[data-issue]') || event.target.closest('input')) return;
      var col = head.closest('.is-col');
      movingCol = head.getAttribute('data-col-drag');
      carriedCol = col;
      startCols = colsNow();
      colDropped = false;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('application/x-helpwell-column', movingCol);
      var box = col.getBoundingClientRect();
      if (event.dataTransfer.setDragImage) event.dataTransfer.setDragImage(col, Math.max(0, event.clientX - box.left), Math.max(0, event.clientY - box.top));
      // After the browser has taken its picture of the column, its place shows as a soft slot.
      setTimeout(function () {
        if (carriedCol !== col) return;
        col.classList.add('is-col--moving');
        board.classList.add('is-board--carrying-col');
      }, 0);
    });
    board.addEventListener('dragend', function () {
      if (!carriedCol) return;
      var was = carriedCol;
      carriedCol = null;
      movingCol = null;
      was.classList.remove('is-col--moving');
      board.classList.remove('is-board--carrying-col');
      if (!colDropped) {
        var tail = board.querySelector('[data-col-add]');
        glideAside(colsNow(), function () { startCols.forEach(function (c) { board.insertBefore(c, tail); }); });
      }
    });
    board.addEventListener('dragover', function (event) {
      if (!movingCol || !carriedCol) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      // The carried column goes before the first column whose middle is right of the pointer.
      var x = event.clientX;
      var cols = colsNow();
      var next = null;
      for (var i = 0; i < cols.length; i++) {
        if (cols[i] === carriedCol) continue;
        var box = layoutBox(cols[i]);
        if (box.left + box.width / 2 > x) { next = cols[i]; break; }
      }
      var after = carriedCol.nextElementSibling;
      while (after && !(after.classList.contains('is-col') && after.hasAttribute('data-status'))) after = after.nextElementSibling;
      if (after === next) return;
      var it = carriedCol;
      glideAside(cols, function () { board.insertBefore(it, next || board.querySelector('[data-col-add]')); });
    });
    board.addEventListener('drop', function (event) {
      if (!movingCol || !carriedCol) return;
      event.preventDefault();
      event.stopPropagation();
      colDropped = true;
      var now = shownIds();
      var before = startCols.map(function (c) { return c.getAttribute('data-status'); });
      movingCol = null;
      if (now.join() === before.join()) return;
      // The shown columns take their new order in the places they held; hidden ones stay put.
      var byId = {};
      statuses.forEach(function (st) { byId[st.id] = st; });
      var k = 0;
      statuses = statuses.map(function (st) { return before.indexOf(st.id) >= 0 ? byId[now[k++]] : st; });
      save();
    });
  }

  // The New issue tile at the foot of a column opens a name field in place: Enter adds the issue
  // to that column, and the field opens again for the next one; Escape, or leaving it empty,
  // closes it.
  var QUICK = 'hw-quick-col';
  var openQuick = function (tile) {
    var form = tile.nextElementSibling;
    if (!form || !form.hasAttribute('data-col-quick')) return;
    tile.hidden = true;
    form.hidden = false;
    var field = form.querySelector('textarea');
    field.focus();
    form.scrollIntoView({ block: 'nearest' });
  };
  var closeQuick = function (form) {
    if (form.hidden) return;
    form.hidden = true;
    form.previousElementSibling.hidden = false;
    try { sessionStorage.removeItem(QUICK); } catch (e) {}
  };
  document.querySelectorAll('[data-col-quick]').forEach(function (form) {
    var field = form.querySelector('textarea');
    var tile = form.previousElementSibling;
    tile.addEventListener('click', function () { openQuick(tile); });
    form.addEventListener('submit', function (event) {
      if (!field.value.trim()) { event.preventDefault(); return; }
      try { sessionStorage.setItem(QUICK, form.querySelector('input[name="statusId"]').value); } catch (e) {}
    });
    field.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (form.requestSubmit) form.requestSubmit(); else form.submit();
      }
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeQuick(form); }
    });
    form.querySelector('[data-quick-close]').addEventListener('click', function () { closeQuick(form); });
    field.addEventListener('blur', function () {
      setTimeout(function () { if (!field.value.trim() && !form.contains(document.activeElement)) closeQuick(form); }, 120);
    });
  });
  try {
    var again = sessionStorage.getItem(QUICK);
    if (again) {
      sessionStorage.removeItem(QUICK);
      var stay = document.querySelector('.is-col[data-status="' + again + '"] [data-col-new]');
      if (stay) openQuick(stay);
    }
  } catch (e) {}
})();
`;
