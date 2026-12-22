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
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";

interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  description?: string;
  isActive: boolean;
}

const areaFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  city: z.string().trim().min(2, "City must be at least 2 characters"),
  description: z.string().trim(),
  isActive: z.boolean(),
});

type AreaFormValues = z.infer<typeof areaFormSchema>;

export default function AdminAreasPage() {
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceArea | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceArea | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AreaFormValues>({
    resolver: zodResolver(areaFormSchema),
    defaultValues: { name: "", city: "", description: "", isActive: true },
  });

  const fetchAreas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<ServiceArea[]>("/areas/all");
      setAreas(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load service areas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAreas();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAreas]);

  function openCreate() {
    setEditing(null);
    reset({ name: "", city: "", description: "", isActive: true });
    setDialogOpen(true);
  }

  function openEdit(area: ServiceArea) {
    setEditing(area);
    reset({
      name: area.name,
      city: area.city,
      description: area.description ?? "",
      isActive: area.isActive,
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: AreaFormValues) {
    try {
      if (editing) {
        const res = await apiFetch<ServiceArea>(`/areas/${editing._id}`, {
          method: "PATCH",
          body: JSON.stringify(values),
        });
        toast.success(res.message);
      } else {
        const res = await apiFetch<ServiceArea>("/areas", {
          method: "POST",
          body: JSON.stringify(values),
        });
        toast.success(res.message);
      }
      setDialogOpen(false);
      await fetchAreas();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save service area");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<ServiceArea | null>(`/areas/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success(res.message);
      setDeleteTarget(null);
      await fetchAreas();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete service area");
    } finally {
      setDeleting(false);
    }
  }

  const activeCount = areas.filter((a) => a.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Service areas
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure neighborhoods and cities where pickups are available
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="h-10 w-fit shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="size-4" strokeWidth={1.75} />
          Add area
        </Button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
            onClick={() => void fetchAreas()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">Coverage zones</h2>
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {areas.length} {areas.length === 1 ? "area" : "areas"} · {activeCount} active
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        )}

        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader className="bg-muted/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Area name
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  City
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Description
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
                      <Skeleton className="h-4 w-32" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-48" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-6 w-16 rounded-md" />
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <Skeleton className="ml-auto h-8 w-20 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : areas.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-foreground">No service areas yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Add your first neighborhood or city to enable pickup scheduling
                    </p>
                    <Button
                      variant="outline"
                      onClick={openCreate}
                      className="mt-4 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Plus className="size-4" strokeWidth={1.75} />
                      Add area
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                areas.map((area) => (
                  <TableRow
                    key={area._id}
                    className="border-slate-100 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
                      {area.name}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-sm text-foreground">
                      {area.city}
                    </TableCell>
                    <TableCell className="max-w-xs px-4 py-3.5 text-sm text-muted-foreground">
                      {area.description ? (
                        <span className="line-clamp-1">{area.description}</span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <span
                        className={
                          area.isActive
                            ? "inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                            : "inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                        }
                      >
                        {area.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => openEdit(area)}
                        >
                          <Pencil className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Edit {area.name}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => setDeleteTarget(area)}
                        >
                          <Trash2 className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Delete {area.name}</span>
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
              {editing ? "Edit service area" : "Create service area"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {editing
                ? "Update the service area details below"
                : "Add a new area available for waste collection pickups"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="area-name" className="text-sm font-medium text-foreground">
                Area name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="area-name"
                placeholder="Dhanmondi"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="area-city" className="text-sm font-medium text-foreground">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="area-city"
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
              <Label htmlFor="area-description" className="text-sm font-medium text-foreground">
                Description (optional)
              </Label>
              <Textarea
                id="area-description"
                rows={3}
                placeholder="Coverage notes or landmarks"
                className="rounded-lg border-border bg-card"
                {...register("description")}
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="area-active" className="text-sm font-medium text-foreground">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inactive areas are hidden from pickup scheduling
                </p>
              </div>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="area-active"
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
                {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create area"}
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
              Delete or deactivate service area?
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
