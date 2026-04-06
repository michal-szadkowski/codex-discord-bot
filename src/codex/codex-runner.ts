import { Codex, type Input, type Thread, type ThreadOptions } from "@openai/codex-sdk";

import type { CodexRunInput, CodexRunResult } from "./types.js";

export interface CodexRunner {
  run(input: CodexRunInput): Promise<CodexRunResult>;
}

export interface SdkCodexRunnerOptions {
  model?: string;
  reasoningEffort?: "minimal" | "low" | "medium" | "high" | "xhigh";
}

export class SdkCodexRunner implements CodexRunner {
  private readonly codex: Codex;
  private readonly threads = new Map<string, Thread>();

  constructor(private readonly options: SdkCodexRunnerOptions = {}) {
    this.codex = new Codex();
  }

  async run(input: CodexRunInput): Promise<CodexRunResult> {
    const thread = this.getThread(input);
    const turn = await thread.run(this.buildInput(input));
    const codexThreadId = thread.id;

    if (codexThreadId) {
      this.threads.set(codexThreadId, thread);
    }

    return {
      reply: turn.finalResponse,
      codexThreadId,
    };
  }

  private getThread(input: CodexRunInput): Thread {
    const threadOptions: ThreadOptions = {
      workingDirectory: input.workingDirectory,
      skipGitRepoCheck: true,
      sandboxMode: "danger-full-access",
      approvalPolicy: "never",
      webSearchEnabled: true,
      webSearchMode: "live",
      networkAccessEnabled: true,
      model: this.options.model,
      modelReasoningEffort: this.options.reasoningEffort,
    };

    if (!input.codexThreadId) {
      return this.codex.startThread(threadOptions);
    }

    const existing = this.threads.get(input.codexThreadId);

    if (existing) {
      return existing;
    }

    const resumed = this.codex.resumeThread(input.codexThreadId, threadOptions);
    this.threads.set(input.codexThreadId, resumed);
    return resumed;
  }

  private buildInput(input: CodexRunInput): Input {
    if (input.imagePaths.length === 0 && input.filePaths.length === 0) {
      return input.prompt;
    }

    const prompt = buildPromptWithFileContext(input.prompt, input.filePaths);

    return [
      { type: "text", text: prompt },
      ...input.imagePaths.map((imagePath) => ({
        type: "local_image" as const,
        path: imagePath,
      })),
    ];
  }
}

function buildPromptWithFileContext(prompt: string, filePaths: string[]): string {
  const basePrompt =
    prompt.trim() || "Please inspect the attached files and use the local files when needed.";

  if (filePaths.length === 0) {
    return basePrompt;
  }

  return [
    basePrompt,
    "",
    "Attached local files:",
    ...filePaths.map((filePath) => `- ${filePath}`),
    "",
    "Use these local files directly from disk if they are relevant to the request.",
  ].join("\n");
}
