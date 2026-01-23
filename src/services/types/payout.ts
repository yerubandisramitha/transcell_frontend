import type { PaginationResponse } from './api';

export interface Payout {
  id: number;
  payment_transaction_id: string;
  client_unique_id: string;
  amount: number;
  category: string;
  payment_status: string;
  created_by_id: number | null;
  created_by_name: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PayoutListParams {
  page_no?: number;
  per_page?: number;
  category?: string;
  payment_status?: string;
  payment_transaction_id?: string;
}

export interface PayoutListResponse {
  data: Payout[];
  pagination: PaginationResponse | null;
}
