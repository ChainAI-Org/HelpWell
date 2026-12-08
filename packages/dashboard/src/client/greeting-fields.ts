/**
 * "Insert a field" under the widget's greeting (Settings → Widget → Home
 * screen). Pick a field, say what to show when it is not known, and it goes
 * into the greeting box last used, at the cursor, as
 * `{{ contact.<key> | default: "…" }}`. The box then saves itself as if typed.
 */

export const GREETING_FIELDS_JS = `
(function () {
  var root = document.querySelector('[data-greeting-fields]');
  if (!root) return;
  var toggle = root.querySelector('[data-fields-toggle]');
  var menu = root.querySelector('[data-fields-menu]');
  var fallbackRow = root.querySelector('[data-fields-fallback]');
  var fallback = root.querySelector('[data-field-fallback]');
  var insert = root.querySelector('[data-field-insert]');
  var boxes = document.querySelectorAll('input[name="greetingTitle"], input[name="greetingSubtitle"]');
  var target = boxes[0] || null;
  var at = target ? target.value.length : 0;
  var chosen = null;
  boxes.forEach(function (box) {
    var remember = function () { target = box; at = box.selectionStart == null ? box.value.length : box.selectionStart; };
    box.addEventListener('focus', remember);
    box.addEventListener('keyup', remember);
    box.addEventListener('click', remember);
  });
  toggle.addEventListener('click', function () {
    var open = menu.hidden;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
  root.addEventListener('click', function (event) {
    var chip = event.target.closest('[data-field-key]');
    if (!chip) return;
    chosen = chip.getAttribute('data-field-key');
    root.querySelectorAll('[data-field-key]').forEach(function (other) {
      other.setAttribute('aria-pressed', String(other === chip));
    });
    fallbackRow.hidden = false;
    fallback.value = chosen === 'first_name' ? 'there' : '';
    fallback.focus();
  });
  function put() {
    if (!chosen || !target) return;
    var words = String(fallback.value || '').replace(/["{}]/g, '').trim();
    var tag = '{{ contact.' + chosen + (words ? ' | default: "' + words + '"' : '') + ' }}';
    var value = target.value;
    var max = Number(target.getAttribute('maxlength')) || 160;
    var next = value.slice(0, at) + tag + value.slice(at);
    if (next.length > max) { fallback.setCustomValidity('That makes the line too long.'); fallback.reportValidity(); return; }
    fallback.setCustomValidity('');
    target.value = next;
    at += tag.length;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.dispatchEvent(new Event('change', { bubbles: true }));
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    fallbackRow.hidden = true;
    chosen = null;
    root.querySelectorAll('[data-field-key]').forEach(function (other) { other.setAttribute('aria-pressed', 'false'); });
    target.focus();
    target.setSelectionRange(at, at);
  }
  insert.addEventListener('click', put);
  fallback.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') { event.preventDefault(); put(); }
  });
})();
`;
