export type DraftClass = 'micro' | 'short' | 'standard' | 'extended';

export type PurposeClass =
  | 'intro'
  | 'follow_up'
  | 'nudge'
  | 'post_meeting'
  | 'proposal'
  | 'pricing'
  | 'resource_share'
  | 'reconnect';

export type RelationshipState =
  | 'cold'
  | 'warm'
  | 'active'
  | 'established';

export type MessageTemperature =
  | 'cool'
  | 'warm'
  | 'hot';

export type AskBurden =
  | 'AB1'
  | 'AB2'
  | 'AB3'
  | 'AB4'
  | 'AB5';

export type ReaderProfile = {
  decisionStyle?: 'fast' | 'deliberate' | 'consensus_driven' | 'cautious';
  communicationStyle?: 'brief' | 'contextual' | 'relational' | 'analytical';
  pressureTolerance?: 'low' | 'medium' | 'high';
  clarityPreference?: 'concise' | 'layered' | 'detailed';
  responsePattern?: 'quick' | 'delayed' | 'inconsistent' | 'rare';
  authoritySensitivity?: 'low' | 'medium' | 'high';
  trustMode?: 'proof_first' | 'relationship_first' | 'outcome_first';
};

export type ThreadMessage = {
  role: 'sender' | 'reader';
  text: string;
  timestamp?: string;
};

export type AnalysisContext = {
  draftClass: DraftClass;
  purposeClass: PurposeClass;
  relationshipState: RelationshipState;
  messageTemperature: MessageTemperature;
  askBurden: AskBurden;
  threadHistory?: ThreadMessage[];
  readerProfile?: ReaderProfile;
};
