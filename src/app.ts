import type { CodexRunner } from "./codex/codex-runner.js";
import { SessionManager } from "./session/session-manager.js";

export interface IncomingMessage {
  channelKey: string;
  authorId: string;
  content: string;
  imagePaths: string[];
  filePaths: string[];
}

export interface AppServices {
  allowedUserId: string;
  workingDirectory: string;
  sessionManager: SessionManager;
  codexRunner: CodexRunner;
}

export class CodexDiscordApp {
  constructor(private readonly services: AppServices) {}

  async handleMessage(message: IncomingMessage): Promise<string | null> {
    if (message.authorId !== this.services.allowedUserId) {
      return null;
    }

    const session = await this.services.sessionManager.getOrCreateSession(message.channelKey);

    if (isNewThreadCommand(message.content)) {
      await this.services.sessionManager.resetThread(session);
      return "Started a new Codex thread for this channel.";
    }

    const result = await this.services.codexRunner.run({
      prompt: message.content,
      workingDirectory: this.services.workingDirectory,
      codexThreadId: session.codexThreadId,
      imagePaths: message.imagePaths,
      filePaths: message.filePaths,
    });

    if (result.codexThreadId && result.codexThreadId !== session.codexThreadId) {
      await this.services.sessionManager.bindThreadId(session, result.codexThreadId);
    } else {
      await this.services.sessionManager.touchSession(session);
    }

    return result.reply;
  }
}

function isNewThreadCommand(content: string): boolean {
  return content.trim() === "/new";
}
