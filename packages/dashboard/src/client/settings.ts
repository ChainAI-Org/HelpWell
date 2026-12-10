/**
 * The two Settings scripts that go beyond the shell's island.
 */

/**
 * What the API itself says about the widget's outside dependencies (`GET
 * /admin/widget/checks`, from the `data-widget-checks` holder), written over
 * the page's own best guess.
 */
export const WIDGET_CHECKS_JS = `
(function () {
  var holder = document.querySelector('[data-widget-checks]');
  if (!holder || !window.fetch) return;
  var PROVIDERS = { statuspage: 1, instatus: 1, betterstack: 1 };
  function say(kind, text, tone) {
    document.querySelectorAll('[data-check="' + kind + '"]').forEach(function (el) {
      el.textContent = text;
      el.hidden = false;
      if (tone) el.setAttribute('data-tone', tone);
    });
  }
  function run() {
    fetch(holder.getAttribute('data-widget-checks'), { credentials: 'include' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data) return;
        var bot = data.botCheck || {};
        if (bot.secretEnv) {
          document.querySelectorAll('[data-secret-env="' + bot.secretEnv + '"] [data-secret-state]').forEach(function (el) {
            var pill = document.createElement('span');
            pill.className = 'db-pill db-pill--' + (bot.secretSet ? 'good' : 'neutral');
            pill.textContent = bot.secretSet ? (bot.secretSource === 'config' ? 'Set: yes, in code' : 'Set: yes') : 'Set: no';
            el.replaceChildren(pill);
          });
        }
        say('botcheck', !bot.requested
          ? 'Off: no challenge is shown.'
          : bot.active
            ? 'On: new conversations need a passed challenge.'
            : 'Asked for, but not running: ' + (!bot.siteKey ? 'the site key is missing' : 'the secret key is not set where the API runs') + '.',
          bot.requested && !bot.active ? 'warn' : null);
        var status = data.status || {};
        // Which service the page is on, so its logo can mark the Status page block.
        var provider = status.readable && PROVIDERS[status.source] ? status.source : '';
        if (provider) document.documentElement.setAttribute('data-status-provider', provider);
        else document.documentElement.removeAttribute('data-status-provider');
        document.querySelectorAll('[data-status-provider-chip]').forEach(function (el) {
          if (el.getAttribute('data-status-provider-chip') === provider) el.setAttribute('data-on', '');
          else el.removeAttribute('data-on');
        });
        if (status.mode === 'manual' || status.url) {
          say('status', status.mode === 'manual'
            ? 'Showing: ' + (status.message || status.level)
            : status.readable
              ? 'Live now: ' + status.message
              : 'Shows as a Status link.');
          document.querySelectorAll('[data-check="status"]').forEach(function (el) {
            if (status.level && (status.mode === 'manual' || status.readable)) el.setAttribute('data-level', status.level);
            else el.removeAttribute('data-level');
          });
        } else {
          document.querySelectorAll('[data-check="status"]').forEach(function (el) { el.hidden = true; });
        }
      })
      .catch(function () {});
  }
  run();
  // The Status page tab's own "Set it by hand" fields (the widget stages script does this there).
  var tab = document.querySelector('.wg-status-tab');
  if (tab) {
    var follow = function () {
      tab.querySelectorAll('[data-show-when]').forEach(function (el) {
        var rule = el.getAttribute('data-show-when').split('=');
        var chosen = tab.querySelector('input[name="' + rule[0] + '"]:checked');
        el.hidden = !chosen || chosen.value !== rule[1];
      });
    };
    follow();
    tab.addEventListener('change', follow);
  }
  // Once a status change has saved, check again.
  var again = null;
  document.addEventListener('change', function (event) {
    var target = event.target;
    var patch = target && target.getAttribute && target.getAttribute('data-patch');
    if (!patch || (patch !== 'widget.statusUrl' && patch.indexOf('widget.status.') !== 0)) return;
    clearTimeout(again);
    again = setTimeout(run, 1200);
  });
})();
`;

/**
 * The Home screen's blocks: the default set and page versions. Each block list
 * keeps its JSON in step with its rows; the default set writes its hidden
 * input, the versions write theirs together (`widget.home.pages`), and the
 * change fired on either is what the island saves. Rows open and fold, move,
 * go, and come from the Add chips' templates; a new page version starts as a
 * copy of the default set, so swapping one block for another is one remove
 * and one add. A webinar's start is edited in the admin's own time and kept
 * as ISO 8601, so every visitor sees it in theirs. Everything is delegated,
 * so rows and versions added later work the same.
 */
export const HOME_BLOCKS_JS = `
(function () {
  var root = document.querySelector('[data-versions]');
  if (!root) return;
  var store = root.querySelector('[data-versions-store]');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toLocal(iso) {
    var d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function toIso(local) {
    if (!local) return '';
    var d = new Date(local);
    return isNaN(d.getTime()) ? '' : d.toISOString();
  }
  function prepare(scope) {
    scope.querySelectorAll('[data-kind="datetime"][data-iso]').forEach(function (el) {
      if (!el.value) el.value = toLocal(el.getAttribute('data-iso'));
    });
    scope.querySelectorAll('.db-blocks__row').forEach(articleMode);
  }
  function setPath(target, path, value) {
    var keys = path.split('.');
    var node = target;
    for (var i = 0; i < keys.length - 1; i++) {
      if (!node[keys[i]] || typeof node[keys[i]] !== 'object') node[keys[i]] = {};
      node = node[keys[i]];
    }
    node[keys[keys.length - 1]] = value;
  }
  // An articles block shows the list settings or the picker, by "Which articles".
  function articleMode(row) {
    var mode = row.querySelector('[data-field="_mode"]');
    if (!mode) return;
    row.querySelectorAll('[data-article-mode]').forEach(function (el) {
      el.hidden = el.getAttribute('data-article-mode') !== (mode.value === 'pick' ? 'pick' : 'list');
    });
  }
  function read(row) {
    var block = JSON.parse(row.getAttribute('data-block'));
    row.querySelectorAll('[data-field]').forEach(function (el) {
      var kind = el.getAttribute('data-kind');
      var value = el.value;
      if (kind === 'number') {
        if (String(value).trim() === '' || !isFinite(Number(value))) return;
        value = Number(value);
      } else if (kind === 'list') {
        value = value.split(/[,\\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
      } else if (kind === 'checks') {
        var before = block.slugs || [];
        var ticked = Array.prototype.map.call(el.querySelectorAll('input:checked'), function (box) { return box.value; });
        // In the order ticked: what was picked keeps its place, new picks go last.
        value = before.filter(function (slug) { return ticked.indexOf(slug) !== -1; })
          .concat(ticked.filter(function (slug) { return before.indexOf(slug) === -1; }));
      } else if (kind === 'datetime') {
        value = toIso(value);
      } else if (kind === 'links') {
        value = value.split('\\n').map(function (line) {
          var parts = line.split('|').map(function (s) { return s.trim(); });
          return parts[0] && parts[1] ? { label: parts[0], url: parts[1], icon: parts[2] || '' } : null;
        }).filter(Boolean);
      }
      setPath(block, el.getAttribute('data-field'), value);
    });
    if (block.type === 'articles' && '_mode' in block) {
      if (block._mode === 'pick') {
        block.collection = '';
        block.limit = Math.min(10, Math.max(block.slugs.length, 1));
      } else {
        block.slugs = [];
        block.sort = block._mode === 'latest' ? 'latest' : 'order';
      }
      delete block._mode;
    }
    if (block.pages && !(block.pages.include || []).length && !(block.pages.exclude || []).length) delete block.pages;
    row.setAttribute('data-block', JSON.stringify(block));
    label(row, block);
    return block;
  }
  function label(row, block) {
    var own = row.querySelector('.db-blocks__own');
    var title = typeof block.title === 'string' ? block.title.trim() : '';
    var name = row.querySelector('.db-blocks__name');
    if (!name) return;
    if (title && !own) {
      own = document.createElement('span');
      own.className = 'db-blocks__own';
      name.appendChild(own);
    }
    if (own) { own.textContent = title; own.hidden = !title; }
  }
  function blocksOf(editor) {
    return Array.prototype.map.call(editor.querySelector('.db-blocks__list').children, read);
  }
  function fire(input) { input.dispatchEvent(new Event('change', { bubbles: true })); }
  function saveVersions() {
    var versions = Array.prototype.filter.call(root.querySelectorAll('[data-version]'), function (panel) {
      return panel.getAttribute('data-version') !== 'default' && !panel.closest('template');
    }).map(function (panel) {
      var match = [];
      try { match = JSON.parse(panel.querySelector('[data-version-field="match"]').value || '[]'); } catch (e) {}
      return {
        id: panel.getAttribute('data-version'),
        name: panel.querySelector('[data-version-field="name"]').value.trim(),
        match: match,
        blocks: blocksOf(panel.querySelector('.db-blocks')),
      };
    });
    store.value = JSON.stringify(versions);
    fire(store);
  }
  // The Add chips of blocks that appear once leave the row while one is there.
  function addKey(block) {
    if (!block) return null;
    if (block.type === 'articles') return (block.slugs || []).length ? 'picked' : block.sort === 'latest' ? 'latest' : 'popular';
    return ['updates', 'search', 'newConversation', 'conversation', 'status'].indexOf(block.type) !== -1 ? block.type : null;
  }
  function syncAdds(editor, blocks) {
    var present = blocks.map(addKey);
    editor.querySelectorAll('[data-block-once]').forEach(function (chip) {
      chip.hidden = present.indexOf(chip.getAttribute('data-block-add')) !== -1;
    });
  }
  function save(editor) {
    var blocks = blocksOf(editor);
    syncAdds(editor, blocks);
    var empty = editor.querySelector('.db-blocks__empty');
    if (empty) empty.hidden = blocks.length > 0;
    var id = editor.getAttribute('data-blocks');
    if (id) {
      var input = document.getElementById(id);
      input.value = JSON.stringify(blocks);
      fire(input);
    } else saveVersions();
  }
  function toggle(row, open) {
    var button = row.querySelector('[data-block-toggle]');
    if (open) row.setAttribute('data-open', ''); else row.removeAttribute('data-open');
    if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function tell(version) {
    if (window.parent === window) return;
    try { window.parent.postMessage({ type: 'helpwell:widget-settings', stage: 'home', version: version }, location.origin); } catch (e) {}
  }
  // Up to SHOWN page versions sit in the row (and the open one, wherever it is);
  // the rest are "+ N more", a menu with a search at the top.
  var SHOWN = 4;
  var more = root.querySelector('[data-version-more]');
  var menu = root.querySelector('[data-version-menu]');
  var search = root.querySelector('[data-version-search]');
  function versionTabs() {
    return Array.prototype.filter.call(root.querySelectorAll('[data-version-tab]'), function (tab) {
      return tab.getAttribute('data-version-tab') !== 'default';
    });
  }
  function layoutTabs() {
    if (!more) return;
    var current = root.getAttribute('data-version-current');
    var hidden = 0;
    versionTabs().forEach(function (tab, index) {
      var away = index >= SHOWN && tab.getAttribute('data-version-tab') !== current;
      tab.hidden = away;
      if (away) hidden++;
    });
    more.hidden = hidden === 0;
    more.querySelector('[data-version-more-count]').textContent = '+ ' + hidden + ' more';
    if (!hidden) openMenu(false);
  }
  function fillMenu() {
    var words = String(search.value || '').toLowerCase().split(/\\s+/).filter(Boolean);
    var list = menu.querySelector('[data-version-menu-list]');
    list.replaceChildren();
    var current = root.getAttribute('data-version-current');
    versionTabs().forEach(function (tab) {
      var name = tab.textContent.trim();
      var low = name.toLowerCase();
      if (!words.every(function (word) { return low.indexOf(word) !== -1; })) return;
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'wg-vmenu__item';
      item.setAttribute('data-version-pick', tab.getAttribute('data-version-tab'));
      if (tab.getAttribute('data-version-tab') === current) item.setAttribute('aria-current', 'true');
      item.textContent = name;
      list.appendChild(item);
    });
    menu.querySelector('[data-version-menu-empty]').hidden = list.children.length > 0;
  }
  function openMenu(open) {
    if (!menu) return;
    menu.hidden = !open;
    more.querySelector('[data-version-more-toggle]').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { search.value = ''; fillMenu(); search.focus(); }
  }
  if (menu) {
    search.addEventListener('input', fillMenu);
    menu.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { openMenu(false); more.querySelector('[data-version-more-toggle]').focus(); }
      if (event.key === 'Enter' && event.target === search) {
        event.preventDefault();
        var first = menu.querySelector('[data-version-pick]');
        if (first) first.click();
      }
    });
    document.addEventListener('click', function (event) {
      if (!menu.hidden && !event.target.closest('[data-version-more]')) openMenu(false);
    });
  }
  function select(id) {
    root.querySelectorAll('[data-version-tab]').forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.getAttribute('data-version-tab') === id ? 'true' : 'false');
    });
    root.querySelectorAll('[data-version]').forEach(function (panel) {
      if (panel.closest('template')) return;
      panel.hidden = panel.getAttribute('data-version') !== id;
    });
    root.setAttribute('data-version-current', id);
    layoutTabs();
    tell(id);
  }
  root.addEventListener('helpwell:stage-shown', function () { tell(root.getAttribute('data-version-current') || 'default'); });
  root.setAttribute('data-ready', '');
  root.setAttribute('data-version-current', 'default');
  prepare(root);
  layoutTabs();

  root.addEventListener('input', function (event) {
    var filter = event.target.closest('[data-pick-filter]');
    if (filter) {
      var words = filter.value.toLowerCase().split(/\\s+/).filter(Boolean);
      filter.closest('.wg-pick').querySelectorAll('[data-pick-text]').forEach(function (row) {
        var text = row.getAttribute('data-pick-text');
        row.hidden = !words.every(function (word) { return text.indexOf(word) !== -1; });
      });
      return;
    }
    var name = event.target.closest('[data-version-field="name"]');
    if (name) {
      var tab = root.querySelector('[data-version-tab="' + name.closest('[data-version]').getAttribute('data-version') + '"] [data-version-label]');
      if (tab) tab.textContent = name.value.trim() || 'Untitled page';
    }
  });
  root.addEventListener('change', function (event) {
    if (event.target.closest('[data-pick-filter]')) return;
    var field = event.target.closest('[data-field]');
    if (field) {
      if (field.getAttribute('data-field') === '_mode') articleMode(field.closest('.db-blocks__row'));
      save(field.closest('.db-blocks'));
      return;
    }
    if (event.target.closest('[data-version-field]')) saveVersions();
  });
  root.addEventListener('click', function (event) {
    var tab = event.target.closest('[data-version-tab]');
    if (tab) { select(tab.getAttribute('data-version-tab')); return; }
    if (event.target.closest('[data-version-more-toggle]')) { openMenu(menu.hidden); return; }
    var pick = event.target.closest('[data-version-pick]');
    if (pick) { openMenu(false); select(pick.getAttribute('data-version-pick')); return; }
    if (event.target.closest('[data-version-add]')) {
      var template = root.querySelector('template[data-version-template]');
      var panel = template.content.firstElementChild.cloneNode(true);
      var id = 'page_' + Date.now().toString(36);
      panel.setAttribute('data-version', id);
      // A copy of the default blocks, so swapping one is a remove and an add.
      var list = panel.querySelector('.db-blocks__list');
      root.querySelectorAll('[data-version="default"] .db-blocks__list > .db-blocks__row').forEach(function (row) {
        var copy = row.cloneNode(true);
        toggle(copy, false);
        list.appendChild(copy);
      });
      panel.querySelector('.db-blocks__empty').hidden = list.children.length > 0;
      syncAdds(panel.querySelector('.db-blocks'), Array.prototype.map.call(list.children, function (row) {
        try { return JSON.parse(row.getAttribute('data-block') || 'null'); } catch (e) { return null; }
      }));
      root.insertBefore(panel, template);
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'wg-vtab';
      button.setAttribute('role', 'tab');
      button.setAttribute('data-version-tab', id);
      button.innerHTML = '<span data-version-label>Untitled page</span>';
      var add = more || root.querySelector('[data-version-add]');
      add.parentNode.insertBefore(button, add);
      prepare(panel);
      select(id);
      saveVersions();
      var nameBox = panel.querySelector('[data-version-field="name"]');
      if (nameBox) nameBox.focus();
      return;
    }
    var remove = event.target.closest('[data-version-remove]');
    if (remove) {
      var gone = remove.closest('[data-version]');
      var goneId = gone.getAttribute('data-version');
      var named = gone.querySelector('[data-version-field="name"]').value.trim() || 'this page version';
      if (!window.confirm('Delete ' + named + '? Its pages go back to the default blocks.')) return;
      gone.remove();
      var goneTab = root.querySelector('[data-version-tab="' + goneId + '"]');
      if (goneTab) goneTab.remove();
      select('default');
      saveVersions();
      return;
    }
    var head = event.target.closest('[data-block-toggle]');
    if (head) {
      var r = head.closest('.db-blocks__row');
      toggle(r, !r.hasAttribute('data-open'));
      return;
    }
    var move = event.target.closest('[data-block-move]');
    if (move) {
      var row = move.closest('.db-blocks__row');
      var rows = row.parentNode;
      var editor = row.closest('.db-blocks');
      var how = move.getAttribute('data-block-move');
      if (how === 'up' && row.previousElementSibling) rows.insertBefore(row, row.previousElementSibling);
      else if (how === 'down' && row.nextElementSibling) rows.insertBefore(row.nextElementSibling, row);
      else if (how === 'remove') row.remove();
      else return;
      save(editor);
      if (how !== 'remove') move.focus();
      return;
    }
    var addBlock = event.target.closest('[data-block-add]');
    if (addBlock) {
      var blockTemplate = root.querySelector('template[data-block-template="' + addBlock.getAttribute('data-block-add') + '"]');
      if (!blockTemplate) return;
      var into = addBlock.closest('.db-blocks');
      var fold = addBlock.closest('details');
      if (fold) fold.open = false;
      var added = blockTemplate.content.firstElementChild.cloneNode(true);
      into.querySelector('.db-blocks__list').appendChild(added);
      prepare(added.parentNode);
      toggle(added, true);
      save(into);
      var first = added.querySelector('.db-blocks__body input, .db-blocks__body textarea, .db-blocks__body select');
      if (first) first.focus({ preventScroll: true });
      added.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
})();
`;

/**
 * The widget tab's stages, and the controls that are more than a box: the
 * accent swatch with its hex and quick picks, the corner radius slider, and
 * fields shown only for one choice (the header image for "Your image").
 */
export const WIDGET_STAGES_JS = `
(function () {
  var root = document.querySelector('[data-wg-stages]');
  if (!root) return;
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-stage-tab]'));
  var stages = root.querySelectorAll('[data-stage]');
  var ids = tabs.map(function (tab) { return tab.getAttribute('data-stage-tab'); });
  // Each staged tab keeps its own open stage; only the widget's tells the app around it.
  var KIND = root.getAttribute('data-wg-stages') || 'widget';
  var KEY = 'helpwell:' + KIND + '-stage';
  function fromHash() {
    var match = /stage=([a-z]+)/.exec(location.hash);
    return match && ids.indexOf(match[1]) !== -1 ? match[1] : null;
  }
  function remembered() {
    try { var id = sessionStorage.getItem(KEY); return ids.indexOf(id) !== -1 ? id : null; } catch (e) { return null; }
  }
  function show(id, moved) {
    if (ids.indexOf(id) === -1) id = ids[0];
    var at = ids.indexOf(id);
    tabs.forEach(function (tab, index) {
      var on = index === at;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      // The steps before this one read as done: a tick, and the line after them filled in.
      if (index < at) tab.setAttribute('data-done', '');
      else tab.removeAttribute('data-done');
    });
    stages.forEach(function (stage) {
      if (stage.getAttribute('data-stage') === id) stage.setAttribute('data-current', '');
      else stage.removeAttribute('data-current');
    });
    try { sessionStorage.setItem(KEY, id); } catch (e) {}
    try { history.replaceState(null, '', '#stage=' + id); } catch (e) {}
    // The app around this page shows the widget at this stage: a conversation for Style and Chat,
    // the launcher for Launcher, the Home screen (and the page version open) for Home.
    var versions = root.querySelector('[data-versions]');
    if (id === 'home' && versions) versions.dispatchEvent(new Event('helpwell:stage-shown'));
    else tellStage(id);
    if (moved && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  // Chat shows the email card in the preview while an email is required, a conversation otherwise.
  function emailRequired() {
    var box = root.querySelector('input[data-patch="widget.preChat.requireEmail"]');
    return Boolean(box && box.checked);
  }
  function tellStage(id) {
    if (window.parent === window || KIND !== 'widget') return;
    var message = { type: 'helpwell:widget-settings', stage: id };
    if (id === 'chat') message.email = emailRequired();
    try { window.parent.postMessage(message, location.origin); } catch (e) {}
  }
  root.addEventListener('change', function (event) {
    if (!event.target.matches || !event.target.matches('input[data-patch="widget.preChat.requireEmail"]')) return;
    var open = root.querySelector('[data-stage][data-current]');
    if (open && open.getAttribute('data-stage') === 'chat') tellStage('chat');
  });
  root.setAttribute('data-ready', '');
  show(fromHash() || remembered() || ids[0]);
  root.addEventListener('click', function (event) {
    var target = event.target.closest('[data-stage-tab], [data-stage-go]');
    if (!target) return;
    var go = target.getAttribute('data-stage-go');
    show(target.getAttribute('data-stage-tab') || go, Boolean(go));
    if (go) { var tab = root.querySelector('[data-stage-tab="' + go + '"]'); if (tab) tab.focus({ preventScroll: true }); }
  });
  root.querySelector('.wg-steps').addEventListener('keydown', function (event) {
    var at = tabs.indexOf(document.activeElement);
    if (at === -1) return;
    var next = event.key === 'ArrowRight' ? at + 1 : event.key === 'ArrowLeft' ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    var tab = tabs[(next + tabs.length) % tabs.length];
    tab.focus();
    show(tab.getAttribute('data-stage-tab'));
  });

  // The accent: the swatch opens the browser's picker, the hex box takes a typed colour, the
  // quick picks set one. Only the hex box saves; the others write into it and fire its change.
  root.querySelectorAll('[data-color-field]').forEach(function (field) {
    var picker = field.querySelector('[data-color-picker]');
    var hex = field.querySelector('[data-color-hex]');
    var swatch = field.querySelector('.wg-color__swatch');
    var presets = field.querySelectorAll('[data-color-preset]');
    function tidy(value) {
      value = String(value || '').trim();
      if (value && value.charAt(0) !== '#') value = '#' + value;
      return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value.toUpperCase() : null;
    }
    function paint(value) {
      swatch.style.background = value;
      root.style.setProperty('--wg-accent', value);
      if (value.length === 7) picker.value = value.toLowerCase();
      presets.forEach(function (preset) {
        preset.setAttribute('aria-pressed', preset.getAttribute('data-color-preset').toUpperCase() === value ? 'true' : 'false');
      });
    }
    function commit(value) {
      hex.value = value;
      paint(value);
      hex.dispatchEvent(new Event('change', { bubbles: true }));
    }
    picker.addEventListener('input', function () { hex.value = picker.value.toUpperCase(); paint(hex.value); });
    picker.addEventListener('change', function () { commit(picker.value.toUpperCase()); });
    hex.addEventListener('input', function () { var value = tidy(hex.value); if (value) paint(value); });
    hex.addEventListener('change', function (event) {
      var value = tidy(hex.value);
      if (!value) {
        // Not a colour: nothing is saved, and the box says so until it is fixed.
        event.stopImmediatePropagation();
        hex.closest('.db-field').setAttribute('data-invalid', 'true');
        return;
      }
      hex.closest('.db-field').removeAttribute('data-invalid');
      hex.value = value;
      paint(value);
    });
    presets.forEach(function (preset) {
      preset.addEventListener('click', function () { commit(preset.getAttribute('data-color-preset').toUpperCase()); });
    });
  });

  root.querySelectorAll('[data-range]').forEach(function (range) {
    var out = range.closest('.wg-range').querySelector('[data-range-out]');
    range.addEventListener('input', function () { if (out) out.textContent = range.value + ' px'; });
  });

  // A field shown only for one choice, e.g. data-show-when="pattern=image".
  var dependents = root.querySelectorAll('[data-show-when]');
  function follow() {
    dependents.forEach(function (el) {
      var rule = el.getAttribute('data-show-when').split('=');
      var chosen = root.querySelector('input[name="' + rule[0] + '"]:checked');
      el.hidden = !chosen || chosen.value !== rule[1];
    });
  }
  follow();
  root.addEventListener('change', follow);

  // A part shown only while a switch is on, e.g. data-show-when-on="widget.preChat.requireEmail".
  var switched = root.querySelectorAll('[data-show-when-on]');
  function followSwitches() {
    switched.forEach(function (el) {
      var box = root.querySelector('input[data-patch="' + el.getAttribute('data-show-when-on') + '"]');
      el.hidden = !box || !box.checked;
    });
  }
  followSwitches();
  root.addEventListener('change', followSwitches);

  // The email card's preview follows what to ask for, work email and the consent line as they change.
  var card = root.querySelector('[data-ecard-preview]');
  if (card) {
    var fieldsBox = root.querySelector('[data-patch="widget.preChat.fields"]');
    var workBox = root.querySelector('input[data-patch="widget.preChat.requireWorkEmail"]');
    var consentBox = root.querySelector('[data-patch="widget.preChat.consentLine"]');
    var drawCard = function () {
      var fields = [];
      try { fields = JSON.parse(fieldsBox ? fieldsBox.value : '[]'); } catch (e) {}
      var split = fields.indexOf('first_name') !== -1 || fields.indexOf('last_name') !== -1;
      card.setAttribute('data-names', split ? 'split' : fields.indexOf('name') !== -1 ? 'one' : 'none');
      card.querySelector('[data-ecard-email]').textContent = workBox && workBox.checked ? 'you@company.com' : 'you@example.com';
      var consent = card.querySelector('[data-ecard-consent]');
      var line = consentBox ? consentBox.value.trim() : '';
      consent.textContent = line;
      consent.hidden = !line;
    };
    root.addEventListener('change', drawCard);
    if (consentBox) consentBox.addEventListener('input', drawCard);
  }

  // Where it shows: "Everywhere" saves every page; "Only on certain pages" saves its list.
  root.querySelectorAll('[data-where]').forEach(function (where) {
    where.addEventListener('change', function (event) {
      if (event.target.name !== 'whereMode') return;
      var include = where.querySelector('[data-url-store]');
      var list = [];
      try { list = JSON.parse(include.value || '[]'); } catch (e) {}
      var body = event.target.value === 'all' || !list.length ? ['**'] : list;
      fire(include, body);
      if (event.target.value === 'some' && !list.length) {
        var add = where.querySelector('[data-url-add]');
        if (add) add.click();
      }
    });
  });

  // Page rules in words. Each row is a way to match and an address; the list is saved as globs.
  function fire(store, list) {
    var previous = store.value;
    store.value = JSON.stringify(list);
    if (store.value !== previous) store.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function toPattern(mode, raw) {
    var value = String(raw || '').trim();
    if (!value) return '';
    if (mode !== 'pattern') {
      // A pasted address keeps only its path; its query and fragment are not part of the page.
      value = value.replace(/^[a-z]+:\\/\\/[^/]*/i, '').replace(/[?#].*$/, '');
      if (!value) value = '/';
    }
    if (mode === 'contains') return '**' + value + '**';
    if (mode === 'ends') return '**' + value;
    if (value.charAt(0) !== '/' && mode !== 'pattern') value = '/' + value;
    if (mode === 'starts') return value + '**';
    return value;
  }
  function saveUrls(box) {
    var store = box.querySelector('[data-url-store]');
    var list = Array.prototype.map.call(box.querySelectorAll('.wg-urls__list > .wg-url'), function (row) {
      var mode = row.querySelector('[data-url-mode]').value;
      var input = row.querySelector('[data-url-value]');
      var pattern = toPattern(mode, input.value);
      // The box shows what is saved: a pasted address becomes its path.
      if (pattern && mode !== 'pattern') input.value = pattern.replace(/^\\*\\*/, '').replace(/\\*\\*$/, '');
      return pattern;
    }).filter(Boolean);
    var where = box.closest('[data-where]');
    var mode = where && where.querySelector('input[name="whereMode"]:checked');
    // An emptied "only on" list is every page again.
    fire(store, mode && mode.value === 'some' && !list.length ? ['**'] : list);
  }
  root.addEventListener('change', function (event) {
    var row = event.target.closest('.wg-url');
    if (row) saveUrls(row.closest('[data-urls]'));
  });
  root.addEventListener('click', function (event) {
    var add = event.target.closest('[data-url-add]');
    if (add) {
      var box = add.closest('[data-urls]');
      var template = box.querySelector('template[data-url-template]');
      var row = template.content.firstElementChild.cloneNode(true);
      box.querySelector('.wg-urls__list').appendChild(row);
      row.querySelector('[data-url-value]').focus();
      return;
    }
    var remove = event.target.closest('[data-url-remove]');
    if (remove) {
      var urls = remove.closest('[data-urls]');
      remove.closest('.wg-url').remove();
      saveUrls(urls);
    }
  });
})();
`;

/**
 * The help center theme picker: every theme in one row that scrolls sideways (round buttons at
 * its ends move it for a mouse, and it opens at the chosen theme); the search box narrows the
 * cards by name, summary, group and keywords; choosing a theme moves the layout picker to
 * the theme's layout, since the one save already set both.
 */
export const THEME_PICKER_JS = `
(function () {
  document.querySelectorAll('.db-hct').forEach(function (picker) {
    var search = picker.querySelector('[data-hct-search]');
    var count = picker.querySelector('[data-hct-count]');
    var empty = picker.querySelector('[data-hct-empty]');
    var options = picker.querySelectorAll('.db-hct__opt[data-hct-text]');
    var track = picker.querySelector('[data-hct-track]');
    var nudges = picker.querySelectorAll('[data-hct-nudge]');
    // Which ends have more themes: the row fades there and its button shows.
    function edges() {
      if (!track) return;
      var max = track.scrollWidth - track.clientWidth;
      var before = track.scrollLeft > 4;
      var after = track.scrollLeft < max - 4;
      track.toggleAttribute('data-more-before', before);
      track.toggleAttribute('data-more-after', after);
      nudges.forEach(function (button) {
        button.hidden = button.getAttribute('data-hct-nudge') === '-1' ? !before : !after;
      });
    }
    if (track) {
      var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.addEventListener('scroll', edges, { passive: true });
      nudges.forEach(function (button) {
        button.addEventListener('click', function () {
          var step = Math.max(200, track.clientWidth * 0.8);
          track.scrollBy({
            left: Number(button.getAttribute('data-hct-nudge')) * step,
            behavior: calm ? 'auto' : 'smooth',
          });
        });
      });
      // Opens at the chosen theme, so what is live is never out of sight.
      var chosen = picker.querySelector('.db-hct__opt:not(.db-hct__opt--none) input:checked');
      var card = chosen && chosen.closest('.db-hct__opt');
      if (card) track.scrollLeft = Math.max(0, card.offsetLeft - 28);
      if (window.ResizeObserver) new ResizeObserver(edges).observe(track);
      edges();
    }
    function filter() {
      var words = String(search.value || '').toLowerCase().split(/\\s+/).filter(Boolean);
      var shown = 0;
      options.forEach(function (option) {
        var text = option.getAttribute('data-hct-text');
        var match = words.every(function (word) { return text.indexOf(word) !== -1; });
        option.hidden = !match;
        if (match && !option.classList.contains('db-hct__opt--none')) shown++;
      });
      picker.querySelectorAll('[data-hct-group]').forEach(function (group) {
        group.hidden = !group.querySelector('.db-hct__opt:not([hidden])');
      });
      if (empty) empty.hidden = !words.length || shown > 0;
      if (count) count.textContent = words.length ? shown + (shown === 1 ? ' theme' : ' themes') : '';
      if (track) { track.scrollLeft = 0; edges(); }
    }
    if (search) {
      search.addEventListener('input', filter);
      search.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && search.value) { search.value = ''; filter(); }
      });
    }
    var about = picker.querySelector('[data-hct-about]');
    picker.addEventListener('change', function (event) {
      var input = event.target;
      // The chosen theme's sentence, under the row.
      var chose = input && input.name === 'helpCenterDesign' && input.closest('.db-hct__opt');
      if (chose && about) {
        var name = chose.querySelector('.db-hct__name');
        var summary = chose.querySelector('.db-hct__summary');
        var strong = document.createElement('strong');
        strong.textContent = name && name.firstChild ? name.firstChild.textContent.trim() : '';
        about.replaceChildren(strong, document.createTextNode(' ' + (summary ? summary.textContent : '')));
      }
      var layout = input && input.getAttribute && input.getAttribute('data-layout');
      if (!layout) return;
      var radio = document.querySelector('input[name="helpCenterLayout"][value="' + layout + '"]');
      if (radio) radio.checked = true;
    });
  });
  // The color and how much of it: the drawings follow at once, and the swatches and the
  // any-color box agree on which is chosen.
  document.querySelectorAll('[data-hct-look]').forEach(function (look) {
    look.addEventListener('change', function (event) {
      var input = event.target;
      if (!input || !input.getAttribute) return;
      var patch = input.getAttribute('data-patch');
      if (patch === 'helpCenter.theme.accent' && /^#[0-9a-f]{6}$/i.test(input.value)) {
        look.style.setProperty('--hct-accent', input.value);
        look.querySelectorAll('input[name="hcAccentSwatch"]').forEach(function (swatch) {
          swatch.checked = swatch.value.toLowerCase() === input.value.toLowerCase();
        });
        var any = look.querySelector('input[name="hcAccent"]');
        if (any && any !== input) any.value = input.value;
      }
      if (patch === 'helpCenter.theme.tone') look.setAttribute('data-tone', input.value);
    });
  });
})();
`;

/**
 * The changelog tab's pictures (pages/changelog-preview.ts) follow its settings as they change:
 * each setting is copied onto every picture's data-* attributes, and the styles draw the rest.
 */
export const CHANGELOG_PREVIEW_JS = `
(function () {
  var KEYS = {
    'changelog.publicPage': 'public',
    'changelog.widgetTab': 'widget',
    'changelog.notification': 'notify',
    'changelog.groupBy': 'group',
    'changelog.roadmap.enabled': 'roadmap',
    'changelog.roadmap.whoCanSubmit': 'submit'
  };
  function follow(input) {
    var key = KEYS[input.getAttribute('data-patch')];
    if (!key) return;
    var value = input.type === 'checkbox' ? (input.checked ? 'on' : 'off') : input.value;
    document.querySelectorAll('[data-cl-preview]').forEach(function (el) {
      el.setAttribute('data-' + key, value);
    });
  }
  document.addEventListener('change', function (event) {
    var target = event.target;
    if (target && target.getAttribute && target.getAttribute('data-patch')) follow(target);
  });
})();
`;

/**
 * Settings → Widget → Tabs: drag a tab's row by its handle to move it. The row
 * follows the pointer (mouse, pen or touch) and the others glide out of its
 * way; on release it settles into its new place and the order saves through
 * the hidden widget.tabOrder input. The handle's up and down arrow keys move a
 * row one place at a time, with the same glide, and say where it went.
 */
export const TAB_ORDER_JS = `
(function () {
  document.querySelectorAll('[data-tab-order]').forEach(function (root) {
    if (root.getAttribute('data-tab-order-ready')) return;
    root.setAttribute('data-tab-order-ready', '1');
    var list = root.querySelector('[data-tab-order-list]');
    var store = root.querySelector('[data-tab-order-store]');
    var status = root.querySelector('[data-tab-order-status]');
    if (!list || !store) return;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function rows() { return Array.prototype.slice.call(list.querySelectorAll('.wg-tab-row')); }
    function title(row) {
      var t = row.querySelector('.db-switch__title');
      return t ? t.firstChild.textContent.trim() : row.getAttribute('data-tab-key');
    }
    function save() {
      var order = rows().map(function (row) { return row.getAttribute('data-tab-key'); });
      if (store.value === JSON.stringify(order)) return;
      store.value = JSON.stringify(order);
      store.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // FLIP: note where every row is, change the DOM, then glide each from old to new.
    function glide(change) {
      var before = new Map();
      rows().forEach(function (row) { before.set(row, row.getBoundingClientRect().top); });
      change();
      if (still) return;
      rows().forEach(function (row) {
        var dy = before.get(row) - row.getBoundingClientRect().top;
        if (!dy) return;
        row.style.transition = 'none';
        row.style.transform = 'translateY(' + dy + 'px)';
        row.getBoundingClientRect();
        row.style.transition = '';
        row.style.transform = '';
      });
    }

    var drag = null;
    list.addEventListener('pointerdown', function (event) {
      var handle = event.target.closest && event.target.closest('[data-tab-handle]');
      if (!handle || event.button > 0) return;
      var row = handle.closest('.wg-tab-row');
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      var all = rows();
      drag = {
        row: row,
        handle: handle,
        id: event.pointerId,
        startY: event.clientY,
        from: all.indexOf(row),
        to: all.indexOf(row),
        tops: all.map(function (r) { return r.offsetTop; }),
        heights: all.map(function (r) { return r.offsetHeight; }),
        all: all
      };
      root.classList.add('wg-tabs--sorting');
      row.classList.add('is-dragging');
    });
    list.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var all = drag.all;
      var min = drag.tops[0] - drag.tops[drag.from];
      var last = all.length - 1;
      var max = drag.tops[last] + drag.heights[last] - drag.heights[drag.from] - drag.tops[drag.from];
      var dy = Math.max(min, Math.min(max, event.clientY - drag.startY));
      drag.row.style.transform = 'translateY(' + dy + 'px) scale(1.01)';
      // Where its middle is now decides its new place.
      var middle = drag.tops[drag.from] + dy + drag.heights[drag.from] / 2;
      var to = 0;
      for (var i = 0; i < all.length; i++) {
        if (i === drag.from) continue;
        if (middle > drag.tops[i] + drag.heights[i] / 2) to = i < drag.from ? i + 1 : i;
      }
      if (middle < drag.tops[0] + drag.heights[0] / 2) to = 0;
      drag.to = to;
      var size = drag.heights[drag.from];
      all.forEach(function (r, i) {
        if (r === drag.row) return;
        var shift = 0;
        if (drag.from < to && i > drag.from && i <= to) shift = -size;
        if (drag.from > to && i >= to && i < drag.from) shift = size;
        r.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
      });
    });
    function drop(event) {
      if (!drag || event.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      root.classList.remove('wg-tabs--sorting');
      if (d.handle.hasPointerCapture && d.handle.hasPointerCapture(d.id)) d.handle.releasePointerCapture(d.id);
      // Settle: the row's current spot is its glide's start, the new place its end.
      var shown = d.row.getBoundingClientRect().top;
      d.all.forEach(function (r) { r.style.transition = 'none'; r.style.transform = ''; });
      if (d.to !== d.from) {
        var rest = d.all.filter(function (r) { return r !== d.row; });
        list.insertBefore(d.row, rest[d.to] || null);
      }
      var landed = d.row.getBoundingClientRect().top;
      d.row.style.transform = still ? '' : 'translateY(' + (shown - landed) + 'px)';
      d.row.getBoundingClientRect();
      d.all.forEach(function (r) { r.style.transition = ''; });
      d.row.classList.remove('is-dragging');
      d.row.style.transform = '';
      if (d.to !== d.from) {
        announce(d.row);
        save();
      }
    }
    list.addEventListener('pointerup', drop);
    list.addEventListener('pointercancel', drop);

    function announce(row) {
      if (!status) return;
      var all = rows();
      status.textContent = title(row) + ', position ' + (all.indexOf(row) + 1) + ' of ' + all.length + '.';
    }
    list.addEventListener('keydown', function (event) {
      var handle = event.target.closest && event.target.closest('[data-tab-handle]');
      if (!handle || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
      event.preventDefault();
      var row = handle.closest('.wg-tab-row');
      var sibling = event.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
      if (!sibling) return;
      glide(function () {
        list.insertBefore(row, event.key === 'ArrowUp' ? sibling : sibling.nextElementSibling);
      });
      handle.focus();
      row.classList.add('is-lifted');
      clearTimeout(row._lift);
      row._lift = setTimeout(function () { row.classList.remove('is-lifted'); }, 600);
      announce(row);
      save();
    });
  });
})();
`;
