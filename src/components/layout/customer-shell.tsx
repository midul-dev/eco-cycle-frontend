"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  CalendarPlus,
  ChevronDown,
  ClipboardList,
  CreditCard,
  HelpCircle,
  Home,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { cn } from "cn";
import { openEcoChat } from "@/components/chat/EcoChatWidget";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { NotificationBell } from "@/components/shared/NotificationBell";
import { signOut } from "@/lib/auth-client";

interface CustomerShellProps {
  user: {
    name: string;
    email: string;
  };
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/request-pickup", label: "Request Pickup", icon: CalendarPlus, exact: false },
  { href: "/dashboard/requests", label: "My Requests", icon: ClipboardList, exact: false },
  { href: "/dashboard/payments", label: "Payment History", icon: CreditCard, exact: false },
  { href: "/dashboard/profile", label: "Profile", icon: User, exact: false },
];

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "U";
}

export function CustomerShell({ user, children }: CustomerShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const activeItem = NAV_ITEMS.find((item) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href),
  );

  async function handleLogout() {
    setSigningOut(true);
    await signOut();
    router.replace("/login");
    router.refresh();
  }

  function handleOpenHelp() {
    setSidebarOpen(false);
    openEcoChat();
  }

  return (
    <div className="flex min-h-screen bg-muted/30 lg:h-dvh lg:overflow-hidden">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r bg-background transition-transform lg:static lg:h-full lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-5">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight"
          >
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Leaf className="size-4" />
            </div>
            <span>Eco Cycle</span>
          </Link>

          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="size-4" />
            <span className="sr-only">Close menu</span>
          </Button>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
            const isActive = exact
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t p-3">
          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Home className="size-4 shrink-0" strokeWidth={1.75} />
            <span>Back to home</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenHelp}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <HelpCircle className="size-4 shrink-0" strokeWidth={1.75} />
            <span>Help &amp; AI chat</span>
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="size-4" />
              <span className="sr-only">Open menu</span>
            </Button>
            <span className="text-sm font-medium text-muted-foreground">
              {activeItem?.label ?? "Customer Dashboard"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationBell />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Open profile menu"
                    className="flex h-10 items-center gap-2 rounded-lg border border-border bg-card pl-1.5 pr-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  />
                }
              >
                <Avatar size="sm" className="size-7">
                  <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
                <ChevronDown className="size-4 text-muted-foreground" strokeWidth={1.75} />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56 border border-border shadow-sm">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link href="/dashboard/profile" />}>
                  <User className="size-4 text-muted-foreground" strokeWidth={1.75} />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/dashboard" />}>
                  <LayoutDashboard className="size-4 text-muted-foreground" strokeWidth={1.75} />
                  Overview
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={signingOut}
                  onClick={() => void handleLogout()}
                >
                  <LogOut className="size-4" strokeWidth={1.75} />
                  {signingOut ? "Signing out..." : "Sign out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-x-clip overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
