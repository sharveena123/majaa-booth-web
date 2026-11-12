import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, LogOut, Menu, Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/marketing/primitives";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { OnboardingTour } from "@/components/dashboard/OnboardingTour";
import { DashboardWorkspaceLoader } from "@/components/dashboard/DashboardWorkspaceLoader";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useOrganizationContext } from "@/hooks/use-organization-context";
import { tourTargetForNavPath } from "@/hooks/use-onboarding";

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  tourId?: string;
};

export function DashboardLayout({
  variant,
  nav,
  title,
  breadcrumb,
  children,
  showSearch = true,
}: {
  variant: "subscriber" | "admin";
  nav: readonly NavItem[];
  title: string;
  breadcrumb?: string;
  children: ReactNode;
  showSearch?: boolean;
}) {
  const { user, logout } = useAuth();
  const { ready: orgReady } = useOrganizationContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  /** Radix Sheet modal mode traps focus outside the sheet — breaks tour controls portaled to body. */
  const [navSheetModal, setNavSheetModal] = useState(true);
  /** Keep the mobile nav open for all menu spotlight steps. */
  const [tourNavPinned, setTourNavPinned] = useState(false);

  useEffect(() => {
    const pulseNavReady = () => {
      window.dispatchEvent(new Event("majaa-tour-nav-ready"));
    };
    const openNav = () => {
      setMobileOpen(true);
      window.setTimeout(pulseNavReady, 0);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(pulseNavReady);
      });
    };
    const closeNav = () => setMobileOpen(false);
    const onTourInteractive = () => {
      setNavSheetModal(false);
      setTourNavPinned(true);
      setMobileOpen(true);
      pulseNavReady();
    };
    const onTourEnd = () => {
      setTourNavPinned(false);
      setNavSheetModal(true);
      setMobileOpen(false);
    };
    window.addEventListener("majaa-tour-open-nav", openNav);
    window.addEventListener("majaa-tour-close-nav", closeNav);
    window.addEventListener("majaa-tour-interactive", onTourInteractive);
    window.addEventListener("majaa-tour-end", onTourEnd);
    return () => {
      window.removeEventListener("majaa-tour-open-nav", openNav);
      window.removeEventListener("majaa-tour-close-nav", closeNav);
      window.removeEventListener("majaa-tour-interactive", onTourInteractive);
      window.removeEventListener("majaa-tour-end", onTourEnd);
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      window.dispatchEvent(new Event("majaa-tour-nav-ready"));
    }
  }, [mobileOpen]);

  useEffect(() => {
    if (tourNavPinned) document.body.dataset.tourNavPinned = "1";
    else delete document.body.dataset.tourNavPinned;
    return () => {
      delete document.body.dataset.tourNavPinned;
    };
  }, [tourNavPinned]);

  const initials = user?.name
    ?.split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderSidebar = (onNavClick?: () => void) => (
    <div className="flex h-full flex-col" data-dashboard-sidebar>
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <Logo />
        {variant === "admin" && (
          <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-glow">
            Superadmin
          </span>
        )}
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {nav.map(({ to, label, icon: Icon, exact, tourId: navTourId }) => {
          const active = exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
          const tourId = navTourId ?? tourTargetForNavPath(to);
          return (
            <Link
              key={to}
              to={to}
              {...(tourId ? { "data-tour": tourId, id: tourId } : {})}
              onClick={() => {
                if (!tourNavPinned) onNavClick?.();
              }}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-primary/20 text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className={cn("h-4 w-4", active && "text-primary-glow")} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border p-3">
        <button
          type="button"
          onClick={() => {
            void logout();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={200}>
    <div className="canvas-bg flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden lg:flex-row">
      {variant === "subscriber" && user && <OnboardingTour userId={user.id} />}
      <aside className="hidden w-60 shrink-0 self-stretch border-r border-border bg-deep/40 lg:block">
        {renderSidebar()}
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] max-lg:backdrop-blur-none lg:bg-background/80 lg:px-6 lg:py-3 lg:pt-3 lg:backdrop-blur-md">
          <Sheet
            open={tourNavPinned || mobileOpen}
            onOpenChange={(open) => {
              if (tourNavPinned && !open) return;
              setMobileOpen(open);
            }}
            modal={navSheetModal}
          >
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" data-tour="nav-menu-mobile">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className={cn(
                "w-72 border-border bg-deep p-0",
                tourNavPinned && "z-[210] max-lg:!animate-none",
              )}
              data-dashboard-nav-sheet
              onPointerDownOutside={(e) => {
                if (tourNavPinned) e.preventDefault();
              }}
              onInteractOutside={(e) => {
                if (tourNavPinned) e.preventDefault();
              }}
            >
              {renderSidebar(() => {
                if (!tourNavPinned) setMobileOpen(false);
              })}
            </SheetContent>
          </Sheet>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{title}</p>
            {breadcrumb && <p className="truncate text-xs text-muted-foreground">{breadcrumb}</p>}
          </div>

          {showSearch && (
            <div className="hidden max-w-xs flex-1 items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-2 text-sm text-muted-foreground md:flex">
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Search…</span>
            </div>
          )}

          <Button variant="ghost" size="icon" className="relative hidden shrink-0 sm:inline-flex">
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-highlight lg:animate-pulse-dot" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarFallback className="bg-gradient-primary text-xs font-bold text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="font-medium">{user?.name}</p>
                <p className="text-xs font-normal text-muted-foreground">{user?.email}</p>
                {user?.isGuest && <p className="mt-1 text-xs text-primary-glow">Guest session (mock)</p>}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {variant === "subscriber" && user?.role === "superadmin" && (
                <DropdownMenuItem asChild>
                  <Link to="/admin">Superadmin panel</Link>
                </DropdownMenuItem>
              )}
              {variant === "admin" && (
                <DropdownMenuItem asChild>
                  <Link to="/dashboard">Subscriber dashboard</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => {
                  void logout();
                }}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="dashboard-scroll scrollbar-hidden relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-auto p-4 safe-area-pb [-webkit-overflow-scrolling:touch] lg:p-6">
          {variant === "subscriber" && !orgReady ? (
            <DashboardWorkspaceLoader />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
    </TooltipProvider>
  );
}
