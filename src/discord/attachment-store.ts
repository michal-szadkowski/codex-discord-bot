import fs from "node:fs/promises";
import path from "node:path";

import type { Attachment } from "discord.js";

export class AttachmentStore {
  private readonly allowedExtensions: Set<string>;

  constructor(
    private readonly rootDirectory: string,
    allowedExtensions: string[],
  ) {
    this.allowedExtensions = new Set(allowedExtensions.map((extension) => extension.toLowerCase()));
  }

  async saveAttachments(
    attachments: Iterable<Attachment>,
    options: { messageId: string; now?: Date },
  ): Promise<{ imagePaths: string[]; filePaths: string[] }> {
    const now = options.now ?? new Date();
    const targetDirectory = path.join(this.rootDirectory, formatDate(now));
    const imagePaths: string[] = [];
    const filePaths: string[] = [];

    await fs.mkdir(targetDirectory, { recursive: true });

    for (const attachment of attachments) {
      if (!this.shouldSaveAttachment(attachment)) {
        continue;
      }

      const filename = buildFilename(options.messageId, attachment.name, attachment.url);
      const filePath = path.join(targetDirectory, filename);
      const response = await fetch(attachment.url);

      if (!response.ok) {
        throw new Error(`Failed to download attachment: ${attachment.url}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      await fs.writeFile(filePath, Buffer.from(arrayBuffer));

      if (isImageAttachment(attachment)) {
        imagePaths.push(filePath);
      }

      filePaths.push(filePath);
    }

    return { imagePaths, filePaths };
  }

  private shouldSaveAttachment(attachment: Attachment): boolean {
    const extension = getAttachmentExtension(attachment);

    if (!extension) {
      return false;
    }

    return this.allowedExtensions.has(extension);
  }
}

function isImageAttachment(attachment: Attachment): boolean {
  if (attachment.contentType?.startsWith("image/")) {
    return true;
  }

  const lowercaseName = attachment.name?.toLowerCase() ?? "";
  return [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"].some((extension) =>
    lowercaseName.endsWith(extension),
  );
}

function buildFilename(messageId: string, originalName: string | null, url: string): string {
  const candidateName = originalName ?? path.basename(new URL(url).pathname) ?? "image";
  const sanitized = candidateName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${messageId}-${sanitized}`;
}

function getAttachmentExtension(attachment: Attachment): string | null {
  const name = attachment.name ?? path.basename(new URL(attachment.url).pathname);
  const extension = path.extname(name).toLowerCase();

  if (!extension) {
    return null;
  }

  return extension.slice(1);
}

function formatDate(now: Date): string {
  return now.toISOString().slice(0, 10);
}
