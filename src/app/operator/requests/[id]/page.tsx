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
        <div className="space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-56" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Button
          variant="outline"
          className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
          nativeButton={false}
          render={<Link href="/operator/requests" />}
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          Back to assigned requests
        </Button>
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-700">{error ?? "Request not found"}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void fetchRequest()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const isPostCollection = POST_COLLECTION_STATUSES.has(request.requestStatus);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="min-w-0 space-y-2">
        <Link
          href="/operator/requests"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} />
          Back to assigned requests
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
            {request.requestNumber}
          </h1>
          <Badge
            variant="outline"
            className={`rounded-md ${getRequestStatusClassName(request.requestStatus)}`}
          >
            {formatStatusLabel(request.requestStatus)}
          </Badge>
          <Badge
            variant="outline"
            className={`rounded-md ${getPaymentStatusClassName(request.paymentStatus)}`}
          >
            Payment: {formatStatusLabel(request.paymentStatus)}
          </Badge>
        </div>
      </div>

      {/* Customer & Pickup Details */}
      <dl className="grid gap-4 rounded-xl border border-border bg-card p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Customer</dt>
          <dd className="mt-1 space-y-0.5">
            <p className="font-medium text-foreground">{request.customer?.name ?? "Unknown"}</p>
            {request.customer?.email ? (
              <p className="break-all text-xs text-muted-foreground">{request.customer.email}</p>
            ) : null}
            {request.customer?.phone ? (
              <p className="text-xs tabular-nums text-muted-foreground">{request.customer.phone}</p>
            ) : null}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Service area</dt>
          <dd className="mt-1 font-medium text-foreground">
            {getServiceAreaLabel(request.serviceAreaId)}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Pickup address</dt>
          <dd className="mt-1 font-medium text-foreground">{request.pickupAddress}</dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Preferred date and slot</dt>
          <dd className="mt-1 font-medium tabular-nums text-foreground">
            {new Date(request.preferredDate).toLocaleDateString()} · {request.preferredTimeSlot}
          </dd>
        </div>

        {request.scheduledDate ? (
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Confirmed schedule</dt>
            <dd className="mt-1 font-medium tabular-nums text-primary">
              {new Date(request.scheduledDate).toLocaleDateString()} · {request.scheduledTimeSlot}
            </dd>
          </div>
        ) : null}

        {request.additionalInstructions ? (
          <div className="min-w-0 border-t border-border pt-3 sm:col-span-2 lg:col-span-3">
            <dt className="text-xs text-muted-foreground">Customer instructions</dt>
            <dd className="mt-1 text-foreground">{request.additionalInstructions}</dd>
          </div>
        ) : null}
      </dl>

      {/* Selected Waste Categories & Saved Unit Prices */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-sm font-semibold text-foreground">
            Waste categories and saved rates
          </h2>
        </div>
        <div className="overflow-x-auto">
          <Table className="min-w-[540px]">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/50 hover:bg-muted/50">
                <TableHead className="px-5 py-3 text-xs font-medium text-muted-foreground">
                  Category
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Locked rate
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Est. weight
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                  Actual weight
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                  Amount
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {request.items.map((item, idx) => {
                const weight = item.actualWeightKg ?? item.estimatedWeightKg;
                return (
                  <TableRow key={`${item.categoryId}-${idx}`} className="border-border">
                    <TableCell className="px-5 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {item.wasteImage ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.wasteImage}
                            alt={item.categoryName}
                            className="size-10 shrink-0 rounded-lg border border-border object-cover"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{item.categoryName}</p>
                          {item.description ? (
                            <p className="text-xs text-muted-foreground">{item.description}</p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
                      ${item.unitPrice.toFixed(2)}/kg
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
                      {item.estimatedWeightKg} kg
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-foreground">
                      {item.actualWeightKg !== null ? `${item.actualWeightKg} kg` : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums text-foreground">
                      ${(weight * item.unitPrice).toFixed(2)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-muted-foreground">Estimated fee: </span>
            <span className="font-medium tabular-nums text-foreground">
              ${request.estimatedFee.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Final fee: </span>
            <span className="font-semibold tabular-nums text-foreground">
              {request.finalFee !== null ? `$${request.finalFee.toFixed(2)}` : "Pending collection"}
            </span>
          </div>
        </div>
      </div>

      {/* Action Panel: APPROVED -> Confirm Pickup Schedule */}
      {request.requestStatus === "APPROVED" ? (
        <form
          onSubmit={scheduleForm.handleSubmit(onScheduleSubmit)}
          className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
          noValidate
        >
          <div className="flex items-start gap-3">
            <CalendarCheck
              className="mt-0.5 size-[18px] shrink-0 text-muted-foreground"
              strokeWidth={1.75}
            />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">Confirm pickup schedule</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Lock in the pickup date and time slot. The customer will be notified.
              </p>
            </div>
          </div>

          <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="scheduled-date" className="text-sm font-medium text-foreground">
                Scheduled date
              </Label>
              <Input
                id="scheduled-date"
                type="date"
                className="h-10 rounded-lg border-input bg-card tabular-nums"
                {...scheduleForm.register("scheduledDate")}
              />
              {scheduleForm.formState.errors.scheduledDate ? (
                <p className="text-xs text-destructive">
                  {scheduleForm.formState.errors.scheduledDate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="scheduled-slot" className="text-sm font-medium text-foreground">
                Scheduled time slot
              </Label>
              <select
                id="scheduled-slot"
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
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

          <div className="flex justify-end border-t border-border pt-5">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={scheduleForm.formState.isSubmitting}
            >
              {scheduleForm.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Confirming...
                </>
              ) : (
                "Confirm pickup schedule"
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Action Panel: SCHEDULED -> Record Waste Collection */}
      {request.requestStatus === "SCHEDULED" ? (
        <form
          onSubmit={collectForm.handleSubmit(onCollectSubmit)}
          className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
          noValidate
        >
          <div className="flex items-start gap-3">
            <Scale
              className="mt-0.5 size-[18px] shrink-0 text-muted-foreground"
              strokeWidth={1.75}
            />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">Record waste collection</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Enter actual weighed kilograms for each category. Unit prices are locked and the
                final fee is calculated on the backend.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border border-y border-border">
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
                  className="grid gap-3 py-4 sm:grid-cols-12 sm:items-end"
                >
                  <div className="min-w-0 sm:col-span-5">
                    <p className="text-sm font-medium text-foreground">{field.categoryName}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      Saved rate: ${field.unitPrice.toFixed(2)}/kg · Est: {field.estimatedWeightKg}{" "}
                      kg
                    </p>
                  </div>

                  <div className="space-y-1.5 sm:col-span-4">
                    <Label
                      htmlFor={`actual-weight-${index}`}
                      className="text-xs font-medium text-foreground"
                    >
                      Actual weight (kg)
                    </Label>
                    <Input
                      id={`actual-weight-${index}`}
                      type="number"
                      step="0.1"
                      min="0"
                      className="h-10 rounded-lg border-input bg-card tabular-nums"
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
                    <p className="text-sm font-semibold tabular-nums text-foreground">
                      ${subtotalPreview.toFixed(2)}
                    </p>
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-2 py-4 text-sm">
              <span className="font-medium text-foreground">
                Estimated final fee preview (read-only)
              </span>
              <span className="text-lg font-semibold tabular-nums text-foreground">
                ${previewFinalFee.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">
              Collection proof image (optional)
            </Label>
            <div className="flex flex-wrap items-center gap-4">
              {watchedProofImage ? (
                <div className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={watchedProofImage}
                    alt="Collection proof preview"
                    className="size-16 rounded-lg border border-border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => collectForm.setValue("collectionProofImage", "")}
                    className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-destructive text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Remove proof image"
                  >
                    <X className="size-3" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground">
                  <ImagePlus className="size-5" strokeWidth={1.75} />
                </div>
              )}

              <div className="space-y-1.5">
                <Label
                  htmlFor="collection-proof-upload"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  {uploadingProof ? (
                    <Loader2
                      className="size-4 animate-spin text-muted-foreground"
                      strokeWidth={1.75}
                    />
                  ) : null}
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
            <Label htmlFor="collection-notes" className="text-sm font-medium text-foreground">
              Collection notes (optional)
            </Label>
            <Textarea
              id="collection-notes"
              rows={3}
              className="rounded-lg border-input bg-card"
              placeholder="Notes on waste condition, weighing, or pickup handoff"
              {...collectForm.register("collectionNotes")}
            />
          </div>

          <div className="flex justify-end border-t border-border pt-5">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={collectForm.formState.isSubmitting || uploadingProof}
            >
              {collectForm.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Recording...
                </>
              ) : (
                "Record collection and finalize fee"
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Read-only Collection Summary (AWAITING_PAYMENT or later) */}
      {isPostCollection ? (
        <div className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">Collection summary</h2>
              {request.collectedAt ? (
                <p className="text-xs tabular-nums text-muted-foreground">
                  Collected on {new Date(request.collectedAt).toLocaleString()}
                </p>
              ) : null}
            </div>
            <div className="shrink-0 text-left sm:text-right">
              <p className="text-xs text-muted-foreground">Backend final fee</p>
              <p className="text-xl font-semibold tracking-tight tabular-nums text-foreground">
                ${(request.finalFee ?? 0).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="grid gap-5 text-sm sm:grid-cols-2">
            {request.collectionProofImage ? (
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs text-muted-foreground">Collection proof image</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={request.collectionProofImage}
                  alt="Collection proof"
                  className="max-h-56 w-auto max-w-full rounded-lg border border-border object-cover"
                />
              </div>
            ) : null}

            <div className="min-w-0 space-y-1.5">
              <p className="text-xs text-muted-foreground">Collection notes</p>
              <p className="text-sm leading-relaxed text-foreground">
                {request.collectionNotes || "No collection notes recorded."}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
