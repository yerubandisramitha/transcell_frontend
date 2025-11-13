import type { Hospital } from "@/services/types";
import type { SalesExecutive } from "@/services/types";
import type { PaginationResponse } from "@/services/types";
import type { User } from '@/services/types';
import type { ScellcareLead } from '@/services/types';
import type { PaginationResponse as Pg } from '@/services/types';
import type { Payout } from '@/services/types';

export interface HospitalState {
  list: Hospital[];
  selected: Hospital | null;
  loading: boolean;
  error: string | null;
  pagination: PaginationResponse | null;
}

export const initialHospitalState: HospitalState = {
  list: [],
  selected: null,
  loading: false,
  error: null,
  pagination: null,
};

export interface SalesExecutiveState {
  list: SalesExecutive[];
  selected: SalesExecutive | null;
  loading: boolean;
  error: string | null;
  pagination: PaginationResponse | null;
}

export const initialSalesExecutiveState: SalesExecutiveState = {
  list: [],
  selected: null,
  loading: false,
  error: null,
  pagination: null,
};

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

export const initialAuthState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

export interface ScellcareLeadState {
  list: ScellcareLead[];
  selected: ScellcareLead | null;
  loading: boolean;
  error: string | null;
  pagination: Pg | null;
  reportInfo: { link: string; filename: string } | null;
  reportGenerating: boolean;
}

export const initialScellcareLeadState: ScellcareLeadState = {
  list: [],
  selected: null,
  loading: false,
  error: null,
  pagination: null,
  reportInfo: null,
  reportGenerating: false,
};

export interface PayoutState {
  list: Payout[];
  loading: boolean;
  error: string | null;
  pagination: PaginationResponse | null;
}

export const initialPayoutState: PayoutState = {
  list: [],
  loading: false,
  error: null,
  pagination: null,
};

