"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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

interface WasteCategory {
  _id: string;
  name: string;
  description: string;
  examples: string[];
  image: string;
  pricePerKg: number;
  isActive: boolean;
}

const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  description: z.string().trim().min(5, "Description must be at least 5 characters"),
  examplesText: z.string().trim(),
  image: z.url("Please upload a category image"),
  pricePerKg: z.number().finite("Enter a valid price").min(0, "Price per kg must be 0 or greater"),
  isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WasteCategory | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WasteCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      description: "",
      examplesText: "",
      image: "",
      pricePerKg: 0,
      isActive: true,
    },
  });

  const imageUrl = useWatch({ control, name: "image" });

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<WasteCategory[]>("/categories/all");
      setCategories(res.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load categories";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCategories();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCategories]);

  function openCreate() {
    setEditing(null);
    reset({
      name: "",
      description: "",
      examplesText: "",
      image: "",
      pricePerKg: 0,
      isActive: true,
    });
    setDialogOpen(true);
  }

  function openEdit(category: WasteCategory) {
    setEditing(category);
    reset({
      name: category.name,
      description: category.description,
      examplesText: category.examples.join(", "),
      image: category.image,
      pricePerKg: category.pricePerKg,
      isActive: category.isActive,
    });
    setDialogOpen(true);
  }

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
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

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await apiFetch<{ url: string }>("/uploads/image", {
        method: "POST",
        body: formData,
      });
      setValue("image", res.data.url, { shouldValidate: true });
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: CategoryFormValues) {
    const examples = values.examplesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      name: values.name,
      description: values.description,
      examples,
      image: values.image,
      pricePerKg: values.pricePerKg,
      isActive: values.isActive,
    };

    try {
      if (editing) {
        const res = await apiFetch<WasteCategory>(`/categories/${editing._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success(res.message);
      } else {
        const res = await apiFetch<WasteCategory>("/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success(res.message);
      }
      setDialogOpen(false);
      await fetchCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save category");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<WasteCategory | null>(`/categories/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success(res.message);
      setDeleteTarget(null);
      await fetchCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete category");
    } finally {
      setDeleting(false);
    }
  }

  const activeCount = categories.filter((c) => c.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Waste categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage accepted waste types, pricing per kg, and images
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="h-10 w-fit shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="size-4" strokeWidth={1.75} />
          Add category
        </Button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
            onClick={() => void fetchCategories()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">Category catalog</h2>
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {categories.length} {categories.length === 1 ? "category" : "categories"} ·{" "}
              {activeCount} active
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3.5 w-32" />
          </div>
        )}

        <div className="overflow-x-auto">
          <Table className="min-w-[680px]">
            <TableHeader className="bg-muted/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Category
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Examples
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                  Price / kg
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <TableRow key={index} className="border-slate-100">
                    <TableCell className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-10 shrink-0 rounded-lg" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-3 w-44" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">
                      <Skeleton className="ml-auto h-4 w-14" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-6 w-16 rounded-md" />
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <Skeleton className="ml-auto h-8 w-20 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : categories.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-foreground">No waste categories yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Add your first accepted waste type to start collecting pickups
                    </p>
                    <Button
                      variant="outline"
                      onClick={openCreate}
                      className="mt-4 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Plus className="size-4" strokeWidth={1.75} />
                      Add category
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                categories.map((category) => (
                  <TableRow
                    key={category._id}
                    className="border-slate-100 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={category.image}
                          alt={category.name}
                          className="size-10 shrink-0 rounded-lg border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {category.name}
                          </p>
                          <p className="max-w-xs line-clamp-1 text-xs text-muted-foreground">
                            {category.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs px-4 py-3.5 text-sm text-muted-foreground">
                      {category.examples.length > 0 ? (
                        <span className="line-clamp-2">{category.examples.join(", ")}</span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right text-sm font-medium tabular-nums text-foreground">
                      ${category.pricePerKg.toFixed(2)}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <span
                        className={
                          category.isActive
                            ? "inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                            : "inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                        }
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => openEdit(category)}
                        >
                          <Pencil className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Edit {category.name}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => setDeleteTarget(category)}
                        >
                          <Trash2 className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Delete {category.name}</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              {editing ? "Edit category" : "Create category"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {editing
                ? "Update the waste category details below"
                : "Add a new waste category with an image and rate per kg"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">
                Category image <span className="text-destructive">*</span>
              </Label>
              <div className="flex items-center gap-4">
                {imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={imageUrl}
                    alt="Category preview"
                    className="size-16 shrink-0 rounded-lg border border-border object-cover"
                  />
                ) : (
                  <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground">
                    <ImagePlus className="size-5" strokeWidth={1.75} />
                  </div>
                )}
                <div className="min-w-0 space-y-1.5">
                  <Label
                    htmlFor="category-image-upload"
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-within:ring-2 focus-within:ring-ring"
                  >
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" strokeWidth={1.75} />
                    ) : null}
                    {uploading ? "Uploading..." : imageUrl ? "Replace image" : "Upload image"}
                  </Label>
                  <input
                    id="category-image-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => void handleImageChange(e)}
                  />
                  <p className="text-xs text-muted-foreground">JPG, PNG, or WEBP up to 5 MB</p>
                </div>
              </div>
              {errors.image ? (
                <p className="text-xs text-destructive">{errors.image.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name" className="text-sm font-medium text-foreground">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cat-name"
                  placeholder="Plastic"
                  className="h-10 rounded-lg border-border bg-card"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                {errors.name ? (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-price" className="text-sm font-medium text-foreground">
                  Price per kg ($) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cat-price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="h-10 rounded-lg border-border bg-card tabular-nums"
                  aria-invalid={Boolean(errors.pricePerKg)}
                  {...register("pricePerKg", { valueAsNumber: true })}
                />
                {errors.pricePerKg ? (
                  <p className="text-xs text-destructive">{errors.pricePerKg.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-description" className="text-sm font-medium text-foreground">
                Description <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="cat-description"
                rows={3}
                placeholder="Describe what waste is accepted under this category"
                className="rounded-lg border-border bg-card"
                aria-invalid={Boolean(errors.description)}
                {...register("description")}
              />
              {errors.description ? (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-examples" className="text-sm font-medium text-foreground">
                Examples (comma-separated)
              </Label>
              <Input
                id="cat-examples"
                placeholder="PET bottles, food containers, wrappers"
                className="h-10 rounded-lg border-border bg-card"
                {...register("examplesText")}
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="cat-active" className="text-sm font-medium text-foreground">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inactive categories stay hidden from public pages and new requests
                </p>
              </div>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="cat-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                disabled={isSubmitting || uploading}
              >
                {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="rounded-xl border border-border bg-card shadow-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Delete or deactivate category?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              &quot;{deleteTarget?.name}&quot; will be permanently deleted if unused, or deactivated
              if referenced by existing collection requests.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              disabled={deleting}
              className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-10 rounded-lg bg-destructive px-4 text-sm font-medium text-white transition-colors hover:bg-red-800"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {deleting ? "Processing..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
