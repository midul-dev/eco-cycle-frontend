"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export interface PublicWasteCategory {
  _id: string;
  name: string;
  description: string;
  examples: string[];
  image: string;
  pricePerKg: number;
  isActive: boolean;
}

export function useActiveCategories() {
  const [categories, setCategories] = useState<PublicWasteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PublicWasteCategory[]>("/categories", {
        requireAuth: false,
        cache: "no-store",
      });
      setCategories(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load waste categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { categories, loading, error, refetch };
}
