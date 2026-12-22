"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto border border-border bg-card p-0 shadow-sm sm:max-w-lg">
        {category ? (
          <>
            <div className="aspect-[16/9] w-full shrink-0 overflow-hidden border-b border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={category.image}
                alt={category.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="space-y-4 p-5">
              <DialogHeader className="gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                  <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
                    {category.name}
                  </DialogTitle>
                  <span className="inline-flex shrink-0 items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-800">
                    ${category.pricePerKg.toFixed(2)} / kg
                  </span>
                </div>
                <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                  {category.description}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Accepted waste examples
                </p>
                {category.examples.length > 0 ? (
                  <ul className="grid gap-1.5 sm:grid-cols-2">
                    {category.examples.map((example) => (
                      <li
                        key={example}
                        className="flex min-w-0 items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-foreground"
                      >
                        <CheckCircle2
                          className="size-4 shrink-0 text-primary"
                          strokeWidth={1.75}
                        />
                        <span className="truncate">{example}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Standard items matching this category are accepted
                  </p>
                )}
              </div>

              <DialogFooter className="-mx-5 -mb-5 mt-2 gap-2 border-t border-border bg-muted/40 p-4 sm:p-5">
                <Button
                  variant="outline"
                  className="h-10 rounded-lg border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
                  onClick={onClose}
                >
                  Close
                </Button>
                <Button
                  className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  nativeButton={false}
                  render={<Link href={pickupHref} onClick={onClose} />}
                >
                  Request pickup
                  <ArrowRight className="size-4" strokeWidth={1.75} />
                </Button>
              </DialogFooter>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
