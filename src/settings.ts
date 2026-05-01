export enum PmMode {
  OFF = 'off',
  ALWAYS = 'always',
  WHEN_IDLE = 'when_idle',
}

export enum HubMessageMode {
  OFF = 'off',
  MENTIONS_ONLY = 'mentions_only',
  ALL_MESSAGES = 'all_messages',
  WHEN_IDLE = 'when_idle',
}

export enum BundleMode {
  OFF = 'off',
  FAILED_ONLY = 'failed_only',
  ALL = 'all',
}

export enum SystemEventMode {
  OFF = 'off',
  WARNINGS = 'warnings',
  ERRORS_ONLY = 'errors_only',
}

export type SettingDefinition = {
  key: string;
  title: string;
  default_value?: string | number | boolean;
  optional?: boolean;
  type: 'boolean' | 'number' | 'string' | 'password';
  help?: string;
  options?: { id: string; name: string }[];
};

export const SettingDefinitions: SettingDefinition[] = [
  {
    key: 'pushover_token',
    title: 'Pushover application token',
    type: 'password',
    default_value: '',
    help: 'Create an application at https://pushover.net/apps/build to get this token.',
  },
  {
    key: 'pushover_user',
    title: 'Pushover user/group key',
    type: 'password',
    default_value: '',
    help: 'Found on the Pushover dashboard at https://pushover.net/.',
  },
  {
    key: 'pm_mode',
    title: 'Private messages',
    type: 'string',
    default_value: PmMode.ALWAYS,
    options: [
      { id: PmMode.OFF, name: 'Off' },
      { id: PmMode.ALWAYS, name: 'Notify on every PM' },
      { id: PmMode.WHEN_IDLE, name: 'Only when no web UI session is active' },
    ],
  },
  {
    key: 'hub_message_mode',
    title: 'Main (hub) chat',
    type: 'string',
    default_value: HubMessageMode.MENTIONS_ONLY,
    options: [
      { id: HubMessageMode.OFF, name: 'Off' },
      { id: HubMessageMode.MENTIONS_ONLY, name: 'Mentions of my nick only' },
      { id: HubMessageMode.ALL_MESSAGES, name: 'All hub chat messages' },
      { id: HubMessageMode.WHEN_IDLE, name: 'All hub chat, only when no web UI session' },
    ],
  },
  {
    key: 'bundle_mode',
    title: 'Bundle (download) notifications',
    type: 'string',
    default_value: BundleMode.ALL,
    options: [
      { id: BundleMode.OFF, name: 'Off' },
      { id: BundleMode.FAILED_ONLY, name: 'Failed bundles only' },
      { id: BundleMode.ALL, name: 'Finished + failed bundles' },
    ],
  },
  {
    key: 'system_event_mode',
    title: 'System events (errors / warnings)',
    type: 'string',
    default_value: SystemEventMode.WARNINGS,
    options: [
      { id: SystemEventMode.OFF, name: 'Off' },
      { id: SystemEventMode.WARNINGS, name: 'Warnings + errors' },
      { id: SystemEventMode.ERRORS_ONLY, name: 'Errors only' },
    ],
  },
  {
    key: 'hub_state_mode',
    title: 'Notify on hub disconnect/reconnect',
    type: 'boolean',
    default_value: true,
  },
  {
    key: 'quiet_hours_start',
    title: 'Quiet hours start (HH:MM, 24h, local time)',
    type: 'string',
    default_value: '',
    optional: true,
    help: 'During quiet hours, notifications are downgraded to silent priority. Leave blank to disable.',
  },
  {
    key: 'quiet_hours_end',
    title: 'Quiet hours end (HH:MM, 24h, local time)',
    type: 'string',
    default_value: '',
    optional: true,
  },
  {
    key: 'min_message_interval_seconds',
    title: 'Coalesce messages from the same source within N seconds',
    type: 'number',
    default_value: 30,
    help: 'Multiple chat messages from the same user within this window are grouped into one Pushover notification. 0 disables coalescing.',
  },
  {
    key: 'web_ui_url',
    title: 'Web UI base URL (for deep links)',
    type: 'string',
    default_value: '',
    optional: true,
    help: 'e.g. https://airdcpp.example.com — added as a clickable link on the Pushover notification.',
  },
  {
    key: 'send_test_notification',
    title: 'Send a test notification on next save',
    type: 'boolean',
    default_value: false,
    help: 'Toggle on and save to verify Pushover credentials. Auto-resets after sending.',
  },
];
