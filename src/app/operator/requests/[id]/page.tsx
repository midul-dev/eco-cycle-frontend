"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CalendarCheck, ImagePlus, Loader2, Scale, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import {
  formatStatusLabel,
  getPaymentStatusClassName,
  getRequestStatusClassName,
  getServiceAreaLabel,
  type CollectionRequest,
} from "@/lib/request-types";

const TIME_SLOTS = [
  "08:00 AM - 10:00 AM",
  "10:00 AM - 12:00 PM",
  "12:00 PM - 02:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
];

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const scheduleSchema = z.object({
  scheduledDate: z.string().trim().min(1, "Select a scheduled pickup date"),
  scheduledTimeSlot: z.string().trim().min(1, "Select a pickup time slot"),
});

type ScheduleFormValues = z.infer<typeof scheduleSchema>;

const collectSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: z.string().min(1),
        categoryName: z.string(),
        unitPrice: z.number(),
        estimatedWeightKg: z.number(),
        actualWeightKg: z
          .number()
          .finite("Enter a valid weight")
          .min(0, "Actual weight must be 0 or greater"),
      }),
    )
    .min(1),
  collectionProofImage: z.union([z.url("Invalid image URL"), z.literal("")]),
  collectionNotes: z.string().max(1000),
});

type CollectFormValues = z.infer<typeof collectSchema>;

const POST_COLLECTION_STATUSES = new Set([
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
]);

function toDateInputValue(isoDate?: string | null): string {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().split("T")[0];
}

export default function OperatorRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const requestId = params.id;

  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);

  const scheduleForm = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: { scheduledDate: "", scheduledTimeSlot: TIME_SLOTS[0] },
  });

  const collectForm = useForm<CollectFormValues>({
    resolver: zodResolver(collectSchema),
    defaultValues: {
      items: [],
      collectionProofImage: "",
      collectionNotes: "",
    },
  });

  const { fields: collectFields } = useFieldArray({
    control: collectForm.control,
    name: "items",
  });

  const watchedCollectItems = collectForm.watch("items");
  const watchedProofImage = collectForm.watch("collectionProofImage");

  const previewFinalFee = useMemo(() => {
    return watchedCollectItems.reduce((sum, item) => {
      const weight = Number.isFinite(item.actualWeightKg) ? item.actualWeightKg : 0;
      return sum + weight * item.unitPrice;
    }, 0);
  }, [watchedCollectItems]);

  const hydrateForms = useCallback(
    (data: CollectionRequest) => {
      scheduleForm.reset({
        scheduledDate: toDateInputValue(data.scheduledDate ?? data.preferredDate),
        scheduledTimeSlot: data.scheduledTimeSlot || data.preferredTimeSlot || TIME_SLOTS[0],
      });

      collectForm.reset({
        items: data.items.map((item) => ({
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          unitPrice: item.unitPrice,
          estimatedWeightKg: item.estimatedWeightKg,
          actualWeightKg: item.actualWeightKg ?? item.estimatedWeightKg,
        })),
        collectionProofImage: data.collectionProofImage ?? "",
        collectionNotes: data.collectionNotes ?? "",
      });
    },
    [scheduleForm, collectForm],
  );

  const fetchRequest = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${requestId}`);
      setRequest(res.data);
      hydrateForms(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load request details");
    } finally {
      setLoading(false);
    }
  }, [requestId, hydrateForms]);

  useEffect(() => {
    void fetchRequest();
  }, [fetchRequest]);

  async function onScheduleSubmit(values: ScheduleFormValues) {
    if (!request) return;
    try {
      const res = await apiFetch<CollectionRequest>(`/requests/${request._id}/schedule`, {
        method: "PATCH",
        body: JSON.stringify(values),
      });
      setRequest(res.data);
      hydrateForms(res.data);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to confirm schedule");
    }
  }

  async function handleProofUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Only JPG, PNG, and WEBP images are allowed");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image size must not exceed 5MB");
      return;
    }

    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await apiFetch<{ url: string }>("/uploads/image", {
        method: "POST",
        body: formData,
      });
      collectForm.setValue("collectionProofImage", res.data.url, { shouldValidate: true });
      toast.success("Collection proof image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Proof image upload failed");
    } finally {
      setUploadingProof(false);
    }
  }

  async function onCollectSubmit(values: CollectFormValues) {
    if (!request) return;
    try {
      // Strictly send only categoryId and actualWeightKg — never unitPrice or finalFee
      const res = await apiFetch<CollectionRequest>(`/requests/${request._id}/collect`, {
        method: "PATCH",
        body: JSON.stringify({
          items: values.items.map((item) => ({
            categoryId: item.categoryId,
            actualWeightKg: item.actualWeightKg,
          })),
          collectionProofImage: values.collectionProofImage,
          collectionNotes: values.collectionNotes,
        }),
      });
      setRequest(res.data);
      hydrateForms(res.data);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record collection");
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/operator/requests" />}
        >
          <ArrowLeft className="size-4" />
          Back to Assigned Requests
        </Button>
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center space-y-3">
          <p className="text-sm text-destructive">{error ?? "Request not found"}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchRequest()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const isPostCollection = POST_COLLECTION_STATUSES.has(request.requestStatus);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/operator/requests"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Assigned Requests
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight">{request.requestNumber}</h1>
          <Badge variant="outline" className={getRequestStatusClassName(request.requestStatus)}>
            {formatStatusLabel(request.requestStatus)}
          </Badge>
          <Badge variant="outline" className={getPaymentStatusClassName(request.paymentStatus)}>
            Payment: {formatStatusLabel(request.paymentStatus)}
          </Badge>
        </div>
      </div>

      {/* Customer & Pickup Details */}
      <div className="grid gap-4 rounded-xl border bg-card p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">Customer</p>
          <p className="mt-0.5 font-medium">{request.customer?.name ?? "Unknown"}</p>
          <p className="text-xs text-muted-foreground">{request.customer?.email ?? ""}</p>
          {request.customer?.phone ? (
            <p className="text-xs text-muted-foreground">{request.customer.phone}</p>
          ) : null}
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Service Area</p>
          <p className="mt-0.5 font-medium">{getServiceAreaLabel(request.serviceAreaId)}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Pickup Address</p>
          <p className="mt-0.5 font-medium">{request.pickupAddress}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Preferred Date &amp; Slot</p>
          <p className="mt-0.5 font-medium">
            {new Date(request.preferredDate).toLocaleDateString()} · {request.preferredTimeSlot}
          </p>
        </div>

        {request.scheduledDate ? (
          <div>
            <p className="text-xs text-muted-foreground">Confirmed Schedule</p>
            <p className="mt-0.5 font-medium text-emerald-800">
              {new Date(request.scheduledDate).toLocaleDateString()} · {request.scheduledTimeSlot}
            </p>
          </div>
        ) : null}

        {request.additionalInstructions ? (
          <div className="sm:col-span-2 lg:col-span-3 border-t pt-3">
            <p className="text-xs text-muted-foreground">Customer Instructions</p>
            <p className="mt-0.5">{request.additionalInstructions}</p>
          </div>
        ) : null}
      </div>

      {/* Selected Waste Categories & Saved Unit Prices */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold">Waste Categories &amp; Saved Rates</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Unit Price (Locked)</TableHead>
              <TableHead>Est. Weight</TableHead>
              <TableHead>Actual Weight</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {request.items.map((item, idx) => {
              const weight = item.actualWeightKg ?? item.estimatedWeightKg;
              return (
                <TableRow key={`${item.categoryId}-${idx}`}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {item.wasteImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.wasteImage}
                          alt={item.categoryName}
                          className="size-10 rounded-lg border object-cover shrink-0"
                        />
                      ) : null}
                      <div>
                        <p className="font-medium">{item.categoryName}</p>
                        {item.description ? (
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>${item.unitPrice.toFixed(2)}/kg</TableCell>
                  <TableCell>{item.estimatedWeightKg} kg</TableCell>
                  <TableCell>
                    {item.actualWeightKg !== null ? `${item.actualWeightKg} kg` : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${(weight * item.unitPrice).toFixed(2)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <div className="flex flex-col gap-2 border-t bg-muted/30 px-5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span>
            Estimated Fee: <strong>${request.estimatedFee.toFixed(2)}</strong>
          </span>
          <span>
            Final Fee:{" "}
            <strong className="text-emerald-800">
              {request.finalFee !== null ? `$${request.finalFee.toFixed(2)}` : "Pending collection"}
            </strong>
          </span>
        </div>
      </div>

      {/* Action Panel: APPROVED -> Confirm Pickup Schedule */}
      {request.requestStatus === "APPROVED" ? (
        <form
          onSubmit={scheduleForm.handleSubmit(onScheduleSubmit)}
          className="rounded-xl border border-emerald-200 bg-card p-6 space-y-5"
          noValidate
        >
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CalendarCheck className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold">Confirm Pickup Schedule</h2>
              <p className="text-sm text-muted-foreground">
                Lock in the pickup date and time slot. The customer will be notified.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="scheduled-date">Scheduled Date</Label>
              <Input
                id="scheduled-date"
                type="date"
                {...scheduleForm.register("scheduledDate")}
              />
              {scheduleForm.formState.errors.scheduledDate ? (
                <p className="text-xs text-destructive">
                  {scheduleForm.formState.errors.scheduledDate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="scheduled-slot">Scheduled Time Slot</Label>
              <select
                id="scheduled-slot"
                className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                {...scheduleForm.register("scheduledTimeSlot")}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {scheduleForm.formState.errors.scheduledTimeSlot ? (
                <p className="text-xs text-destructive">
                  {scheduleForm.formState.errors.scheduledTimeSlot.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={scheduleForm.formState.isSubmitting}
            >
              {scheduleForm.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Confirming...
                </>
              ) : (
                "Confirm Pickup Schedule"
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Action Panel: SCHEDULED -> Record Waste Collection */}
      {request.requestStatus === "SCHEDULED" ? (
        <form
          onSubmit={collectForm.handleSubmit(onCollectSubmit)}
          className="rounded-xl border border-emerald-200 bg-card p-6 space-y-5"
          noValidate
        >
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Scale className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold">Record Waste Collection</h2>
              <p className="text-sm text-muted-foreground">
                Enter actual weighed kilograms for each category. Unit prices are locked and the
                final fee is calculated authoritatively on the backend.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {collectFields.map((field, index) => {
              const watchedItem = watchedCollectItems[index];
              const weight = Number.isFinite(watchedItem?.actualWeightKg)
                ? watchedItem.actualWeightKg
                : 0;
              const subtotalPreview = weight * field.unitPrice;
              const itemError = collectForm.formState.errors.items?.[index]?.actualWeightKg;

              return (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-5">
                    <p className="font-medium text-sm">{field.categoryName}</p>
                    <p className="text-xs text-muted-foreground">
                      Saved rate: ${field.unitPrice.toFixed(2)}/kg · Est: {field.estimatedWeightKg}{" "}
                      kg
                    </p>
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <Label htmlFor={`actual-weight-${index}`}>Actual Weight (kg)</Label>
                    <Input
                      id={`actual-weight-${index}`}
                      type="number"
                      step="0.1"
                      min="0"
                      {...collectForm.register(`items.${index}.actualWeightKg`, {
                        valueAsNumber: true,
                      })}
                    />
                    {itemError ? (
                      <p className="text-xs text-destructive">{itemError.message}</p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-3 sm:text-right">
                    <p className="text-xs text-muted-foreground">Preview</p>
                    <p className="text-sm font-semibold">${subtotalPreview.toFixed(2)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm">
            <span className="text-emerald-900">
              Estimated Final Fee Preview (read-only)
            </span>
            <span className="text-lg font-semibold text-emerald-950">
              ${previewFinalFee.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2">
            <Label>Collection Proof Image (optional)</Label>
            <div className="flex flex-wrap items-center gap-4">
              {watchedProofImage ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={watchedProofImage}
                    alt="Collection proof preview"
                    className="size-16 rounded-lg border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => collectForm.setValue("collectionProofImage", "")}
                    className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-destructive text-white"
                    aria-label="Remove proof image"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ) : (
                <div className="flex size-16 items-center justify-center rounded-lg border border-dashed text-muted-foreground">
                  <ImagePlus className="size-5" />
                </div>
              )}

              <div className="space-y-1">
                <Label
                  htmlFor="collection-proof-upload"
                  className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
                >
                  {uploadingProof ? <Loader2 className="size-3.5 animate-spin" /> : null}
                  {uploadingProof
                    ? "Uploading..."
                    : watchedProofImage
                      ? "Replace proof photo"
                      : "Upload proof photo"}
                </Label>
                <input
                  id="collection-proof-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingProof}
                  onChange={(e) => void handleProofUpload(e)}
                />
                <p className="text-xs text-muted-foreground">JPG, PNG, or WEBP up to 5MB</p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="collection-notes">Collection Notes (optional)</Label>
            <Textarea
              id="collection-notes"
              rows={3}
              placeholder="Notes on waste condition, weighing, or pickup handoff"
              {...collectForm.register("collectionNotes")}
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={collectForm.formState.isSubmitting || uploadingProof}
            >
              {collectForm.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Recording...
                </>
              ) : (
                "Record Collection & Finalize Fee"
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Read-only Collection Summary (AWAITING_PAYMENT or later) */}
      {isPostCollection ? (
        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Collection Summary</h2>
              {request.collectedAt ? (
                <p className="text-xs text-muted-foreground">
                  Collected on {new Date(request.collectedAt).toLocaleString()}
                </p>
              ) : null}
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-right">
              <p className="text-[11px] text-emerald-800">Backend Final Fee</p>
              <p className="text-lg font-semibold text-emerald-950">
                ${(request.finalFee ?? 0).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            {request.collectionProofImage ? (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Collection Proof Image</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={request.collectionProofImage}
                  alt="Collection proof"
                  className="max-h-56 w-auto rounded-lg border object-cover"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Collection Notes</p>
              <p className="rounded-lg bg-muted/40 p-3 text-sm">
                {request.collectionNotes || "No collection notes recorded."}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
