/**
 * The first script inside an editor's preview frame (engage/preview-page.ts,
 * forms/preview-page.ts). The renderer comes next, from the API; if it cannot
 * load, the frame shows its notice. A script's load error does not bubble,
 * so it is caught on its way down, at the window.
 *
 * It also keeps the renderer from scrolling the editor: see below.
 */

export const PREVIEW_FRAME_JS = `
(function () {
  // The frame is a picture of a page, drawn whole. The renderer bringing a tour's element into
  // view, or focusing a control, would scroll the editor around the frame too (scrolling into
  // view reaches every page above this one), and carry whoever is editing away from their place.
  Element.prototype.scrollIntoView = function () {};
  var focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function () { focus.call(this, { preventScroll: true }); };
  window.addEventListener('error', function (event) {
    var el = event.target;
    if (el && el.nodeType === 1 && el.hasAttribute('data-preview-renderer')) {
      document.body.classList.add('no-preview');
    }
  }, true);
})();
`;
