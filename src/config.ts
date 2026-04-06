import path from "node:path";

export interface AppConfig {
  discordBotToken: string;
  discordUserId: string;
  discordChannelId?: string;
  workingDirectory: string;
  sessionStorePath: string;
  attachmentStorageDir: string;
  allowedAttachmentExtensions: string[];
  codexModel?: string;
  codexReasoningEffort?: "minimal" | "low" | "medium" | "high" | "xhigh";
}

function readRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readOptionalEnv(name: string): string | undefined {
  const value = process.env[name];

  if (!value) {
    return undefined;
  }

  return value;
}

export function loadConfig(): AppConfig {
  const workingDirectory = path.resolve(readRequiredEnv("WORKING_DIRECTORY"));
  const attachmentStorageDir = readOptionalEnv("ATTACHMENT_STORAGE_DIR");
  const allowedAttachmentExtensions = parseExtensionList(
    readOptionalEnv("ALLOWED_ATTACHMENT_EXTENSIONS") ??
      "png,jpg,jpeg,gif,webp,bmp,pdf,md,txt,json,csv,log",
  );

  return {
    discordBotToken: readRequiredEnv("DISCORD_BOT_TOKEN"),
    discordUserId: readRequiredEnv("DISCORD_USER_ID"),
    discordChannelId: readOptionalEnv("DISCORD_CHANNEL_ID"),
    workingDirectory,
    sessionStorePath: path.resolve(readRequiredEnv("SESSION_STORE_PATH")),
    attachmentStorageDir: attachmentStorageDir
      ? path.resolve(attachmentStorageDir)
      : path.join(workingDirectory, "raw", "discord-attachments"),
    allowedAttachmentExtensions,
    codexModel: readOptionalEnv("CODEX_MODEL"),
    codexReasoningEffort: readOptionalEnv(
      "CODEX_REASONING_EFFORT",
    ) as AppConfig["codexReasoningEffort"],
  };
}

function parseExtensionList(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .map((entry) => entry.replace(/^\./, ""));
}
