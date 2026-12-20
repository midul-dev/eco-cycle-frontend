import { ArrowLeft, Leaf } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f8f5] px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border bg-white p-8 text-center space-y-5 shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Leaf className="size-6" />
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-emerald-700">404</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#11221a]">
            Page not found
          </h1>
          <p className="text-sm text-muted-foreground">
            The page you are looking for does not exist or may have been moved.
          </p>
        </div>
        <div className="flex justify-center gap-2.5 pt-2">
          <Button
            className="bg-emerald-700 text-white hover:bg-emerald-800"
            nativeButton={false}
            render={<Link href="/" />}
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
