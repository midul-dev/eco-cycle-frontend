"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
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
import { NotificationBell } from "@/components/shared/NotificationBell";
import { signOut } from "@/lib/auth-client";

interface CustomerShellProps {
  user: {
    name: string;
    email: string;
    image?: string | null;
  };
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/request-pickup", label: "Request pickup", icon: CalendarPlus, exact: false },
  { href: "/dashboard/requests", label: "My requests", icon: ClipboardList, exact: false },
  { href: "/dashboard/payments", label: "Payment history", icon: CreditCard, exact: false },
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
    const { error } = await signOut();
    if (error) {
      toast.error(error.message ?? "Could not log out");
      setSigningOut(false);
      return;
    }
    toast.success("Logged out successfully");
    router.replace("/login");
    router.refresh();
  }

  function handleOpenHelp() {
    setSidebarOpen(false);
    openEcoChat();
  }

  return (
    <div className="flex min-h-screen bg-background lg:h-dvh lg:overflow-hidden">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] shrink-0 flex-col border-r border-border bg-card transition-transform lg:static lg:h-full lg:max-w-none lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Leaf className="size-4" strokeWidth={1.75} />
            </div>
            <span className="text-base font-semibold">Eco Cycle</span>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="size-4" strokeWidth={1.75} />
            <span className="sr-only">Close menu</span>
          </Button>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3" aria-label="Dashboard">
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
                  "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    isActive ? "text-primary" : "text-muted-foreground",
                  )}
                  strokeWidth={1.75}
                />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-border p-3">
          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Home className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span className="truncate">Back to home</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenHelp}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <HelpCircle className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span className="truncate">Help and AI chat</span>
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="size-10 shrink-0 rounded-lg border-border bg-card text-foreground hover:bg-muted lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="size-4" strokeWidth={1.75} />
              <span className="sr-only">Open menu</span>
            </Button>
            <span className="truncate text-sm font-medium text-muted-foreground">
              {activeItem?.label ?? "Customer dashboard"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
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
                  {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                  <AvatarFallback className="bg-muted text-xs font-medium text-foreground">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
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

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}
