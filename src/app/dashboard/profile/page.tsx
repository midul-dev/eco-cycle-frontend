"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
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
      .join("") || "U"
  );
}

export default function CustomerProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "", image: "" },
  });

  const watchedName = form.watch("name");
  const watchedImage = form.watch("image");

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
    void fetchProfile();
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
      toast.success("Profile photo uploaded — click Save Changes to apply");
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile Settings</h1>
        <p className="text-sm text-muted-foreground">
          Update your display name, phone number, and profile photo.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void fetchProfile()}>
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border bg-card p-6 space-y-5">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : profile ? (
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-2xl border bg-card p-6 space-y-5"
          noValidate
        >
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="size-16">
              {watchedImage ? (
                <AvatarImage src={watchedImage} alt={watchedName || profile.name} />
              ) : null}
              <AvatarFallback className="bg-emerald-100 text-emerald-800 text-lg font-semibold">
                {getInitials(watchedName || profile.name)}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <p className="font-medium">{profile.name}</p>
                <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200">
                  {profile.role}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="profile-photo-upload"
                  className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
                >
                  {uploading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="size-3.5" />
                  )}
                  {uploading ? "Uploading..." : "Upload Photo"}
                </Label>
                <input
                  id="profile-photo-upload"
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
                    size="sm"
                    onClick={() => form.setValue("image", "")}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">JPG, PNG, or WEBP up to 5MB</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email (read-only)</Label>
            <Input id="profile-email" value={profile.email} disabled />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full Name</Label>
            <Input id="profile-name" {...form.register("name")} />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              type="tel"
              placeholder="+8801XXXXXXXXX"
              {...form.register("phone")}
            />
            {form.formState.errors.phone ? (
              <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
            ) : null}
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              className="bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={form.formState.isSubmitting || uploading}
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
