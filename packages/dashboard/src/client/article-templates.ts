/**
 * The template library (pages/templates.ts): the list filters as someone
 * types, with the same rule as the server's search (every word, any order,
 * any case), and the arrow keys move between templates. Without the script,
 * the search box submits and the server filters.
 */
export const ARTICLE_TEMPLATES_JS = `
(function () {
  var input = document.querySelector('[data-tpl-search]');
  var list = document.querySelector('[data-tpl-list]');
  if (!input || !list) return;
  var items = Array.prototype.slice.call(list.querySelectorAll('[data-tpl-item]'));
  var groups = Array.prototype.slice.call(list.querySelectorAll('[data-tpl-group]'));
  var none = list.querySelector('[data-tpl-none]');

  function filter() {
    var words = input.value.toLowerCase().split(/\\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (item) {
      var text = item.getAttribute('data-search') || '';
      var match = words.every(function (word) { return text.indexOf(word) !== -1; });
      item.hidden = !match;
      if (match) shown++;
    });
    groups.forEach(function (group) {
      group.hidden = !group.querySelector('[data-tpl-item]:not([hidden])');
    });
    if (none) none.hidden = shown > 0 || items.length === 0;
  }
  input.addEventListener('input', filter);
  // Enter in the box: open the first template still listed, rather than reloading the list.
  input.form && input.form.addEventListener('submit', function (event) {
    var first = list.querySelector('[data-tpl-item]:not([hidden]) a');
    if (first && items.length > 0) {
      event.preventDefault();
      window.location.href = first.href;
    }
  });

  function visibleLinks() {
    return items.filter(function (item) { return !item.hidden; }).map(function (item) {
      return item.querySelector('a');
    });
  }
  list.addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
    var links = visibleLinks();
    var at = links.indexOf(document.activeElement);
    if (at === -1 || links.length === 0) return;
    event.preventDefault();
    var next = event.key === 'Home' ? 0
      : event.key === 'End' ? links.length - 1
      : event.key === 'ArrowDown' ? Math.min(at + 1, links.length - 1)
      : Math.max(at - 1, 0);
    links[next].focus();
  });
  input.addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowDown') return;
    var links = visibleLinks();
    if (links.length === 0) return;
    event.preventDefault();
    links[0].focus();
  });

  // The picked template stays in view when the list scrolls on its own. Only
  // the list moves: scrollIntoView would scroll the page under it as well.
  var current = list.querySelector('[aria-current="true"]');
  if (current && list.scrollHeight > list.clientHeight + 1) {
    var top = current.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
    if (top > list.clientHeight - 80) list.scrollTop = top - 80;
  }
  filter();
})();
`;
