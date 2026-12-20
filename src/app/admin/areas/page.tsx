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
import { Badge } from "@/components/ui/badge";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Service Areas</h1>
          <p className="text-sm text-muted-foreground">
            Configure neighborhoods and cities where pickups are available.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-emerald-600 text-white hover:bg-emerald-700">
          <Plus className="size-4" />
          Add Area
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchAreas()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Area Name</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Skeleton className="h-4 w-32" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-48" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto h-8 w-20" />
                  </TableCell>
                </TableRow>
              ))
            ) : areas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No service areas found. Click &quot;Add Area&quot; to create one.
                </TableCell>
              </TableRow>
            ) : (
              areas.map((area) => (
                <TableRow key={area._id}>
                  <TableCell className="font-medium">{area.name}</TableCell>
                  <TableCell>{area.city}</TableCell>
                  <TableCell className="max-w-xs text-muted-foreground">
                    {area.description || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={area.isActive ? "default" : "secondary"}>
                      {area.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(area)}>
                        <Pencil className="size-4" />
                        <span className="sr-only">Edit {area.name}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(area)}
                      >
                        <Trash2 className="size-4" />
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Service Area" : "Create Service Area"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the service area details below."
                : "Add a new area available for waste collection pickups."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="area-name">Area Name</Label>
              <Input id="area-name" placeholder="Dhanmondi" {...register("name")} />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="area-city">City</Label>
              <Input id="area-city" placeholder="Dhaka" {...register("city")} />
              {errors.city ? (
                <p className="text-xs text-destructive">{errors.city.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="area-description">Description (optional)</Label>
              <Textarea
                id="area-description"
                rows={3}
                placeholder="Coverage notes or landmarks"
                {...register("description")}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="area-active">Active</Label>
                <p className="text-xs text-muted-foreground">
                  Inactive areas are hidden from pickup scheduling.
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

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : editing ? "Save Changes" : "Create Area"}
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete or deactivate service area?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteTarget?.name}&quot; will be permanently deleted if unused, or deactivated
              if referenced by existing collection requests.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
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
