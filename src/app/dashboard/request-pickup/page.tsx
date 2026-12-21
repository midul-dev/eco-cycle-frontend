"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import type { CollectionRequest } from "@/lib/request-types";
import {
  useActiveCategories,
  type PublicWasteCategory,
} from "@/lib/use-active-categories";

interface ServiceAreaOption {
  _id: string;
  name: string;
  city: string;
}

const TIME_SLOTS = [
  "08:00 AM - 10:00 AM",
  "10:00 AM - 12:00 PM",
  "12:00 PM - 02:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
];

const STEPS = [
  { id: 1, title: "Categories" },
  { id: 2, title: "Weights and photos" },
  { id: 3, title: "Pickup details" },
  { id: 4, title: "Review" },
];

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const pickupItemSchema = z.object({
  categoryId: z.string().min(1),
  estimatedWeightKg: z
    .number()
    .finite("Enter a valid weight")
    .min(0.1, "Weight must be at least 0.1 kg"),
  description: z.string().max(500),
  wasteImage: z.union([z.url("Invalid image URL"), z.literal("")]),
});

const pickupFormSchema = z.object({
  items: z.array(pickupItemSchema).min(1, "Select at least one waste category"),
  serviceAreaId: z.string().min(1, "Select a service area"),
  pickupAddress: z.string().trim().min(5, "Enter a complete pickup address"),
  preferredDate: z.string().min(1, "Select a preferred date"),
  preferredTimeSlot: z.string().min(1, "Select a preferred time slot"),
  additionalInstructions: z.string().max(500),
});

type PickupFormValues = z.infer<typeof pickupFormSchema>;

export default function RequestPickupPage() {
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useActiveCategories();

  const [areas, setAreas] = useState<ServiceAreaOption[]>([]);
  const [areasLoading, setAreasLoading] = useState(true);
  const [areasError, setAreasError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<CollectionRequest | null>(null);

  const today = useMemo(() => new Date().toISOString().split("T")[0], []);

  const form = useForm<PickupFormValues>({
    resolver: zodResolver(pickupFormSchema),
    defaultValues: {
      items: [],
      serviceAreaId: "",
      pickupAddress: "",
      preferredDate: "",
      preferredTimeSlot: TIME_SLOTS[0],
      additionalInstructions: "",
    },
    mode: "onTouched",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items");
  const watchedAreaId = form.watch("serviceAreaId");
  const watchedAddress = form.watch("pickupAddress");
  const watchedDate = form.watch("preferredDate");
  const watchedSlot = form.watch("preferredTimeSlot");
  const watchedInstructions = form.watch("additionalInstructions");

  const categoryMap = useMemo(() => {
    const map = new Map<string, PublicWasteCategory>();
    for (const cat of categories) {
      map.set(cat._id, cat);
    }
    return map;
  }, [categories]);

  const selectedArea = useMemo(
    () => areas.find((area) => area._id === watchedAreaId) ?? null,
    [areas, watchedAreaId],
  );

  const estimatedTotal = useMemo(() => {
    return watchedItems.reduce((sum, item) => {
      const cat = categoryMap.get(item.categoryId);
      const weight = Number.isFinite(item.estimatedWeightKg) ? item.estimatedWeightKg : 0;
      return sum + (cat ? cat.pricePerKg * weight : 0);
    }, 0);
  }, [watchedItems, categoryMap]);

  const fetchAreas = useCallback(async () => {
    setAreasLoading(true);
    setAreasError(null);
    try {
      const res = await apiFetch<ServiceAreaOption[]>("/areas", { requireAuth: false });
      setAreas(res.data);
    } catch (err) {
      setAreasError(err instanceof Error ? err.message : "Failed to load service areas");
    } finally {
      setAreasLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAreas();
  }, [fetchAreas]);

  function toggleCategory(categoryId: string) {
    const existingIndex = fields.findIndex((field) => field.categoryId === categoryId);
    if (existingIndex >= 0) {
      remove(existingIndex);
    } else {
      append({
        categoryId,
        estimatedWeightKg: 1,
        description: "",
        wasteImage: "",
      });
    }
  }

  async function handleItemImageUpload(index: number, event: ChangeEvent<HTMLInputElement>) {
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

    setUploadingIndex(index);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await apiFetch<{ url: string }>("/uploads/image", {
        method: "POST",
        body: formData,
      });
      form.setValue(`items.${index}.wasteImage`, res.data.url, { shouldValidate: true });
      toast.success("Waste photo uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingIndex(null);
    }
  }

  async function handleNext() {
    if (step === 1) {
      const ok = await form.trigger("items");
      if (!ok || fields.length === 0) {
        toast.error("Select at least one waste category to continue");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const ok = await form.trigger("items");
      if (!ok) {
        toast.error("Please enter valid estimated weights for all items");
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      const ok = await form.trigger([
        "serviceAreaId",
        "pickupAddress",
        "preferredDate",
        "preferredTimeSlot",
        "additionalInstructions",
      ]);
      if (!ok) {
        toast.error("Please complete all required pickup details");
        return;
      }
      setStep(4);
    }
  }

  async function onSubmit(values: PickupFormValues) {
    if (step !== 4) return;
    try {
      const res = await apiFetch<CollectionRequest>("/requests", {
        method: "POST",
        body: JSON.stringify({
          serviceAreaId: values.serviceAreaId,
          pickupAddress: values.pickupAddress,
          preferredDate: values.preferredDate,
          preferredTimeSlot: values.preferredTimeSlot,
          additionalInstructions: values.additionalInstructions,
          items: values.items.map((item) => ({
            categoryId: item.categoryId,
            estimatedWeightKg: item.estimatedWeightKg,
            description: item.description,
            wasteImage: item.wasteImage,
          })),
        }),
      });
      toast.success(res.message);
      setSubmittedRequest(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit request");
    }
  }

  if (submittedRequest) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="space-y-6 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800">
            <CheckCircle2 className="size-6" strokeWidth={1.75} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Pickup request submitted
            </h1>
            <p className="text-sm text-muted-foreground">
              Your request is saved and awaiting admin review.
            </p>
          </div>
          <div className="border-y border-border py-4">
            <p className="text-xs font-medium text-muted-foreground">Request number</p>
            <p className="mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums text-foreground">
              {submittedRequest.requestNumber}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Estimated fee:{" "}
              <span className="font-semibold tabular-nums text-foreground">
                ${submittedRequest.estimatedFee.toFixed(2)}
              </span>{" "}
              — final fee is calculated from actual weighed collection.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              nativeButton={false}
              render={<Link href={`/dashboard/requests/${submittedRequest._id}`} />}
            >
              View request details
            </Button>
            <Button
              variant="outline"
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              nativeButton={false}
              render={<Link href="/dashboard/requests" />}
            >
              My requests
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Request waste pickup
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Complete the 4 steps below to schedule a doorstep collection.
        </p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isDone = step > s.id;
          return (
            <li
              key={s.id}
              className={cn(
                "flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm",
                isCurrent
                  ? "border-primary bg-card font-medium text-foreground"
                  : isDone
                    ? "border-border bg-card text-foreground"
                    : "border-border bg-muted/50 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-medium tabular-nums",
                  isCurrent
                    ? "bg-primary text-primary-foreground"
                    : isDone
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {isDone ? <Check className="size-3.5" strokeWidth={1.75} /> : s.id}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          );
        })}
      </ol>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6"
        noValidate
      >
        {/* Step 1: Select Waste Categories */}
        {step === 1 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                1. Select waste categories
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose one or more active categories for this pickup.
              </p>
            </div>

            {categoriesError ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-700">{categoriesError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg border-red-200 bg-card text-red-700 hover:bg-red-100"
                  onClick={() => void refetchCategories()}
                >
                  Retry
                </Button>
              </div>
            ) : categoriesLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="overflow-hidden rounded-xl border border-border bg-card"
                  >
                    <Skeleton className="aspect-[16/9] w-full rounded-none" />
                    <div className="space-y-2 p-3.5">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3.5 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : categories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                No active waste categories are available right now.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => {
                  const selected = fields.some((field) => field.categoryId === category._id);
                  return (
                    <button
                      key={category._id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCategory(category._id)}
                      className={cn(
                        "flex min-w-0 flex-col overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                        selected
                          ? "border-primary bg-muted/40 ring-1 ring-primary"
                          : "border-border bg-card hover:border-slate-300",
                      )}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover"
                        />
                        {selected ? (
                          <span className="absolute right-2.5 top-2.5 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-3.5" strokeWidth={2} />
                          </span>
                        ) : null}
                      </div>
                      <div className="space-y-1.5 p-4">
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <span className="min-w-0 truncate text-sm font-semibold text-foreground">
                            {category.name}
                          </span>
                          <Badge
                            variant="outline"
                            className="shrink-0 rounded-md border-border bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-foreground"
                          >
                            ${category.pricePerKg.toFixed(2)}/kg
                          </Badge>
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {category.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {form.formState.errors.items?.message ? (
              <p className="text-xs text-destructive">{form.formState.errors.items.message}</p>
            ) : null}
          </div>
        ) : null}

        {/* Step 2: Weights, Description & Optional Image */}
        {step === 2 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                2. Estimate weights and add photos
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Provide estimated weight for each selected category. Photos and notes are optional.
              </p>
            </div>

            <div className="divide-y divide-border border-t border-border">
              {fields.map((field, index) => {
                const category = categoryMap.get(field.categoryId);
                const itemImage = watchedItems[index]?.wasteImage ?? "";
                const itemError = form.formState.errors.items?.[index];

                return (
                  <div key={field.id} className="space-y-4 py-5 first:pt-5 last:pb-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-foreground">
                          {category?.name ?? "Selected category"}
                        </h3>
                        {category ? (
                          <p className="text-xs tabular-nums text-muted-foreground">
                            Rate: ${category.pricePerKg.toFixed(2)} / kg
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-10 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"
                        onClick={() => remove(index)}
                        aria-label={`Remove ${category?.name ?? "item"}`}
                      >
                        <X className="size-4" strokeWidth={1.75} />
                      </Button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={`weight-${index}`} className="text-sm font-medium text-foreground">
                          Estimated weight (kg)
                        </Label>
                        <Input
                          id={`weight-${index}`}
                          type="number"
                          step="0.1"
                          min="0.1"
                          className="h-10 rounded-lg border-input bg-card tabular-nums"
                          {...form.register(`items.${index}.estimatedWeightKg`, {
                            valueAsNumber: true,
                          })}
                        />
                        {itemError?.estimatedWeightKg ? (
                          <p className="text-xs text-destructive">
                            {itemError.estimatedWeightKg.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium text-foreground">
                          Waste photo (optional)
                        </Label>
                        <div className="flex items-center gap-3">
                          {itemImage ? (
                            <div className="relative shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={itemImage}
                                alt="Uploaded waste"
                                className="size-10 rounded-lg border border-border object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => form.setValue(`items.${index}.wasteImage`, "")}
                                className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-destructive text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                aria-label="Remove photo"
                              >
                                <X className="size-3" strokeWidth={1.75} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground">
                              <ImagePlus className="size-4" strokeWidth={1.75} />
                            </div>
                          )}

                          <Label
                            htmlFor={`item-image-${index}`}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                          >
                            {uploadingIndex === index ? (
                              <Loader2 className="size-4 animate-spin text-muted-foreground" strokeWidth={1.75} />
                            ) : null}
                            {uploadingIndex === index
                              ? "Uploading..."
                              : itemImage
                                ? "Change photo"
                                : "Upload photo"}
                          </Label>
                          <input
                            id={`item-image-${index}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={uploadingIndex === index}
                            onChange={(e) => void handleItemImageUpload(index, e)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`desc-${index}`} className="text-sm font-medium text-foreground">
                        Item description (optional)
                      </Label>
                      <Textarea
                        id={`desc-${index}`}
                        rows={2}
                        className="rounded-lg border-input bg-card"
                        placeholder="e.g., 2 bags of rinsed PET bottles and containers"
                        {...form.register(`items.${index}.description`)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Step 3: Pickup Details */}
        {step === 3 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                3. Pickup address and schedule
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tell us where and when our operator should collect your recyclables.
              </p>
            </div>

            {areasError ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-sm text-red-700">{areasError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg border-red-200 bg-card text-red-700 hover:bg-red-100"
                  onClick={() => void fetchAreas()}
                >
                  Retry
                </Button>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="service-area" className="text-sm font-medium text-foreground">
                  Service area
                </Label>
                {areasLoading ? (
                  <Skeleton className="h-10 w-full rounded-lg" />
                ) : (
                  <select
                    id="service-area"
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                    {...form.register("serviceAreaId")}
                  >
                    <option value="">Select an active service area</option>
                    {areas.map((area) => (
                      <option key={area._id} value={area._id}>
                        {area.name}, {area.city}
                      </option>
                    ))}
                  </select>
                )}
                {form.formState.errors.serviceAreaId ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.serviceAreaId.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preferred-date" className="text-sm font-medium text-foreground">
                  Preferred date
                </Label>
                <Input
                  id="preferred-date"
                  type="date"
                  min={today}
                  className="h-10 rounded-lg border-input bg-card tabular-nums"
                  {...form.register("preferredDate")}
                />
                {form.formState.errors.preferredDate ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.preferredDate.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="time-slot" className="text-sm font-medium text-foreground">
                  Preferred time slot
                </Label>
                <select
                  id="time-slot"
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  {...form.register("preferredTimeSlot")}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                {form.formState.errors.preferredTimeSlot ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.preferredTimeSlot.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pickup-address" className="text-sm font-medium text-foreground">
                  Pickup address
                </Label>
                <Input
                  id="pickup-address"
                  className="h-10 rounded-lg border-input bg-card"
                  placeholder="House 14, Road 6, Block B"
                  {...form.register("pickupAddress")}
                />
                {form.formState.errors.pickupAddress ? (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.pickupAddress.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="instructions" className="text-sm font-medium text-foreground">
                Additional instructions (optional)
              </Label>
              <Textarea
                id="instructions"
                rows={3}
                className="rounded-lg border-input bg-card"
                placeholder="Gate code, building floor, or landmarks for the operator"
                {...form.register("additionalInstructions")}
              />
            </div>
          </div>
        ) : null}

        {/* Step 4: Review & Submit */}
        {step === 4 ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                4. Review and submit
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Check your items and pickup details. Final pricing is verified server-side.
              </p>
            </div>

            <div className="divide-y divide-border border-y border-border">
              {watchedItems.map((item) => {
                const category = categoryMap.get(item.categoryId);
                const subtotal = category ? category.pricePerKg * item.estimatedWeightKg : 0;
                return (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between gap-4 py-3.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.wasteImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.wasteImage}
                          alt={category?.name ?? "Waste item"}
                          className="size-10 shrink-0 rounded-lg border border-border object-cover"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {category?.name ?? "Category"}
                        </p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          {item.estimatedWeightKg} kg × ${category?.pricePerKg.toFixed(2) ?? "0.00"}/kg
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums text-foreground">
                      ${subtotal.toFixed(2)}
                    </p>
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-4 py-4 text-sm">
                <span className="font-medium text-foreground">Estimated fee</span>
                <span className="text-lg font-semibold tabular-nums text-foreground">
                  ${estimatedTotal.toFixed(2)}
                </span>
              </div>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="min-w-0 space-y-0.5">
                <dt className="text-xs text-muted-foreground">Service area</dt>
                <dd className="font-medium text-foreground">
                  {selectedArea ? `${selectedArea.name}, ${selectedArea.city}` : "—"}
                </dd>
              </div>
              <div className="min-w-0 space-y-0.5">
                <dt className="text-xs text-muted-foreground">Pickup address</dt>
                <dd className="font-medium text-foreground">{watchedAddress}</dd>
              </div>
              <div className="min-w-0 space-y-0.5">
                <dt className="text-xs text-muted-foreground">Preferred date</dt>
                <dd className="font-medium tabular-nums text-foreground">{watchedDate}</dd>
              </div>
              <div className="min-w-0 space-y-0.5">
                <dt className="text-xs text-muted-foreground">Time slot</dt>
                <dd className="font-medium tabular-nums text-foreground">{watchedSlot}</dd>
              </div>
              {watchedInstructions ? (
                <div className="min-w-0 space-y-0.5 sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Additional instructions</dt>
                  <dd className="font-medium text-foreground">{watchedInstructions}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        ) : null}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onClick={() => setStep((prev) => Math.max(1, prev - 1))}
            disabled={step === 1 || form.formState.isSubmitting}
          >
            <ArrowLeft className="size-4" strokeWidth={1.75} />
            Back
          </Button>

          {step < 4 ? (
            <Button
              key="next-step-btn"
              type="button"
              className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              onClick={() => void handleNext()}
              disabled={uploadingIndex !== null}
            >
              Next step
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </Button>
          ) : (
            <Button
              key="submit-request-btn"
              type="submit"
              className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Submitting...
                </>
              ) : (
                "Submit request"
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
