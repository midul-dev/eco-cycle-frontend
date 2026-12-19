import type { ReactNode } from "react";
import { Leaf } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Leaf className="size-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Eco Cycle</span>
        </div>
        {children}
      </div>
    </div>
  );
}
