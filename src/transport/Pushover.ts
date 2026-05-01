import { request as httpsRequest } from 'node:https';
import type { Logger } from 'airdcpp-apisocket';
import { createTokenBucket, TokenBucket } from './tokenBucket';

export type PushoverPriority = -2 | -1 | 0 | 1 | 2;

export interface PushoverMessage {
  title: string;
  message: string;
  priority?: PushoverPriority;
  url?: string;
  url_title?: string;
  sound?: string;
}

export interface PushoverConfig {
  getToken: () => string;
  getUser: () => string;
  logger: Logger;
}

const PUSHOVER_HOST = 'api.pushover.net';
const PUSHOVER_PATH = '/1/messages.json';
const REQUEST_TIMEOUT_MS = 10_000;

export interface PushoverClient {
  send(msg: PushoverMessage): Promise<boolean>;
}

export const createPushoverClient = (config: PushoverConfig): PushoverClient => {
  const bucket: TokenBucket = createTokenBucket();

  const send = async (msg: PushoverMessage): Promise<boolean> => {
    const token = config.getToken();
    const user = config.getUser();

    if (!token || !user) {
      config.logger.warn('Pushover token/user not configured — skipping notification');
      return false;
    }

    if (!bucket.take()) {
      config.logger.warn(
        `Pushover rate limit exceeded (token bucket empty); dropping notification: ${msg.title}`,
      );
      return false;
    }

    const params = new URLSearchParams();
    params.set('token', token);
    params.set('user', user);
    params.set('title', msg.title.slice(0, 250));
    params.set('message', msg.message.slice(0, 1024));
    if (msg.priority !== undefined) params.set('priority', String(msg.priority));
    if (msg.url) params.set('url', msg.url);
    if (msg.url_title) params.set('url_title', msg.url_title);
    if (msg.sound) params.set('sound', msg.sound);

    const body = params.toString();

    return new Promise<boolean>((resolve) => {
      const req = httpsRequest(
        {
          hostname: PUSHOVER_HOST,
          port: 443,
          path: PUSHOVER_PATH,
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength(body),
          },
          timeout: REQUEST_TIMEOUT_MS,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
              config.logger.verbose(`Pushover OK: ${msg.title}`);
              resolve(true);
            } else {
              config.logger.warn(
                `Pushover HTTP ${res.statusCode}: ${data.slice(0, 200)}`,
              );
              resolve(false);
            }
          });
        },
      );

      req.on('error', (err) => {
        config.logger.warn(`Pushover request error: ${err.message}`);
        resolve(false);
      });

      req.on('timeout', () => {
        req.destroy(new Error('Pushover request timeout'));
      });

      req.write(body);
      req.end();
    });
  };

  return { send };
};
