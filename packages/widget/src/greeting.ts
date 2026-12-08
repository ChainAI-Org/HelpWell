/**
 * The owner's own greeting at the top of Home (`widget.greeting`), with its
 * placeholders filled in.
 *
 * Two spellings are read, so a greeting saved before either keeps working:
 *
 * - Liquid-style outputs, the way personalised email is written:
 *   `{{ product.name }}` and any contact field, `{{ contact.first_name }}`,
 *   `{{ contact.company }}` (also `{{ product }}` and `{{ first_name }}`),
 *   with an optional fallback, `{{ contact.first_name | default: "friend" }}`
 *   or the short `{{ first_name | friend }}`, or words added only when the
 *   field has a value, `{{ contact.company | prepend: " " }}`;
 * - the original single braces, `{product}` and `{first_name}`.
 *
 * A first name the host app has not sent reads "there" ("Hi there"), and any
 * other field nothing, unless the placeholder names its own fallback. Anything
 * else in braces is left as written. Everything is filled in one pass, so a product name or first name
 * that itself contains braces is never read as another placeholder, and the
 * result is always set as text, never as markup.
 */

/** The subtitle until one is written: the visitor's company when it is known. */
export const DEFAULT_GREETING_SUBTITLE = 'How can we help{{ contact.company | prepend: " " }}?';

/**
 * `{{ product.name }}`, `{{ contact.<field> }}` or a short name (`product`, `first_name`), then an
 * optional filter: `default: "…"` (said when the field is empty), `prepend: "…"` or `append: "…"`
 * (added only when it has a value), or the short `| fallback`.
 */
const PLACEHOLDER =
  /\{\{\s*(product\.name|product|first_name|contact\.[A-Za-z0-9_-]{1,64})\s*(?:\|\s*(?:(default|prepend|append)\s*:\s*(?:"([^"{}]{0,80})"|'([^'{}]{0,80})')|(default)|([^{}|:"']{1,80}?))\s*)?\}\}|\{(product|first_name)\}/g;

export interface GreetingValues {
  product: string;
  /** The visitor's first name, when the host app said who is visiting. */
  firstName: string | null;
  /** Other fields of the visitor the host app identified (`company`, `plan`…), by key. */
  fields?: Record<string, string> | null;
}

export function fillGreeting(text: string, values: GreetingValues): string {
  if (!text.includes('{')) return text;
  return text.replace(
    PLACEHOLDER,
    (
      _match: string,
      liquid: string | undefined,
      filter: string | undefined,
      quoted: string | undefined,
      single: string | undefined,
      bareDefault: string | undefined,
      word: string | undefined,
      legacy: string | undefined,
    ) => {
      const name = (liquid ?? legacy)!;
      const key = name.startsWith('contact.') ? name.slice('contact.'.length) : name;
      const value =
        key === 'product' || key === 'product.name'
          ? values.product
          : key === 'first_name'
            ? (values.firstName ?? values.fields?.first_name ?? null)
            : (values.fields?.[key] ?? null);
      const argument = quoted ?? single;
      if (filter === 'prepend') return value ? `${argument ?? ''}${value}` : '';
      if (filter === 'append') return value ? `${value}${argument ?? ''}` : '';
      if (value) return value;
      // `| default` with nothing after it names no fallback.
      const fallback = bareDefault ? undefined : (argument ?? word?.trim());
      return fallback ?? (key === 'first_name' ? 'there' : '');
    },
  );
}

/** The contact fields a greeting names, so the API sends only those for the visitor. */
export function greetingFields(...texts: (string | undefined)[]): string[] {
  const keys = new Set<string>();
  for (const text of texts)
    for (const match of (text ?? '').matchAll(PLACEHOLDER)) {
      const name = match[1] ?? match[7] ?? '';
      if (name.startsWith('contact.')) keys.add(name.slice('contact.'.length));
      else if (name === 'first_name') keys.add('first_name');
    }
  return [...keys];
}
