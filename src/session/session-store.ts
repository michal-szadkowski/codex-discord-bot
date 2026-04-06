import fs from "node:fs/promises";
import path from "node:path";

import type { SessionBinding, SessionStoreData } from "./types.js";

const EMPTY_STORE: SessionStoreData = {
  sessions: {},
};

export class SessionStore {
  constructor(private readonly storePath: string) {}

  async read(): Promise<SessionStoreData> {
    try {
      const content = await fs.readFile(this.storePath, "utf8");
      const parsed = JSON.parse(content) as SessionStoreData;

      return {
        sessions: parsed.sessions ?? {},
      };
    } catch (error) {
      if (isMissingFileError(error)) {
        return EMPTY_STORE;
      }

      throw error;
    }
  }

  async write(data: SessionStoreData): Promise<void> {
    await fs.mkdir(path.dirname(this.storePath), { recursive: true });
    await fs.writeFile(this.storePath, JSON.stringify(data, null, 2), "utf8");
  }

  async saveSession(session: SessionBinding): Promise<void> {
    const store = await this.read();
    store.sessions[session.key] = session;
    await this.write(store);
  }
}

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
