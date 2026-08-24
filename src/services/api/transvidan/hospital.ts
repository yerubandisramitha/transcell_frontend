import { transvidanApiCall } from "../config";
import type { ApiResponse } from "@/services/types";

export interface TransvidhanHospital {
  _id: string;
  id:number;
  hospital_name: string;
  hospital_address: {
    street_no?: string;
    block?: string;
    area?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    full_address?: string;
  };
  departments?: string;
  doctor_name?: string;
  doctor_email?: string;
  hospital_primary_phone?: string;
  hospital_alternate_phone?: string;
  doctor_primary_phone?: string;
  doctor_alternate_phone?: string;
  hospital_email: string;
  is_active: boolean;
  isAdminCreated?: boolean;
  cd34_actual_amount?: string;
  cd34_final_amount?: string;
  tcr_actual_amount?: string;
  tcr_final_amount?: string;
}

export interface TransvidhanHospitalListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateTransvidhanHospitalPayload {
  hospital_name: string;
  hospital_address: {
    street_no?: string;
    block?: string;
    area?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    full_address?: string;
  };
  departments?: string;
  doctor_name?: string;
  doctor_email?: string;
  hospital_primary_phone?: string;
  hospital_alternate_phone?: string;
  doctor_primary_phone?: string;
  doctor_alternate_phone?: string;
  hospital_email: string;
  isAdminCreated?: boolean;
  cd34_actual_amount?: number;
  cd34_final_amount?: number;
  tcr_actual_amount?: number;
  tcr_final_amount?: number;
}

export interface UpdateTransvidhanHospitalPayload {
  hospital_name?: string;
  hospital_address?: {
    street_no?: string;
    block?: string;
    area?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    full_address?: string;
  };
  departments?: string;
  doctor_name?: string;
  doctor_email?: string;
  hospital_primary_phone?: string;
  hospital_alternate_phone?: string;
  doctor_primary_phone?: string;
  doctor_alternate_phone?: string;
  hospital_email?: string;
  is_active?: boolean;
  cd34_actual_amount?: number;
  cd34_final_amount?: number;
  tcr_actual_amount?: number;
  tcr_final_amount?: number;
}

export interface TransvidhanHospitalListResponse {
  meta: { status: boolean; message: string; pagination?: any };
  data: {
    docs: TransvidhanHospital[];
    totalDocs: number;
    limit: number;
    page: number;
    totalPages: number;
  };
}

const buildQueryString = (params?: TransvidhanHospitalListParams) => {
  const query = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (typeof value !== "undefined" && value !== null && value !== "") {
      query.append(key, String(value));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : "";
};

export const transvidhanHospitalApi = {
  list: (params?: TransvidhanHospitalListParams) =>
    transvidanApiCall<TransvidhanHospitalListResponse>(`/hospital${buildQueryString(params)}`),

  get: (id: string) =>
    transvidanApiCall<ApiResponse<TransvidhanHospital>>(`/hospital/${id}`),

  create: (payload: CreateTransvidhanHospitalPayload) =>
    transvidanApiCall<ApiResponse<TransvidhanHospital>>(`/hospital`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateTransvidhanHospitalPayload) =>
    transvidanApiCall<ApiResponse<TransvidhanHospital>>(`/hospital/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  delete: (id: string) =>
    transvidanApiCall<ApiResponse<any>>(`/hospital/${id}`, {
      method: "DELETE",
    }),
};
