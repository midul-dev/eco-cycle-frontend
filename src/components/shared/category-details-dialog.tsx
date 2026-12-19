"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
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
import type { PublicWasteCategory } from "@/lib/use-active-categories";

interface CategoryDetailsDialogProps {
  category: PublicWasteCategory | null;
  pickupHref: string;
  onClose: () => void;
}

export function CategoryDetailsDialog({
  category,
  pickupHref,
  onClose,
}: CategoryDetailsDialogProps) {
  return (
    <Dialog
      open={category !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg overflow-hidden p-0">
        {category ? (
          <>
            <div className="aspect-[16/9] w-full overflow-hidden bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={category.image}
                alt={category.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-5 space-y-4">
              <DialogHeader className="gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <DialogTitle className="text-xl font-semibold text-[#11221a]">
                    {category.name}
                  </DialogTitle>
                  <Badge className="bg-emerald-50 text-emerald-800 hover:bg-emerald-50 border border-emerald-200">
                    ${category.pricePerKg.toFixed(2)} / kg
                  </Badge>
                </div>
                <DialogDescription className="text-sm leading-relaxed">
                  {category.description}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Accepted Waste Examples
                </p>
                {category.examples.length > 0 ? (
                  <ul className="grid gap-1.5 sm:grid-cols-2">
                    {category.examples.map((example) => (
                      <li
                        key={example}
                        className="flex items-center gap-2 rounded-lg bg-[#f3f6f3] px-3 py-1.5 text-sm text-[#1c3328]"
                      >
                        <CheckCircle2 className="size-3.5 shrink-0 text-emerald-700" />
                        <span className="truncate">{example}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Standard items matching this category are accepted.
                  </p>
                )}
              </div>

              <DialogFooter className="-mx-5 -mb-5 mt-2">
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
                <Button
                  className="bg-emerald-700 text-white hover:bg-emerald-800"
                  nativeButton={false}
                  render={<Link href={pickupHref} onClick={onClose} />}
                >
                  Request Pickup
                  <ArrowRight className="size-4" />
                </Button>
              </DialogFooter>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
