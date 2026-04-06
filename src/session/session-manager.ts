import { SessionStore } from "./session-store.js";
import type { SessionBinding } from "./types.js";

export class SessionManager {
  constructor(private readonly store: SessionStore) {}

  async getOrCreateSession(channelKey: string, now: Date = new Date()): Promise<SessionBinding> {
    const key = createSessionKey(channelKey, now);
    const store = await this.store.read();
    const existing = store.sessions[key];

    if (existing) {
      return existing;
    }

    const session: SessionBinding = {
      key,
      channelKey,
      sessionDate: formatDate(now),
      codexThreadId: null,
      updatedAt: now.toISOString(),
    };

    await this.store.saveSession(session);
    return session;
  }

  async bindThreadId(
    session: SessionBinding,
    codexThreadId: string,
    now: Date = new Date(),
  ): Promise<SessionBinding> {
    const nextSession: SessionBinding = {
      ...session,
      codexThreadId,
      updatedAt: now.toISOString(),
    };

    await this.store.saveSession(nextSession);
    return nextSession;
  }

  async resetThread(session: SessionBinding, now: Date = new Date()): Promise<SessionBinding> {
    const nextSession: SessionBinding = {
      ...session,
      codexThreadId: null,
      updatedAt: now.toISOString(),
    };

    await this.store.saveSession(nextSession);
    return nextSession;
  }

  async touchSession(session: SessionBinding, now: Date = new Date()): Promise<SessionBinding> {
    const nextSession: SessionBinding = {
      ...session,
      updatedAt: now.toISOString(),
    };

    await this.store.saveSession(nextSession);
    return nextSession;
  }
}

function createSessionKey(channelKey: string, now: Date): string {
  return `${channelKey}:${formatDate(now)}`;
}

function formatDate(now: Date): string {
  return now.toISOString().slice(0, 10);
}
