/**
 * The choices behind Settings → General's time zone and language pickers, so nobody has to know
 * (or mistype) an IANA zone like `Europe/London` or a locale like `en-GB`. A value saved before
 * the pickers existed is kept as a choice of its own, so opening the page never changes it.
 */

/** Locales the picker offers: where English, and the larger written languages, are used. */
const LOCALES = [
  'en-US',
  'en-GB',
  'en-AU',
  'en-CA',
  'en-IE',
  'en-IN',
  'en-NZ',
  'en-ZA',
  'ar-SA',
  'cs-CZ',
  'da-DK',
  'de-AT',
  'de-CH',
  'de-DE',
  'el-GR',
  'es-AR',
  'es-ES',
  'es-MX',
  'fi-FI',
  'fr-BE',
  'fr-CA',
  'fr-FR',
  'he-IL',
  'hi-IN',
  'hu-HU',
  'id-ID',
  'it-IT',
  'ja-JP',
  'ko-KR',
  'nb-NO',
  'nl-BE',
  'nl-NL',
  'pl-PL',
  'pt-BR',
  'pt-PT',
  'ro-RO',
  'sv-SE',
  'th-TH',
  'tr-TR',
  'uk-UA',
  'vi-VN',
  'zh-CN',
  'zh-TW',
];

type Choice = { value: string; label: string };

/** Every time zone the runtime knows, UTC first, with the saved one always among them. */
export function timeZoneChoices(current: string): Choice[] {
  let zones: string[] = [];
  try {
    zones = Intl.supportedValuesOf('timeZone');
  } catch {
    // An older runtime: the saved zone and UTC are still offered.
  }
  const all = ['UTC', ...zones.filter((zone) => zone !== 'UTC')];
  if (current && !all.includes(current)) all.unshift(current);
  return all.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') }));
}

/** The languages the picker offers, named in English, with the saved one always among them. */
export function localeChoices(current: string): Choice[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(['en'], { type: 'language', languageDisplay: 'standard' });
  } catch {
    // Without display names the codes are shown as they are.
  }
  const label = (locale: string) => {
    try {
      return names?.of(locale) ?? locale;
    } catch {
      return locale;
    }
  };
  const all = current && !LOCALES.includes(current) ? [current, ...LOCALES] : LOCALES;
  return all.map((locale) => ({ value: locale, label: label(locale) }));
}
