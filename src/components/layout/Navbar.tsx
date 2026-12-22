"use client";

import { ChevronDown, LayoutDashboard, Leaf, LogOut, Menu, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { signOut, useSession } from "@/lib/auth-client";
import { getDashboardPathByRole, normalizeRole } from "@/lib/roles";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Our services" },
  { href: "/waste-categories", label: "Categories" },
  { href: "/about", label: "About" },
];

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "U";
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = session?.user;
  const role = user ? normalizeRole(user.role) : null;
  const dashboardHref = role ? getDashboardPathByRole(role) : "/dashboard";
  const profileHref =
    role === "CUSTOMER"
      ? "/dashboard/profile"
      : role === "OPERATOR"
        ? "/operator/profile"
        : role === "ADMIN"
          ? "/admin/profile"
          : dashboardHref;
  const loginHref =
    pathname && pathname !== "/" && pathname !== "/login" && pathname !== "/register"
      ? `/login?callbackUrl=${encodeURIComponent(pathname)}`
      : "/login";

  async function handleLogout() {
    setMobileOpen(false);
    const { error } = await signOut();
    if (error) {
      toast.error(error.message ?? "Could not log out");
      return;
    }
    toast.success("Logged out successfully");
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Leaf className="size-4" strokeWidth={1.75} />
          </span>
          <span className="text-base font-semibold">Eco Cycle</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          {isPending ? (
            <Skeleton className="h-10 w-36 rounded-lg" />
          ) : user ? (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-10 rounded-lg border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                nativeButton={false}
                render={<Link href={dashboardHref} />}
              >
                <LayoutDashboard className="size-4 text-muted-foreground" strokeWidth={1.75} />
                Dashboard
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className="flex h-10 items-center gap-2 rounded-lg border border-border bg-card pl-1.5 pr-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    />
                  }
                >
                  <Avatar size="sm" className="size-7">
                    {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                    <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-28 truncate">{user.name}</span>
                  <ChevronDown className="size-4 text-muted-foreground" strokeWidth={1.75} />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="w-56 max-w-[calc(100vw-2rem)] border border-border shadow-sm"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href={profileHref} />}>
                    <User className="size-4 text-muted-foreground" strokeWidth={1.75} />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={dashboardHref} />}>
                    <LayoutDashboard className="size-4 text-muted-foreground" strokeWidth={1.75} />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => void handleLogout()}>
                    <LogOut className="size-4" strokeWidth={1.75} />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link
                href={loginHref}
                className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Log in
              </Link>
              <Button
                size="sm"
                className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                nativeButton={false}
                render={<Link href="/register" />}
              >
                Register
              </Button>
            </>
          )}
        </div>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                className="size-10 shrink-0 rounded-lg border-border bg-card text-foreground hover:bg-muted lg:hidden"
                aria-label="Open navigation menu"
              />
            }
          >
            <Menu className="size-4" strokeWidth={1.75} />
          </SheetTrigger>

          <SheetContent
            side="right"
            className="flex w-[85vw] max-w-xs flex-col border-l border-border p-0"
          >
            <SheetHeader className="shrink-0 border-b border-border px-5 py-4">
              <SheetTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Leaf className="size-4" strokeWidth={1.75} />
                </span>
                Eco Cycle
              </SheetTitle>
            </SheetHeader>

            <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-4" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-border p-4">
              {isPending ? (
                <Skeleton className="h-10 w-full rounded-lg" />
              ) : user ? (
                <>
                  <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                    <Avatar size="default">
                      {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                      <AvatarFallback className="bg-card text-xs font-medium text-foreground">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Button
                    className="h-10 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    nativeButton={false}
                    render={<Link href={dashboardHref} onClick={() => setMobileOpen(false)} />}
                  >
                    <LayoutDashboard className="size-4" strokeWidth={1.75} />
                    Dashboard
                  </Button>
                  <Button
                    variant="outline"
                    className="h-10 w-full rounded-lg border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
                    nativeButton={false}
                    render={<Link href={profileHref} onClick={() => setMobileOpen(false)} />}
                  >
                    <User className="size-4 text-muted-foreground" strokeWidth={1.75} />
                    Profile
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-10 w-full rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => void handleLogout()}
                  >
                    <LogOut className="size-4" strokeWidth={1.75} />
                    Log out
                  </Button>
                </>
              ) : (
                <div className="grid gap-2">
                  <Button
                    variant="outline"
                    className="h-10 w-full rounded-lg border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
                    nativeButton={false}
                    render={<Link href={loginHref} onClick={() => setMobileOpen(false)} />}
                  >
                    Log in
                  </Button>
                  <Button
                    className="h-10 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    nativeButton={false}
                    render={<Link href="/register" onClick={() => setMobileOpen(false)} />}
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
