/**
 * iOS Safari zooms the page in when a text field under 16px gets focus, and
 * it does not zoom back out afterwards, so the layout stops fitting the
 * screen. Fields on touch screens therefore render at 16px or larger. Pinch
 * zoom stays available: the viewport is never locked.
 *
 * `:where()` keeps the selector's specificity at zero, so a field that is
 * meant to be larger can keep its size with its own `!important` rule.
 */
export const TOUCH_INPUT_STYLES = `@media (hover: none) and (pointer: coarse) {
  :where(input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=button],[type=submit],[type=reset],[type=image],[type=hidden]), textarea, select, [contenteditable]:not([contenteditable=false])) {
    font-size: max(16px, 1em) !important;
  }
}
`;
