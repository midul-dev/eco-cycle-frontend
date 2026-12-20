import { ShieldBan } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5] px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border bg-white p-8 text-center space-y-5 shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
          <ShieldBan className="size-6" />
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-rose-700">403</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#11221a]">
            Access denied
          </h1>
          <p className="text-sm text-muted-foreground">
            Your account does not have permission to view this page.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button
            className="bg-emerald-700 text-white hover:bg-emerald-800"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Back to Home
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/login" />}
          >
            Switch Account
          </Button>
        </div>
      </div>
    </div>
  );
}
