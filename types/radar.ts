export interface RadarSignal {
  id: string;
  name: string;
  department: string;
  level: string;
  hideLevel: boolean | null;
  distance: number;
  lastActiveAt?: string | null;
  angle: number;
}

export type RadarRequestState =
  | { type: "none" }
  | { type: "sent" }
  | { type: "received"; requestId: string }
  | { type: "connected"; conversationId: string };

export interface RadarResponse {
  signals: RadarSignal[];
  requestStates: Record<string, RadarRequestState>;
  remainingPings: number;
  isPending: boolean;
  isGated: boolean;
  pingsDepleted: boolean;
  verificationStatus?: string;
}
