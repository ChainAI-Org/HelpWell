/** Settings entry point: `import { defaultSettings } from '@helpwell/core/settings'`. */

export {
  findHelpCenterTheme,
  HELP_CENTER_THEMES,
  type HelpCenterThemeSpec,
  THEME_GROUPS,
  type ThemeFont,
  type ThemeGroup,
  type ThemeLayout,
  type ThemePalette,
  type ThemeType,
} from './settings/help-center-themes.js';
export {
  type AgentSettings,
  type ChangelogSettings,
  DEFAULT_HOME_BLOCKS,
  type DisplayRules,
  defaultSettings,
  type Engagement,
  type EngageSettings,
  HELP_CENTER_LAYOUTS,
  type HelpCenterLayout,
  type HelpCenterSettings,
  type HomeBlock,
  type HomePageVersion,
  type IssueProject,
  type IssueSettings,
  mergeSettings,
  orderedTabs,
  type PreChatSettings,
  parseSettings,
  type Settings,
  type SpendCaps,
  type StatusLevel,
  settingsSchema,
  WIDGET_TAB_KEYS,
  type WidgetSettings,
  type WidgetStatusSettings,
  type WidgetTabKey,
} from './settings/schema.js';
export { SettingsStore } from './settings/store.js';
export { publicSupportEmail, supportAddress } from './settings/support-email.js';
