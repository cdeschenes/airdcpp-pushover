// Minimal type stubs for the AirDC++ Web API payloads we care about.
// Sourced from https://github.com/airdcpp-web/airdcpp-apidocs/blob/master/apiary.apib

export type SessionId = string | number;

export type Severity = 'notify' | 'verbose' | 'info' | 'warning' | 'error';

export type UserFlag =
  | 'self' | 'bot' | 'asch' | 'ccpm' | 'ignored' | 'favorite'
  | 'nmdc' | 'offline' | 'op' | 'away' | 'hidden' | 'noconnect' | 'passive';

export interface HubUser {
  cid: string;
  nick: string;
  flags: UserFlag[];
}

export interface MessageBase {
  id: number;
  time: number;
  is_read: boolean;
}

export interface ChatMessage extends MessageBase {
  text: string;
  third_person: boolean;
  from: HubUser;
  reply_to?: HubUser;
  to?: HubUser;
  has_mention?: boolean;
}

export interface StatusMessage extends MessageBase {
  text: string;
  severity: Severity;
  label?: string;
  type?: 'system' | 'server' | 'private' | 'log' | 'spam';
}

export type ConnectStateId =
  | 'connecting' | 'password' | 'connected'
  | 'keyprint_mismatch' | 'disconnected' | 'redirect';

export interface Hub {
  id: number;
  hub_url: string;
  connect_state: { id: ConnectStateId; str: string; data?: { hub_url?: string } };
  identity: { name: string; description?: string };
  favorite_hub?: number;
}

export type BundleStatusId =
  | 'new' | 'queued' | 'download_error' | 'recheck'
  | 'downloaded' | 'completion_validation_running'
  | 'completion_validation_error' | 'completed' | 'shared';

export interface QueueBundle {
  id: number;
  name: string;
  target: string;
  size: number;
  type: { str?: string };
  status: {
    id: BundleStatusId;
    str: string;
    failed: boolean;
    downloaded: boolean;
    completed: boolean;
    hook_error?: { hook_id?: string; error_id?: string; str?: string } | null;
  };
}

// Sessions API — a session is one connected web/HTTP client.
export interface Session {
  id: string | number;
  user_agent?: string;
  last_activity?: number;
}
