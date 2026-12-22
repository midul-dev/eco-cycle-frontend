import type { ReactNode } from "react";
import { Leaf } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Leaf className="size-5" strokeWidth={1.75} />
          </div>
          <span className="text-lg font-semibold tracking-tight text-foreground">Eco Cycle</span>
        </div>
        {children}
      </div>
    </main>
  );
}
