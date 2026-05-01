// Local type shims for untyped or partially-typed AirDC++ npm packages.

declare module 'airdcpp-extension-settings' {
  import type { APISocket } from 'airdcpp-apisocket';

  export interface SettingsManagerInit {
    extensionName: string;
    configFile: string;
    configVersion: number;
    definitions: ReadonlyArray<unknown>;
  }

  export interface SettingsManager {
    getValue: (key: string) => any;
    setValue: (key: string, value: unknown) => Promise<unknown>;
    load: (convertHandler?: (loaded: any) => any) => Promise<void>;
    onValuesUpdated: (updated: Record<string, unknown>) => void;
    getValues: () => Record<string, unknown>;
  }

  const SettingsManager: (socket: APISocket, init: SettingsManagerInit) => SettingsManager;
  export default SettingsManager;
}

// airdcpp-apisocket has its own d.ts but doesn't expose Logger as a top-level
// type in older releases — pin a minimal one for our use.
declare module 'airdcpp-apisocket' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export interface Logger {
    verbose: (...args: any[]) => void;
    info: (...args: any[]) => void;
    warn: (...args: any[]) => void;
    error: (...args: any[]) => void;
  }

  export interface APISocket {
    logger: Logger;
    get: <T = unknown>(path: string) => Promise<T>;
    post: <T = unknown>(path: string, body?: unknown) => Promise<T>;
    patch: <T = unknown>(path: string, body?: unknown) => Promise<T>;
    delete: <T = unknown>(path: string, body?: unknown) => Promise<T>;
    addListener: <T extends (...args: any[]) => any>(
      apiSection: string,
      listenerName: string,
      callback: T,
      entityId?: string | number,
    ) => Promise<() => void>;
  }
}
