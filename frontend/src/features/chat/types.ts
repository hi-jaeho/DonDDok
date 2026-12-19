export type ChatSession = {
  sessionId: number;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type ChatMessage = {
  messageId: number | string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt?: string;
};

export type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
};
