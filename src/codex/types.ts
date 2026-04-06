export interface CodexRunInput {
  prompt: string;
  workingDirectory: string;
  codexThreadId: string | null;
  imagePaths: string[];
  filePaths: string[];
}

export interface CodexRunResult {
  reply: string;
  codexThreadId: string | null;
}
