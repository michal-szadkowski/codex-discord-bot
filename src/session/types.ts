export interface SessionBinding {
  key: string;
  channelKey: string;
  sessionDate: string;
  codexThreadId: string | null;
  updatedAt: string;
}

export interface SessionStoreData {
  sessions: Record<string, SessionBinding>;
}
