"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { apiFetch } from "@/lib/api";

interface RecyclingCenter {
  _id: string;
  name: string;
  address: string;
  city: string;
  phone?: string;
  isActive: boolean;
}

const centerFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  address: z.string().trim().min(4, "Address must be at least 4 characters"),
  city: z.string().trim().min(2, "City must be at least 2 characters"),
  phone: z.string().trim(),
  isActive: z.boolean(),
});

type CenterFormValues = z.infer<typeof centerFormSchema>;

export default function AdminRecyclingCentersPage() {
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RecyclingCenter | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecyclingCenter | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CenterFormValues>({
    resolver: zodResolver(centerFormSchema),
    defaultValues: { name: "", address: "", city: "", phone: "", isActive: true },
  });

  const fetchCenters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<RecyclingCenter[]>("/recycling-centers/all");
      setCenters(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load recycling centers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCenters();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchCenters]);

  function openCreate() {
    setEditing(null);
    reset({ name: "", address: "", city: "", phone: "", isActive: true });
    setDialogOpen(true);
  }

  function openEdit(center: RecyclingCenter) {
    setEditing(center);
    reset({
      name: center.name,
      address: center.address,
      city: center.city,
      phone: center.phone ?? "",
      isActive: center.isActive,
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: CenterFormValues) {
    try {
      if (editing) {
        const res = await apiFetch<RecyclingCenter>(`/recycling-centers/${editing._id}`, {
          method: "PATCH",
          body: JSON.stringify(values),
        });
        toast.success(res.message);
      } else {
        const res = await apiFetch<RecyclingCenter>("/recycling-centers", {
          method: "POST",
          body: JSON.stringify(values),
        });
        toast.success(res.message);
      }
      setDialogOpen(false);
      await fetchCenters();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save recycling center");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<RecyclingCenter | null>(
        `/recycling-centers/${deleteTarget._id}`,
        { method: "DELETE" },
      );
      toast.success(res.message);
      setDeleteTarget(null);
      await fetchCenters();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete recycling center");
    } finally {
      setDeleting(false);
    }
  }

  const activeCount = centers.filter((c) => c.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Recycling centers
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage partner processing facilities used by operators
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="h-10 w-fit shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="size-4" strokeWidth={1.75} />
          Add center
        </Button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
            onClick={() => void fetchCenters()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">Partner facilities</h2>
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {centers.length} {centers.length === 1 ? "center" : "centers"} · {activeCount} active
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        )}

        <div className="overflow-x-auto">
          <Table className="min-w-[740px]">
            <TableHeader className="bg-muted/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Center name
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Address
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  City
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Phone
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
                      <Skeleton className="h-4 w-36" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-44" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-6 w-16 rounded-md" />
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <Skeleton className="ml-auto h-8 w-20 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : centers.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-foreground">No recycling centers yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Register your first processing facility to track recycled material output
                    </p>
                    <Button
                      variant="outline"
                      onClick={openCreate}
                      className="mt-4 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Plus className="size-4" strokeWidth={1.75} />
                      Add center
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                centers.map((center) => (
                  <TableRow
                    key={center._id}
                    className="border-slate-100 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
                      {center.name}
                    </TableCell>
                    <TableCell className="max-w-xs px-4 py-3.5 text-sm text-muted-foreground">
                      <span className="line-clamp-1">{center.address}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-sm text-foreground">
                      {center.city}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3.5 text-sm tabular-nums text-muted-foreground">
                      {center.phone || "—"}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <span
                        className={
                          center.isActive
                            ? "inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                            : "inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                        }
                      >
                        {center.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => openEdit(center)}
                        >
                          <Pencil className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Edit {center.name}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => setDeleteTarget(center)}
                        >
                          <Trash2 className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Delete {center.name}</span>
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
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              {editing ? "Edit recycling center" : "Create recycling center"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {editing
                ? "Update the recycling center details below"
                : "Register a new recycling facility"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="center-name" className="text-sm font-medium text-foreground">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="center-name"
                placeholder="GreenLoop Facility"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="center-address" className="text-sm font-medium text-foreground">
                Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="center-address"
                placeholder="Plot 12, Tejgaon Industrial Area"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(errors.address)}
                {...register("address")}
              />
              {errors.address ? (
                <p className="text-xs text-destructive">{errors.address.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="center-city" className="text-sm font-medium text-foreground">
                  City <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="center-city"
                  placeholder="Dhaka"
                  className="h-10 rounded-lg border-border bg-card"
                  aria-invalid={Boolean(errors.city)}
                  {...register("city")}
                />
                {errors.city ? (
                  <p className="text-xs text-destructive">{errors.city.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="center-phone" className="text-sm font-medium text-foreground">
                  Phone (optional)
                </Label>
                <Input
                  id="center-phone"
                  placeholder="+8801XXXXXXXXX"
                  className="h-10 rounded-lg border-border bg-card tabular-nums"
                  {...register("phone")}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="center-active" className="text-sm font-medium text-foreground">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inactive centers cannot be selected for new recycling logs
                </p>
              </div>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="center-active"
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
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create center"}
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
              Delete or deactivate recycling center?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              &quot;{deleteTarget?.name}&quot; will be permanently deleted if unused, or deactivated
              if referenced by existing recycling records.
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
