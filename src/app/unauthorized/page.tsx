import { Lock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5] px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border bg-white p-8 text-center space-y-5 shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <Lock className="size-6" />
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-amber-700">401</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#11221a]">
            Sign in required
          </h1>
          <p className="text-sm text-muted-foreground">
            You need to be signed in to access this resource.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button
            className="bg-emerald-700 text-white hover:bg-emerald-800"
            nativeButton={false}
            render={<Link href="/login" />}
          >
            Sign In
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
