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
  { id: 2, title: "Weights & Photos" },
  { id: 3, title: "Pickup Details" },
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
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border bg-card p-8 text-center space-y-5">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="size-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">Pickup Request Submitted</h1>
            <p className="text-sm text-muted-foreground">
              Your request has been saved and is awaiting admin review.
            </p>
          </div>
          <div className="mx-auto w-fit rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-3">
            <p className="text-xs text-emerald-800">Request Number</p>
            <p className="text-xl font-semibold tracking-wide text-emerald-950">
              {submittedRequest.requestNumber}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            Estimated fee:{" "}
            <span className="font-semibold text-foreground">
              ${submittedRequest.estimatedFee.toFixed(2)}
            </span>{" "}
            (final fee will be calculated from actual weighed collection).
          </p>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center pt-2">
            <Button
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              nativeButton={false}
              render={<Link href={`/dashboard/requests/${submittedRequest._id}`} />}
            >
              View Request Details
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/dashboard/requests" />}
            >
              My Requests
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Request Waste Pickup</h1>
        <p className="text-sm text-muted-foreground">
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
                "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm",
                isCurrent
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-medium"
                  : isDone
                    ? "border-emerald-200 bg-card text-emerald-800"
                    : "bg-card text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  isCurrent
                    ? "bg-emerald-700 text-white"
                    : isDone
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {isDone ? <Check className="size-3.5" /> : s.id}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          );
        })}
      </ol>

      <form onSubmit={form.handleSubmit(onSubmit)} className="rounded-2xl border bg-card p-6 space-y-6" noValidate>
        {/* Step 1: Select Waste Categories */}
        {step === 1 ? (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">1. Select Waste Categories</h2>
              <p className="text-sm text-muted-foreground">
                Choose one or more active categories for this pickup.
              </p>
            </div>

            {categoriesError ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
                <p className="text-sm text-destructive">{categoriesError}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void refetchCategories()}>
                  Retry
                </Button>
              </div>
            ) : categoriesLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-44 w-full rounded-xl" />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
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
                      onClick={() => toggleCategory(category._id)}
                      className={cn(
                        "group flex flex-col overflow-hidden rounded-xl border text-left transition-all",
                        selected
                          ? "border-emerald-600 ring-2 ring-emerald-600/20 bg-emerald-50/30"
                          : "hover:border-emerald-300",
                      )}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover"
                        />
                        {selected ? (
                          <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-emerald-700 text-white shadow">
                            <Check className="size-3.5" />
                          </span>
                        ) : null}
                      </div>
                      <div className="p-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium truncate">{category.name}</span>
                          <Badge className="shrink-0 bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-50">
                            ${category.pricePerKg.toFixed(2)}/kg
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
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
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">2. Estimate Weights &amp; Add Photos</h2>
              <p className="text-sm text-muted-foreground">
                Provide estimated weight for each selected category. Photos and notes are optional.
              </p>
            </div>

            <div className="space-y-4">
              {fields.map((field, index) => {
                const category = categoryMap.get(field.categoryId);
                const itemImage = watchedItems[index]?.wasteImage ?? "";
                const itemError = form.formState.errors.items?.[index];

                return (
                  <div key={field.id} className="rounded-xl border p-4 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">{category?.name ?? "Selected Category"}</h3>
                        {category ? (
                          <p className="text-xs text-muted-foreground">
                            Rate: ${category.pricePerKg.toFixed(2)} / kg
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => remove(index)}
                        aria-label={`Remove ${category?.name ?? "item"}`}
                      >
                        <X className="size-4" />
                      </Button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={`weight-${index}`}>Estimated Weight (kg)</Label>
                        <Input
                          id={`weight-${index}`}
                          type="number"
                          step="0.1"
                          min="0.1"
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
                        <Label>Waste Photo (optional)</Label>
                        <div className="flex items-center gap-3">
                          {itemImage ? (
                            <div className="relative">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={itemImage}
                                alt="Uploaded waste"
                                className="size-12 rounded-lg border object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => form.setValue(`items.${index}.wasteImage`, "")}
                                className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-white"
                                aria-label="Remove photo"
                              >
                                <X className="size-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex size-12 items-center justify-center rounded-lg border border-dashed text-muted-foreground">
                              <ImagePlus className="size-4" />
                            </div>
                          )}

                          <Label
                            htmlFor={`item-image-${index}`}
                            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
                          >
                            {uploadingIndex === index ? (
                              <Loader2 className="size-3.5 animate-spin" />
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
                      <Label htmlFor={`desc-${index}`}>Item Description (optional)</Label>
                      <Textarea
                        id={`desc-${index}`}
                        rows={2}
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
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">3. Pickup Address &amp; Schedule</h2>
              <p className="text-sm text-muted-foreground">
                Tell us where and when our operator should collect your recyclables.
              </p>
            </div>

            {areasError ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 flex items-center justify-between gap-3">
                <p className="text-sm text-destructive">{areasError}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void fetchAreas()}>
                  Retry
                </Button>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="service-area">Service Area</Label>
                {areasLoading ? (
                  <Skeleton className="h-9 w-full" />
                ) : (
                  <select
                    id="service-area"
                    className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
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
                <Label htmlFor="preferred-date">Preferred Date</Label>
                <Input
                  id="preferred-date"
                  type="date"
                  min={today}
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
                <Label htmlFor="time-slot">Preferred Time Slot</Label>
                <select
                  id="time-slot"
                  className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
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
                <Label htmlFor="pickup-address">Pickup Address</Label>
                <Input
                  id="pickup-address"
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
              <Label htmlFor="instructions">Additional Instructions (optional)</Label>
              <Textarea
                id="instructions"
                rows={3}
                placeholder="Gate code, building floor, or landmarks for the operator"
                {...form.register("additionalInstructions")}
              />
            </div>
          </div>
        ) : null}

        {/* Step 4: Review & Submit */}
        {step === 4 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">4. Review &amp; Submit</h2>
              <p className="text-sm text-muted-foreground">
                Double-check your items and pickup details. Final pricing is verified by the backend.
              </p>
            </div>

            <div className="rounded-xl border divide-y">
              {watchedItems.map((item) => {
                const category = categoryMap.get(item.categoryId);
                const subtotal = category ? category.pricePerKg * item.estimatedWeightKg : 0;
                return (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between gap-4 p-4 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.wasteImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.wasteImage}
                          alt={category?.name ?? "Waste item"}
                          className="size-10 rounded-lg border object-cover shrink-0"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="font-medium truncate">
                          {category?.name ?? "Category"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.estimatedWeightKg} kg × ${category?.pricePerKg.toFixed(2) ?? "0.00"}/kg
                        </p>
                      </div>
                    </div>
                    <p className="font-semibold shrink-0">${subtotal.toFixed(2)}</p>
                  </div>
                );
              })}

              <div className="flex items-center justify-between bg-muted/40 p-4 text-sm">
                <span className="font-medium">Estimated Fee</span>
                <span className="text-lg font-semibold text-emerald-800">
                  ${estimatedTotal.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Service Area</p>
                <p className="font-medium">
                  {selectedArea ? `${selectedArea.name}, ${selectedArea.city}` : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pickup Address</p>
                <p className="font-medium">{watchedAddress}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Preferred Date</p>
                <p className="font-medium">{watchedDate}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Time Slot</p>
                <p className="font-medium">{watchedSlot}</p>
              </div>
              {watchedInstructions ? (
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Additional Instructions</p>
                  <p className="font-medium">{watchedInstructions}</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between border-t pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep((prev) => Math.max(1, prev - 1))}
            disabled={step === 1 || form.formState.isSubmitting}
          >
            <ArrowLeft className="size-4" />
            Back
          </Button>

          {step < 4 ? (
            <Button
              type="button"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              onClick={() => void handleNext()}
              disabled={uploadingIndex !== null}
            >
              Next Step
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Request"
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
