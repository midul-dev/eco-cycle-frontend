"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  image: string;
  role: string;
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  phone: z
    .string()
    .trim()
    .refine((val) => val === "" || val.length >= 7, "Enter a valid phone number"),
  image: z.union([z.url("Enter a valid image URL"), z.literal("")]),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "A"
  );
}

export default function AdminProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "", image: "" },
  });

  const watchedName = useWatch({ control: form.control, name: "name", defaultValue: "" });
  const watchedImage = useWatch({ control: form.control, name: "image", defaultValue: "" });

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<UserProfile>("/profile");
      setProfile(res.data);
      form.reset({
        name: res.data.name,
        phone: res.data.phone,
        image: res.data.image,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [form]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchProfile();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchProfile]);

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
      form.setValue("image", res.data.url, { shouldValidate: true });
      toast.success("Profile photo uploaded — click Save changes to apply");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: ProfileFormValues) {
    try {
      const res = await apiFetch<UserProfile>("/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: values.name,
          phone: values.phone,
          image: values.image,
        }),
      });
      setProfile(res.data);
      form.reset({
        name: res.data.name,
        phone: res.data.phone,
        image: res.data.image,
      });
      toast.success(res.message);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Profile settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update your display name, phone number, and profile photo.
        </p>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <Button
            variant="outline"
            className="h-10 rounded-lg border-red-200 bg-card px-4 text-sm font-medium text-red-700 hover:bg-red-100"
            onClick={() => void fetchProfile()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 shrink-0 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-32 rounded-lg" />
            </div>
          </div>
          <div className="space-y-4 border-t border-border pt-6">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      ) : profile ? (
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6"
          noValidate
        >
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="size-16 shrink-0">
              {watchedImage ? (
                <AvatarImage src={watchedImage} alt={watchedName || profile.name} />
              ) : null}
              <AvatarFallback className="bg-muted text-lg font-medium text-foreground">
                {getInitials(watchedName || profile.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-semibold text-foreground">{profile.name}</p>
                <Badge
                  variant="outline"
                  className="rounded-md border-border bg-muted px-2 py-0.5 text-xs font-medium text-foreground"
                >
                  {profile.role}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Label
                  htmlFor="admin-profile-photo-upload"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin text-muted-foreground" strokeWidth={1.75} />
                  ) : (
                    <ImagePlus className="size-4 text-muted-foreground" strokeWidth={1.75} />
                  )}
                  {uploading ? "Uploading..." : "Upload photo"}
                </Label>
                <input
                  id="admin-profile-photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => void handleImageChange(e)}
                />
                {watchedImage ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-destructive"
                    onClick={() => form.setValue("image", "")}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">JPG, PNG, or WEBP up to 5MB</p>
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-6">
            <div className="space-y-1.5">
              <Label htmlFor="admin-profile-email" className="text-sm font-medium text-foreground">
                Email (read-only)
              </Label>
              <Input
                id="admin-profile-email"
                value={profile.email}
                disabled
                className="h-10 rounded-lg border-border bg-muted text-muted-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-profile-name" className="text-sm font-medium text-foreground">
                Full name
              </Label>
              <Input
                id="admin-profile-name"
                aria-invalid={Boolean(form.formState.errors.name)}
                className="h-10 rounded-lg border-input bg-card"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-profile-phone" className="text-sm font-medium text-foreground">
                Phone number
              </Label>
              <Input
                id="admin-profile-phone"
                type="tel"
                aria-invalid={Boolean(form.formState.errors.phone)}
                placeholder="+8801XXXXXXXXX"
                className="h-10 rounded-lg border-input bg-card tabular-nums"
                {...form.register("phone")}
              />
              {form.formState.errors.phone ? (
                <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end border-t border-border pt-5">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              disabled={form.formState.isSubmitting || uploading}
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
                  Saving...
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
