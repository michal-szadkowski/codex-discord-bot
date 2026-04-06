import {
  ChannelType,
  Client,
  GatewayIntentBits,
  Partials,
  type Message,
} from "discord.js";

import type { CodexDiscordApp } from "../app.js";
import { AttachmentStore } from "./attachment-store.js";

export interface DiscordBotOptions {
  token: string;
  allowedUserId: string;
  allowedChannelId?: string;
  attachmentStorageDir: string;
  allowedAttachmentExtensions: string[];
  app: CodexDiscordApp;
}

export class DiscordBot {
  private readonly client: Client;
  private readonly attachmentStore: AttachmentStore;
  private processingQueue: Promise<void> = Promise.resolve();

  constructor(private readonly options: DiscordBotOptions) {
    this.attachmentStore = new AttachmentStore(
      options.attachmentStorageDir,
      options.allowedAttachmentExtensions,
    );
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent,
      ],
      partials: [Partials.Channel],
    });
  }

  async start(): Promise<void> {
    this.client.once("clientReady", () => {
      const tag = this.client.user?.tag ?? "unknown-user";
      console.log(`discord ready as ${tag}`);
    });

    this.client.on("messageCreate", (message) => {
      this.processingQueue = this.processingQueue
        .then(() => this.handleMessage(message))
        .catch((error: unknown) => {
          console.error("discord message handling failed");
          console.error(error);
        });
    });

    await this.client.login(this.options.token);
  }

  private async handleMessage(message: Message): Promise<void> {
    if (message.author.bot) {
      return;
    }

    if (message.author.id !== this.options.allowedUserId) {
      return;
    }

    if (!this.isAllowedLocation(message)) {
      return;
    }

    const content = message.content.trim();
    const { imagePaths, filePaths } = await this.attachmentStore.saveAttachments(
      message.attachments.values(),
      {
      messageId: message.id,
      },
    );

    if (!content && filePaths.length === 0) {
      return;
    }

    const reply = await this.runWithTypingIndicator(message, async () =>
      this.options.app.handleMessage({
        channelKey: message.channel.id,
        authorId: message.author.id,
        content,
        imagePaths,
        filePaths,
      }),
    );

    if (!reply) {
      return;
    }

    if ("send" in message.channel) {
      await message.channel.send(reply);
    }
  }

  private isAllowedLocation(message: Message): boolean {
    if (this.options.allowedChannelId) {
      return message.channel.id === this.options.allowedChannelId;
    }

    return message.channel.type === ChannelType.DM;
  }

  private async runWithTypingIndicator<T>(message: Message, operation: () => Promise<T>): Promise<T> {
    const channel = message.channel;

    if (!("sendTyping" in channel)) {
      return operation();
    }

    await channel.sendTyping();

    const intervalId = setInterval(() => {
      void channel.sendTyping().catch(() => {
        // Ignore typing refresh failures and let the main operation decide error handling.
      });
    }, 7000);

    try {
      return await operation();
    } finally {
      clearInterval(intervalId);
    }
  }
}
