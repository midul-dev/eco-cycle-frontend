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

interface Operator {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  assignedRequestCount: number;
}

const createOperatorSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.email("Enter a valid email address"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  password: z.string().min(8, "Temporary password must be at least 8 characters"),
});

type CreateOperatorValues = z.infer<typeof createOperatorSchema>;

const editOperatorSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  isActive: z.boolean(),
});

type EditOperatorValues = z.infer<typeof editOperatorSchema>;

export default function AdminOperatorsPage() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Operator | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Operator | null>(null);
  const [deleting, setDeleting] = useState(false);

  const createForm = useForm<CreateOperatorValues>({
    resolver: zodResolver(createOperatorSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "" },
  });

  const editForm = useForm<EditOperatorValues>({
    resolver: zodResolver(editOperatorSchema),
    defaultValues: { fullName: "", phone: "", isActive: true },
  });

  const fetchOperators = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<Operator[]>("/operators");
      setOperators(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load operators");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchOperators();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchOperators]);

  function openCreate() {
    createForm.reset({ fullName: "", email: "", phone: "", password: "" });
    setCreateOpen(true);
  }

  function openEdit(operator: Operator) {
    setEditing(operator);
    editForm.reset({
      fullName: operator.name,
      phone: operator.phone,
      isActive: operator.isActive,
    });
  }

  async function onCreate(values: CreateOperatorValues) {
    try {
      const res = await apiFetch<Operator>("/operators", {
        method: "POST",
        body: JSON.stringify({
          name: values.fullName,
          email: values.email,
          phone: values.phone,
          password: values.password,
        }),
      });
      toast.success(res.message);
      setCreateOpen(false);
      await fetchOperators();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create operator");
    }
  }

  async function onEdit(values: EditOperatorValues) {
    if (!editing) return;
    try {
      const res = await apiFetch<Operator>(`/operators/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: values.fullName,
          phone: values.phone,
          isActive: values.isActive,
        }),
      });
      toast.success(res.message);
      setEditing(null);
      await fetchOperators();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update operator");
    }
  }

  async function handleToggleActive(operator: Operator, nextActive: boolean) {
    setTogglingId(operator.id);
    try {
      const res = await apiFetch<Operator>(`/operators/${operator.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextActive }),
      });
      toast.success(res.message);
      setOperators((prev) =>
        prev.map((item) => (item.id === operator.id ? res.data : item)),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update operator status");
    } finally {
      setTogglingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<Operator | null>(`/operators/${deleteTarget.id}`, {
        method: "DELETE",
      });
      toast.success(res.message);
      setDeleteTarget(null);
      await fetchOperators();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete operator");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Operators</h1>
          <p className="text-sm text-muted-foreground">
            Create field operator accounts and manage their active status.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-emerald-600 text-white hover:bg-emerald-700">
          <Plus className="size-4" />
          Add Operator
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchOperators()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Assigned</TableHead>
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
                    <Skeleton className="h-4 w-44" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-10" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto h-8 w-20" />
                  </TableCell>
                </TableRow>
              ))
            ) : operators.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No operators found. Click &quot;Add Operator&quot; to create one.
                </TableCell>
              </TableRow>
            ) : (
              operators.map((operator) => (
                <TableRow key={operator.id}>
                  <TableCell className="font-medium">{operator.name}</TableCell>
                  <TableCell className="text-muted-foreground">{operator.email}</TableCell>
                  <TableCell>{operator.phone || "—"}</TableCell>
                  <TableCell>{operator.assignedRequestCount}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={operator.isActive}
                        disabled={togglingId === operator.id}
                        onCheckedChange={(checked) => void handleToggleActive(operator, checked)}
                        aria-label={`Toggle ${operator.name} active status`}
                      />
                      <Badge variant={operator.isActive ? "default" : "secondary"}>
                        {operator.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(operator)}>
                        <Pencil className="size-4" />
                        <span className="sr-only">Edit {operator.name}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(operator)}
                      >
                        <Trash2 className="size-4" />
                        <span className="sr-only">Delete {operator.name}</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Operator</DialogTitle>
            <DialogDescription>
              The operator can sign in at /login using this email and temporary password.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createForm.handleSubmit(onCreate)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="op-create-name">Full Name</Label>
              <Input
                id="op-create-name"
                placeholder="Karim Uddin"
                {...createForm.register("fullName")}
              />
              {createForm.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-email">Email</Label>
              <Input
                id="op-create-email"
                type="email"
                placeholder="operator@ecocycle.com"
                {...createForm.register("email")}
              />
              {createForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-phone">Phone</Label>
              <Input
                id="op-create-phone"
                type="tel"
                placeholder="+8801XXXXXXXXX"
                {...createForm.register("phone")}
              />
              {createForm.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-password">Temporary Password</Label>
              <Input
                id="op-create-password"
                type="password"
                placeholder="At least 8 characters"
                {...createForm.register("password")}
              />
              {createForm.formState.errors.password ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                disabled={createForm.formState.isSubmitting}
              >
                {createForm.formState.isSubmitting ? "Creating..." : "Create Operator"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Operator</DialogTitle>
            <DialogDescription>
              Update operator details or toggle account access.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={editing?.email ?? ""} disabled />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-edit-name">Full Name</Label>
              <Input id="op-edit-name" {...editForm.register("fullName")} />
              {editForm.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {editForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-edit-phone">Phone</Label>
              <Input id="op-edit-phone" type="tel" {...editForm.register("phone")} />
              {editForm.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {editForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="op-edit-active">Active</Label>
                <p className="text-xs text-muted-foreground">
                  Deactivating prevents the operator from signing in or receiving assignments.
                </p>
              </div>
              <Controller
                name="isActive"
                control={editForm.control}
                render={({ field }) => (
                  <Switch
                    id="op-edit-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                disabled={editForm.formState.isSubmitting}
              >
                {editForm.formState.isSubmitting ? "Saving..." : "Save Changes"}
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
            <AlertDialogTitle>Delete or deactivate operator?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteTarget?.name}&quot; will be permanently deleted if they have no assigned
              requests, or deactivated otherwise.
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
