
export enum WaitlistStatus {
  WAITING = 'WAITING',
  NOTIFIED = 'NOTIFIED',
  SEATED = 'SEATED',
  CANCELLED = 'CANCELLED'
}

export interface WaitlistEntry {
  id: string;
  name: string;
  phone: string;
  partySize: number;
  status: WaitlistStatus;
  createdAt: string;
  notifiedAt?: string;
  seatedAt?: string;
}

export interface WaitlistStats {
  totalWaiting: number;
  averageWaitTime: number; // in minutes
  peakPartySize: number;
}
