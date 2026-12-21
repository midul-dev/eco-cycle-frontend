"use client";

import { ChevronDown, LayoutDashboard, Leaf, LogOut, Menu, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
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
  { href: "/services", label: "Our Services" },
  { href: "/waste-categories", label: "Categories" },
  { href: "/about", label: "About Us" },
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
  const profileHref = role === "CUSTOMER" ? "/dashboard/profile" : dashboardHref;

  async function handleLogout() {
    setMobileOpen(false);
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#e4e9e4] bg-white/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 font-semibold tracking-tight text-[#11221a]"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <Leaf className="size-4" />
          </span>
          <span className="text-[17px]">Eco Cycle</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-[#edf3ee] text-emerald-800"
                    : "text-[#42544b] hover:bg-[#f4f7f4] hover:text-[#11221a]",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {isPending ? (
            <Skeleton className="h-9 w-36 rounded-lg" />
          ) : user ? (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                nativeButton={false}
                render={<Link href={dashboardHref} />}
              >
                <LayoutDashboard className="size-4" />
                Dashboard
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className="flex items-center gap-2 rounded-full border border-[#dde4dd] bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-[#11221a] transition-colors hover:bg-[#f4f7f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
                    />
                  }
                >
                  <Avatar size="sm" className="size-7">
                    {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                    <AvatarFallback className="bg-emerald-100 text-emerald-800 text-xs font-semibold">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="max-w-28 truncate">{user.name}</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href={profileHref} />}>
                    <User className="size-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={dashboardHref} />}>
                    <LayoutDashboard className="size-4" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => void handleLogout()}>
                    <LogOut className="size-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="h-9 text-[#1f3329]"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Login
              </Button>
              <Button
                size="sm"
                className="h-9 bg-emerald-700 text-white hover:bg-emerald-800"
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
                size="icon-sm"
                className="md:hidden border-[#dde4dd]"
                aria-label="Open navigation menu"
              />
            }
          >
            <Menu className="size-4" />
          </SheetTrigger>

          <SheetContent side="right" className="w-[85vw] max-w-xs p-0 flex flex-col">
            <SheetHeader className="border-b px-5 py-4">
              <SheetTitle className="flex items-center gap-2 text-[#11221a]">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-700 text-white">
                  <Leaf className="size-3.5" />
                </span>
                Eco Cycle
              </SheetTitle>
            </SheetHeader>

            <nav className="flex-1 space-y-1 p-3" aria-label="Mobile Navigation">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-[#edf3ee] text-emerald-800"
                        : "text-[#35483f] hover:bg-[#f4f7f4]",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t p-4 space-y-2.5">
              {isPending ? (
                <Skeleton className="h-10 w-full rounded-lg" />
              ) : user ? (
                <>
                  <div className="flex items-center gap-3 rounded-lg bg-[#f4f7f4] p-2.5">
                    <Avatar size="default">
                      {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                      <AvatarFallback className="bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate text-[#11221a]">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>
                  <Button
                    className="w-full h-9 bg-emerald-700 text-white hover:bg-emerald-800"
                    nativeButton={false}
                    render={<Link href={dashboardHref} onClick={() => setMobileOpen(false)} />}
                  >
                    <LayoutDashboard className="size-4" />
                    Dashboard
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full h-9"
                    nativeButton={false}
                    render={<Link href={profileHref} onClick={() => setMobileOpen(false)} />}
                  >
                    <User className="size-4" />
                    Profile
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full h-9 text-destructive hover:text-destructive"
                    onClick={() => void handleLogout()}
                  >
                    <LogOut className="size-4" />
                    Logout
                  </Button>
                </>
              ) : (
                <div className="grid gap-2">
                  <Button
                    variant="outline"
                    className="w-full h-9"
                    nativeButton={false}
                    render={<Link href="/login" onClick={() => setMobileOpen(false)} />}
                  >
                    Login
                  </Button>
                  <Button
                    className="w-full h-9 bg-emerald-700 text-white hover:bg-emerald-800"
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
