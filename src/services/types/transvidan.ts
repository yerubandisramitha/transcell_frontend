export type TransvidanStage =
  | "patient-enrollment"
  | "donor-selection"
  | "work-orders"
  | "sample-tracking"
  | "sample-processing"
  | "product-shipment"
  | "follow-up-1"
  | "follow-up-2"
  | "follow-up-3"
  | "completed";

export interface Address {
  street_no: string;
  block: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

export interface NomineeDetails {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  date_of_birth?: string;
  contact_number?: string;
  email?: string;
  gender?: string;
  address?: Address;
  relationship_with_patient?: string;
}

export interface HospitalDetails {
  name?: string;
  doctor_name?: string;
  contact_number?: string;
  address?: Address;
}

export interface DoctorDetails {
  name?: string;
  mobile_number?: string;
  landline_number?: string;
  address?: Address;
}

export interface AttendantDetails {
  name?: string;
  contact_number?: string;
  relationship_with_patient?: string;
}

export interface MedicalInformation {
  patient_condition?: string;
  medical_records?: string[];
}

export interface DonorDetails {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  date_of_birth?: string;
  contact_number?: string;
  email?: string;
  gender?: string;
  address?: Address;
  relationship_with_patient?: string;
}

export interface TransvidanCase {
  id?: number;
  // Patient Details
  first_name: string;
  middle_name?: string;
  last_name: string;
  date_of_birth: string;
  age: number;
  mobile_number: string;
  email: string;
  gender?: string;
  address: Address;

  // Nominee Details
  nominee_details?: NomineeDetails;

  // Hospital Details
  hospital_details?: HospitalDetails;

  // Doctor Details
  // doctor_details?: DoctorDetails;

  // Attendant Details
  attendant_details?: AttendantDetails;

  // Medical Information
  medical_information?: MedicalInformation;

  // Donor Details
  donor_details?: DonorDetails;

  // Part B - Additional Details
  doctor2_details?: DoctorDetails;
  hospital2_details?: HospitalDetails;
  is_pickup_drop_same?: boolean;
  pickup_address?: Address;

  // Terms and Status
  terms_accepted?: boolean;
  consent_signature?: string;
  status?: string;
  submitted_at?: string;

  // Metadata
  source?: string;
  enrollment_step?: TransvidanStage;
  created_by_id?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TransvidanListParams {
  page_no?: number;
  per_page?: number;
  status?: string;
  search?: string;
}

export interface CreateTransvidanPayload extends Omit<TransvidanCase, 'id' | 'createdAt' | 'updatedAt'> {}

export interface UpdateTransvidanPayload extends Partial<TransvidanCase> {}
