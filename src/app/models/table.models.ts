export interface Participant {
  id: string;
  name: string;
  claimed: boolean;
  isHost: boolean;
  hasPaid: boolean;
  color: string;
}

export interface Item {
  id: string;
  name: string;
  priceCents: number;
  quantity: number;
  consumedByIds: string[];
}

export interface Table {
  id: string;
  code: string;
  venueName: string;
  serviceFeeEnabled: boolean;
  isClosed: boolean;
  isSessionEnded: boolean;
  closedAt?: string;
  participants: Participant[];
  items: Item[];
}

export interface ConsumedItemDetail {
  itemId: string;
  name: string;
  quantity: number;
  shareCents: number;
}

export interface ParticipantSummary {
  participantId: string;
  name: string;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
  consumedItems: ConsumedItemDetail[];
  hasPaid: boolean;
}

export interface TableSummary {
  code: string;
  venueName: string;
  serviceFeeEnabled: boolean;
  subtotalCents: number;
  serviceFeeCents: number;
  grandTotalCents: number;
  participants: ParticipantSummary[];
}

export interface TableUpdatePayload {
  table: Table;
  summary: TableSummary;
}