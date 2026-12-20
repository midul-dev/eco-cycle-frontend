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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recycling Centers</h1>
          <p className="text-sm text-muted-foreground">
            Manage partner processing facilities used by operators.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-emerald-600 text-white hover:bg-emerald-700">
          <Plus className="size-4" />
          Add Center
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchCenters()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Center Name</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Skeleton className="h-4 w-36" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-44" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto h-8 w-20" />
                  </TableCell>
                </TableRow>
              ))
            ) : centers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No recycling centers found. Click &quot;Add Center&quot; to create one.
                </TableCell>
              </TableRow>
            ) : (
              centers.map((center) => (
                <TableRow key={center._id}>
                  <TableCell className="font-medium">{center.name}</TableCell>
                  <TableCell className="max-w-xs text-muted-foreground">{center.address}</TableCell>
                  <TableCell>{center.city}</TableCell>
                  <TableCell>{center.phone || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={center.isActive ? "default" : "secondary"}>
                      {center.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(center)}>
                        <Pencil className="size-4" />
                        <span className="sr-only">Edit {center.name}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(center)}
                      >
                        <Trash2 className="size-4" />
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Recycling Center" : "Create Recycling Center"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the recycling center details below."
                : "Register a new recycling facility."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="center-name">Name</Label>
              <Input id="center-name" placeholder="GreenLoop Facility" {...register("name")} />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="center-address">Address</Label>
              <Input
                id="center-address"
                placeholder="Plot 12, Tejgaon Industrial Area"
                {...register("address")}
              />
              {errors.address ? (
                <p className="text-xs text-destructive">{errors.address.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="center-city">City</Label>
                <Input id="center-city" placeholder="Dhaka" {...register("city")} />
                {errors.city ? (
                  <p className="text-xs text-destructive">{errors.city.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="center-phone">Phone (optional)</Label>
                <Input id="center-phone" placeholder="+8801XXXXXXXXX" {...register("phone")} />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="center-active">Active</Label>
                <p className="text-xs text-muted-foreground">
                  Inactive centers cannot be selected for new recycling logs.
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

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : editing ? "Save Changes" : "Create Center"}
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
            <AlertDialogTitle>Delete or deactivate recycling center?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteTarget?.name}&quot; will be permanently deleted if unused, or deactivated
              if referenced by existing recycling records.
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
