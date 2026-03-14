export interface Advisor {
  id: string;
  name: string;
  systemPrompt: string;
  isPublic: boolean;
  creatorId: string | null;
}

export interface AdvisorNodeData {
  advisorId: string;
  name: string;
  emoji: string;
  isLoading?: boolean;
  hasConnections?: boolean;
  [key: string]: unknown;
}

export interface QuestionNodeData {
  text: string;
  isSkeleton?: boolean;
  advisorNodeId: string;
  [key: string]: unknown;
}
