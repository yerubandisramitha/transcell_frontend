import type { Address } from "./transvidan";

export interface MesenCollection {
  id?: number;
  _id?: string;
  patient_name?: string;
  attender_name?: string;
  age?: number;
  gender?: "male" | "female" | "other" | string;
  age_sex?: string;
  contact_number?: string;
  address?: Address;
  doctor_name?: string;
  hospital_name?: string;
  hospital_address?: Address;
  hospital_contact_no?: string;
  diagnosis?: string;
  source_of_cells?: string;
  type_of_cells?: string;
  cost_per_one_million_cells?: number;
  no_of_million_cells_required?: number;
  total_cells?: number;
  cost?: number;
  mode_of_payment?: "CASH" | "ONLINE";
  date_of_dispatch?: string;
  // Online payment fields (when mode_of_payment === "ONLINE")
  payment_transaction_id?: string;
  payment_transaction_datetime?: string;
  payment_receipt_link?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MesenListParams {
  page_no?: number;
  per_page?: number;
  search?: string;
}

export type CreateMesenPayload = Omit<MesenCollection, "id" | "_id" | "createdAt" | "updatedAt">;
export type UpdateMesenPayload = Partial<CreateMesenPayload>;
