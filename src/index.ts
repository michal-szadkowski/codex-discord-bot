import "dotenv/config";

import { CodexDiscordApp } from "./app.js";
import { SdkCodexRunner } from "./codex/codex-runner.js";
import { loadConfig } from "./config.js";
import { DiscordBot } from "./discord/discord-bot.js";
import { SessionManager } from "./session/session-manager.js";
import { SessionStore } from "./session/session-store.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const sessionStore = new SessionStore(config.sessionStorePath);
  const sessionManager = new SessionManager(sessionStore);
  const codexRunner = new SdkCodexRunner({
    model: config.codexModel,
    reasoningEffort: config.codexReasoningEffort,
  });

  const app = new CodexDiscordApp({
    allowedUserId: config.discordUserId,
    workingDirectory: config.workingDirectory,
    sessionManager,
    codexRunner,
  });

  const bot = new DiscordBot({
    token: config.discordBotToken,
    allowedUserId: config.discordUserId,
    allowedChannelId: config.discordChannelId,
    attachmentStorageDir: config.attachmentStorageDir,
    allowedAttachmentExtensions: config.allowedAttachmentExtensions,
    app,
  });

  console.log("codex-discord-bot bootstrap");
  console.log(`workingDirectory=${config.workingDirectory}`);
  console.log(`codexModel=${config.codexModel ?? "default"}`);
  console.log(`codexReasoningEffort=${config.codexReasoningEffort ?? "default"}`);
  console.log(
    config.discordChannelId
      ? `mode=single-channel channelId=${config.discordChannelId}`
      : "mode=dm-only",
  );

  await bot.start();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
