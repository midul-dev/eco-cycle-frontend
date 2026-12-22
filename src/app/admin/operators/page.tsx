"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2, UserX } from "lucide-react";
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

interface ServiceAreaOption {
  _id: string;
  name: string;
  city: string;
  isActive: boolean;
}

interface Operator {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  serviceAreaId: string | null;
  serviceArea: {
    _id: string;
    name: string;
    city: string;
  } | null;
  assignedRequestCount: number;
}

const createOperatorSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.email("Enter a valid email address"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  password: z.string().min(8, "Temporary password must be at least 8 characters"),
  serviceAreaId: z.string().trim(),
});

type CreateOperatorValues = z.infer<typeof createOperatorSchema>;

const editOperatorSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  serviceAreaId: z.string().trim(),
  isActive: z.boolean(),
});

type EditOperatorValues = z.infer<typeof editOperatorSchema>;

export default function AdminOperatorsPage() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [areas, setAreas] = useState<ServiceAreaOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Operator | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Operator | null>(null);
  const [deleting, setDeleting] = useState(false);

  const createForm = useForm<CreateOperatorValues>({
    resolver: zodResolver(createOperatorSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "", serviceAreaId: "" },
  });

  const editForm = useForm<EditOperatorValues>({
    resolver: zodResolver(editOperatorSchema),
    defaultValues: { fullName: "", phone: "", serviceAreaId: "", isActive: true },
  });

  const fetchOperators = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [operatorsRes, areasRes] = await Promise.all([
        apiFetch<Operator[]>("/operators"),
        apiFetch<ServiceAreaOption[]>("/areas/all"),
      ]);
      setOperators(operatorsRes.data);
      setAreas(areasRes.data);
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

  const activeAreas = areas.filter((area) => area.isActive);

  function openCreate() {
    createForm.reset({ fullName: "", email: "", phone: "", password: "", serviceAreaId: "" });
    setCreateOpen(true);
  }

  function openEdit(operator: Operator) {
    setEditing(operator);
    editForm.reset({
      fullName: operator.name,
      phone: operator.phone,
      serviceAreaId: operator.serviceAreaId ?? "",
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
          serviceAreaId: values.serviceAreaId || null,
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
          serviceAreaId: values.serviceAreaId || null,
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
      toast.error(
        err instanceof Error
          ? err.message
          : deleteTarget.assignedRequestCount > 0
            ? "Failed to deactivate operator"
            : "Failed to delete operator",
      );
    } finally {
      setDeleting(false);
    }
  }

  const activeCount = operators.filter((op) => op.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Operators
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create field operator accounts and manage their active status
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="h-10 w-fit shrink-0 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="size-4" strokeWidth={1.75} />
          Add operator
        </Button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
            onClick={() => void fetchOperators()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">Field roster</h2>
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {operators.length} {operators.length === 1 ? "operator" : "operators"} ·{" "}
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
          <Table className="min-w-[880px]">
            <TableHeader className="bg-muted/50">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Name
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Email
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Phone
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Service area
                </TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-slate-500">
                  Assigned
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
                      <Skeleton className="h-4 w-44" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-4 w-32" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">
                      <Skeleton className="ml-auto h-4 w-8" />
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Skeleton className="h-6 w-24 rounded-md" />
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <Skeleton className="ml-auto h-8 w-20 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : operators.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-foreground">No operators yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Add your first field operator account to start assigning pickups
                    </p>
                    <Button
                      variant="outline"
                      onClick={openCreate}
                      className="mt-4 h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Plus className="size-4" strokeWidth={1.75} />
                      Add operator
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                operators.map((operator) => (
                  <TableRow
                    key={operator.id}
                    className="border-slate-100 transition-colors hover:bg-muted/40"
                  >
                    <TableCell className="px-5 py-3.5 text-sm font-medium text-foreground">
                      {operator.name}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-sm text-muted-foreground">
                      {operator.email}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-4 py-3.5 text-sm tabular-nums text-muted-foreground">
                      {operator.phone || "—"}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-sm text-foreground">
                      {operator.serviceArea
                        ? `${operator.serviceArea.name}, ${operator.serviceArea.city}`
                        : "—"}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right text-sm font-medium tabular-nums text-foreground">
                      {operator.assignedRequestCount}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Switch
                          checked={operator.isActive}
                          disabled={togglingId === operator.id}
                          onCheckedChange={(checked) => void handleToggleActive(operator, checked)}
                          aria-label={`Toggle ${operator.name} active status`}
                        />
                        <span
                          className={
                            operator.isActive
                              ? "inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                              : "inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                          }
                        >
                          {operator.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => openEdit(operator)}
                        >
                          <Pencil className="size-4" strokeWidth={1.75} />
                          <span className="sr-only">Edit {operator.name}</span>
                        </Button>
                        {operator.assignedRequestCount > 0 ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={!operator.isActive}
                            title={
                              operator.isActive
                                ? "Deactivate operator (has collection records)"
                                : "Already inactive"
                            }
                            className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-amber-50 hover:text-amber-800 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                            onClick={() => setDeleteTarget(operator)}
                          >
                            <UserX className="size-4" strokeWidth={1.75} />
                            <span className="sr-only">
                              {operator.isActive
                                ? `Deactivate ${operator.name}`
                                : `${operator.name} is already inactive`}
                            </span>
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete unused operator"
                            className="size-10 rounded-lg text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => setDeleteTarget(operator)}
                          >
                            <Trash2 className="size-4" strokeWidth={1.75} />
                            <span className="sr-only">Delete {operator.name}</span>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Create operator
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              The operator can sign in at /login using this email and temporary password
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createForm.handleSubmit(onCreate)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="op-create-name" className="text-sm font-medium text-foreground">
                Full name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="op-create-name"
                placeholder="Karim Uddin"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(createForm.formState.errors.fullName)}
                {...createForm.register("fullName")}
              />
              {createForm.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-email" className="text-sm font-medium text-foreground">
                Email <span className="text-destructive">*</span>
              </Label>
              <Input
                id="op-create-email"
                type="email"
                placeholder="operator@ecocycle.com"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(createForm.formState.errors.email)}
                {...createForm.register("email")}
              />
              {createForm.formState.errors.email ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-phone" className="text-sm font-medium text-foreground">
                Phone <span className="text-destructive">*</span>
              </Label>
              <Input
                id="op-create-phone"
                type="tel"
                placeholder="+8801XXXXXXXXX"
                className="h-10 rounded-lg border-border bg-card tabular-nums"
                aria-invalid={Boolean(createForm.formState.errors.phone)}
                {...createForm.register("phone")}
              />
              {createForm.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-password" className="text-sm font-medium text-foreground">
                Temporary password <span className="text-destructive">*</span>
              </Label>
              <Input
                id="op-create-password"
                type="password"
                placeholder="At least 8 characters"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(createForm.formState.errors.password)}
                {...createForm.register("password")}
              />
              {createForm.formState.errors.password ? (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-create-area" className="text-sm font-medium text-foreground">
                Service area (optional)
              </Label>
              <select
                id="op-create-area"
                className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                {...createForm.register("serviceAreaId")}
              >
                <option value="">Not assigned</option>
                {activeAreas.map((area) => (
                  <option key={area._id} value={area._id}>
                    {area.name}, {area.city}
                  </option>
                ))}
              </select>
            </div>

            <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                disabled={createForm.formState.isSubmitting}
              >
                {createForm.formState.isSubmitting ? "Creating..." : "Create operator"}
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
        <DialogContent className="rounded-xl border border-border bg-card shadow-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              Edit operator
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Update operator details or toggle account access
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="op-edit-email" className="text-sm font-medium text-foreground">
                Email
              </Label>
              <Input
                id="op-edit-email"
                value={editing?.email ?? ""}
                disabled
                className="h-10 rounded-lg border-border bg-muted/50 text-muted-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-edit-name" className="text-sm font-medium text-foreground">
                Full name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="op-edit-name"
                className="h-10 rounded-lg border-border bg-card"
                aria-invalid={Boolean(editForm.formState.errors.fullName)}
                {...editForm.register("fullName")}
              />
              {editForm.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {editForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-edit-phone" className="text-sm font-medium text-foreground">
                Phone <span className="text-destructive">*</span>
              </Label>
              <Input
                id="op-edit-phone"
                type="tel"
                className="h-10 rounded-lg border-border bg-card tabular-nums"
                aria-invalid={Boolean(editForm.formState.errors.phone)}
                {...editForm.register("phone")}
              />
              {editForm.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {editForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="op-edit-area" className="text-sm font-medium text-foreground">
                Service area (optional)
              </Label>
              <select
                id="op-edit-area"
                className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                {...editForm.register("serviceAreaId")}
              >
                <option value="">Not assigned</option>
                {areas
                  .filter((area) => area.isActive || area._id === editing?.serviceAreaId)
                  .map((area) => (
                    <option key={area._id} value={area._id}>
                      {area.name}, {area.city}
                      {!area.isActive ? " (inactive)" : ""}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="min-w-0 space-y-0.5">
                <Label htmlFor="op-edit-active" className="text-sm font-medium text-foreground">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Deactivating prevents signing in or receiving assignments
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

            <DialogFooter className="gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                disabled={editForm.formState.isSubmitting}
              >
                {editForm.formState.isSubmitting ? "Saving..." : "Save changes"}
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
          {deleteTarget && deleteTarget.assignedRequestCount > 0 ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-lg font-semibold tracking-tight text-foreground">
                  Deactivate operator?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-muted-foreground">
                  &quot;{deleteTarget.name}&quot; has {deleteTarget.assignedRequestCount}{" "}
                  {deleteTarget.assignedRequestCount === 1
                    ? "existing collection record"
                    : "existing collection records"}
                  , so the account will be deactivated instead of deleted. Active sessions will be
                  signed out and new assignments blocked.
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
                  className="h-10 rounded-lg bg-amber-600 px-4 text-sm font-medium text-white transition-colors hover:bg-amber-700"
                  onClick={() => void confirmDelete()}
                  disabled={deleting}
                >
                  {deleting ? "Deactivating..." : "Deactivate operator"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          ) : (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-lg font-semibold tracking-tight text-foreground">
                  Delete operator account?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-muted-foreground">
                  &quot;{deleteTarget?.name}&quot; has no collection records and will be permanently
                  deleted, including login credentials. This action cannot be undone.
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
                  {deleting ? "Deleting..." : "Delete operator"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
