export type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";

export interface PopulatedServiceArea {
  _id: string;
  name: string;
  city: string;
  isActive?: boolean;
}

export interface CollectionRequestItem {
  categoryId: string;
  categoryName: string;
  unitPrice: number;
  estimatedWeightKg: number;
  actualWeightKg: number | null;
  description?: string;
  wasteImage?: string;
  recycling?: {
    recyclableWeightKg: number;
    nonRecyclableWeightKg: number;
    recyclingCenterId: string | null;
    processingNotes?: string;
    processingStatus: "PENDING" | "PROCESSED";
  };
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface CollectionRequest {
  _id: string;
  requestNumber: string;
  customerId: string;
  operatorId: string | null;
  customer?: UserSummary | null;
  operator?: UserSummary | null;
  serviceAreaId: PopulatedServiceArea | string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  additionalInstructions?: string;
  items: CollectionRequestItem[];
  estimatedFee: number;
  finalFee: number | null;
  requestStatus: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  scheduledDate?: string | null;
  scheduledTimeSlot?: string;
  collectedAt?: string | null;
  collectionProofImage?: string;
  collectionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export const REQUEST_STATUS_OPTIONS: RequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

export const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
];

export const REQUEST_TIMELINE_STEPS: RequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
];

export const CANCELLABLE_REQUEST_STATUSES = new Set<RequestStatus>([
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
]);

export function formatStatusLabel(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export function getRequestStatusClassName(status: RequestStatus): string {
  switch (status) {
    case "REQUESTED":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "APPROVED":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "SCHEDULED":
      return "bg-indigo-50 text-indigo-800 border-indigo-200";
    case "COLLECTED":
      return "bg-cyan-50 text-cyan-800 border-cyan-200";
    case "AWAITING_PAYMENT":
      return "bg-orange-50 text-orange-800 border-orange-200";
    case "PAID":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "COMPLETED":
      return "bg-emerald-700 text-white border-emerald-700";
    case "REJECTED":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "CANCELLED":
      return "bg-zinc-100 text-zinc-700 border-zinc-200";
    default:
      return "bg-zinc-100 text-zinc-700 border-zinc-200";
  }
}

export function getPaymentStatusClassName(status: PaymentStatus): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "PENDING":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "FAILED":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "UNPAID":
    default:
      return "bg-zinc-100 text-zinc-700 border-zinc-200";
  }
}

export function getServiceAreaLabel(area: PopulatedServiceArea | string): string {
  if (typeof area === "string") return area;
  return `${area.name}, ${area.city}`;
}
