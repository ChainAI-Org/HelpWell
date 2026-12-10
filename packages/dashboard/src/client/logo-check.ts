/**
 * Help center → Fonts and logos: a white logo fades on the light help center.
 * The logo's pixels are read in the browser (a canvas, so only an image on
 * this site or one served with CORS can be read; anything else gets no
 * suggestion). A logo with transparency that is mostly white, with almost
 * nothing dark in it, is pale: a calm suggestion appears under the fields,
 * with one click to show it in the dark scheme only, where it belongs (the
 * help center then shows the product name on light pages). Each field saves
 * the usual way, by its change event.
 */
export const LOGO_CHECK_JS = `
(function () {
  var tip = document.querySelector('[data-logo-tip]');
  var light = document.querySelector('input[data-patch="helpCenter.theme.logoUrl"]');
  var dark = document.querySelector('input[data-patch="helpCenter.theme.logoDarkUrl"]');
  if (!tip || !light || !dark || !window.HTMLCanvasElement) return;
  var text = tip.querySelector('[data-logo-tip-text]');
  var fix = tip.querySelector('[data-logo-fix]');
  var checking = 0;

  function lum(c) {
    var v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  function luminance(r, g, b) { return 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b); }
  function clamp(v) { return Math.min(1, Math.max(0, v)); }
  /** The same rule as HelpWell Cloud's server-side check. */
  function pale(data) {
    var visible = 0, white = 0, deep = 0, clear = 0;
    for (var i = 0; i < data.length; i += 4) {
      var a = data[i + 3] / 255;
      if (a < 0.98) clear++;
      if (a < 0.35) continue;
      var r = data[i], g = data[i + 1], b = data[i + 2];
      var l = luminance(r, g, b);
      var chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      visible += a;
      if (clamp((l - 0.45) / 0.3) * clamp((0.35 - chroma) / 0.2) >= 0.5) white += a;
      else if (l < 0.4) deep += a;
    }
    return visible > 0 && clear / (data.length / 4) > 0.05 && white / visible >= 0.3 && deep / visible < 0.12;
  }
  function read(url, done) {
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      try {
        var w = img.naturalWidth || 240, h = img.naturalHeight || 80;
        var scale = Math.min(1, 240 / Math.max(w, h));
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        done(pale(ctx.getImageData(0, 0, canvas.width, canvas.height).data));
      } catch (e) {
        done(false);
      }
    };
    img.onerror = function () { done(false); };
    img.src = url;
  }
  function show(on) {
    var darkFree = !dark.value.trim();
    if (text) text.textContent = darkFree
      ? 'On the light help center it would fade away. Show it in dark mode only, and your product name on light pages.'
      : 'On the light help center it would fade away. Show your product name on light pages, and keep your dark mode logo.';
    if (fix) fix.textContent = darkFree ? 'Use it for dark mode' : 'Use my product name';
    tip.hidden = !on;
    if (on) {
      var card = tip.closest('details');
      if (card) card.open = true;
    }
  }
  function check() {
    var mine = ++checking;
    var url = light.value.trim();
    if (!/^(https?:)?\\/\\/|^\\//i.test(url)) return show(false);
    read(url, function (isPale) { if (mine === checking) show(isPale); });
  }
  function set(input, value) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (fix) fix.addEventListener('click', function () {
    var url = light.value.trim();
    if (!dark.value.trim()) set(dark, url);
    set(light, '');
    show(false);
  });
  light.addEventListener('change', check);
  check();
})();
`;
