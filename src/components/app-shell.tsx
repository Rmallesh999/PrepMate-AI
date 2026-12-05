"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  BookOpen,
  CalendarRange,
  ChevronLeft,
  Code2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  MessagesSquare,
  PieChart,
  Settings as SettingsIcon,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Mark } from "@/components/mark";
import { GuidedTour } from "@/components/guided-tour";
import { ThemeToggle } from "@/components/theme-toggle";
import { useNotifications } from "@/hooks/queries";
import { cn } from "@/lib/format";

const NAV = [
  { n: "01", href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { n: "02", href: "/app/planner", label: "Study planner", icon: CalendarRange },
  { n: "03", href: "/app/dsa", label: "DSA tracker", icon: Code2 },
  { n: "04", href: "/app/assistant", label: "AI assistant", icon: MessageSquareText },
  { n: "05", href: "/app/interview", label: "Interview practice", icon: MessagesSquare },
  { n: "06", href: "/app/skills", label: "Skills", icon: Target },
  { n: "07", href: "/app/resources", label: "Resources", icon: BookOpen },
  { n: "08", href: "/app/analytics", label: "Analytics", icon: PieChart },
  { n: "09", href: "/app/notifications", label: "Notifications", icon: Bell },
  { n: "10", href: "/app/settings", label: "Settings", icon: SettingsIcon },
];

function initials(name: string | null, email: string): string {
  const source = name?.trim() || email;
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "P") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: {
    fullName: string | null;
    email: string;
    targetRole: string;
    guidedTourStatus: string;
  };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpenFor, setMobileOpenFor] = useState<string | null>(null);
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);
  const [tourHref, setTourHref] = useState<string | null>(null);
  const { data: notif } = useNotifications();
  const unread = notif?.unread ?? 0;

  const mobileOpen = mobileOpenFor === pathname;
  const menuOpen = menuOpenFor === pathname;
  const setMobileOpen = (open: boolean) => setMobileOpenFor(open ? pathname : null);
  const setMenuOpen = (open: boolean | ((prev: boolean) => boolean)) => {
    setMenuOpenFor((prev) => {
      const wasOpen = prev === pathname;
      const next = typeof open === "function" ? open(wasOpen) : open;
      return next ? pathname : null;
    });
  };

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      if (window.localStorage.getItem("pm_sidebar") === "1") setCollapsed(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const toggleSidebar = () => {
    setCollapsed((v) => {
      window.localStorage.setItem("pm_sidebar", v ? "0" : "1");
      return !v;
    });
  };

  const active = useMemo(() => {
    const exact = NAV.find((i) => i.href === pathname);
    if (exact) return exact;
    return NAV.filter((i) => i.href !== "/app").find((i) => pathname.startsWith(i.href)) ?? NAV[0];
  }, [pathname]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const navList = (collapsedState: boolean) => (
    <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Workspace">
      {NAV.map((item) => {
        const isActive = active.href === item.href;
        const isTourTarget = tourHref === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            data-tour-href={item.href}
            aria-current={isActive ? "page" : undefined}
            title={collapsedState ? item.label : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13.5px] transition-all duration-150",
              isTourTarget
                ? "bg-[var(--wash)] text-[var(--accent-deep)] font-medium ring-2 ring-[var(--accent)] shadow-sm"
                : isActive
                  ? "bg-[var(--wash)] text-[var(--accent-deep)] font-medium"
                  : "text-muted hover:bg-[color-mix(in_srgb,var(--wash)_50%,transparent)] hover:text-fg",
            )}
          >
            <span
              className={cn(
                "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)] transition-opacity",
                isActive || isTourTarget ? "opacity-100" : "opacity-0",
              )}
            />
            <item.icon size={15} className="shrink-0" />
            {!collapsedState ? (
              <>
                <span className="truncate">{item.label}</span>
                <span className="stamp-no ml-auto opacity-70">{item.n}</span>
              </>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      {/* desktop rail */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 68 : 244 }}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[var(--hair)] bg-[var(--card)] lg:flex"
      >
        <div className="flex h-14 items-center gap-2.5 border-b border-[var(--hair)] px-4">
          <Link href="/app" className="flex items-center gap-2.5 overflow-hidden">
            <Mark size={26} />
            {!collapsed ? (
              <span className="whitespace-nowrap text-[14px] font-semibold tracking-tight">
                PrepMate AI
              </span>
            ) : null}
          </Link>
        </div>

        {navList(collapsed)}

        <div className="border-t border-[var(--hair)] p-2.5">
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-[13px] text-muted transition hover:bg-[var(--wash)] hover:text-fg"
          >
            <ChevronLeft
              size={15}
              className={cn("transition-transform duration-200", collapsed ? "rotate-180" : "")}
            />
            {!collapsed ? <span>Collapse</span> : null}
          </button>
        </div>
      </motion.aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="absolute inset-y-0 left-0 flex w-[264px] flex-col border-r border-[var(--hair)] bg-[var(--card)]"
            >
              <div className="flex h-14 items-center justify-between border-b border-[var(--hair)] px-4">
                <span className="flex items-center gap-2.5">
                  <Mark size={26} />
                  <span className="text-[14px] font-semibold">PrepMate AI</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded p-1.5 text-muted hover:text-fg"
                >
                  <X size={16} />
                </button>
              </div>
              {navList(false)}
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-[var(--hair)] bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid h-9 w-9 place-items-center rounded-md border border-[var(--hair)] lg:hidden"
          >
            <Menu size={16} />
          </button>

          <div className="hidden min-w-0 items-baseline gap-2 sm:flex">
            <span className="stamp-no">{active.n}</span>
            <span className="truncate text-[14px] font-medium tracking-tight">{active.label}</span>
            <span className="truncate text-[13px] text-muted">
              / {user.fullName ?? user.email.split("@")[0]}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/app/notifications"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className="relative grid h-9 w-9 place-items-center rounded-md border border-[var(--hair)] text-muted transition hover:text-fg"
            >
              <Bell size={15} />
              {unread > 0 ? (
                <span className="num absolute -top-1.5 -right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-medium text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              ) : null}
            </Link>

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="Account menu"
                className="grid h-9 w-9 place-items-center rounded-md border border-[var(--hair)] bg-[var(--card)] text-[12px] font-semibold text-[var(--accent-deep)]"
              >
                {initials(user.fullName, user.email)}
              </button>

              <AnimatePresence>
                {menuOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-md border border-[var(--hair)] bg-[var(--card)] shadow-xl"
                  >
                    <div className="border-b border-[var(--hair)] px-4 py-3">
                      <p className="truncate text-[13.5px] font-medium">
                        {user.fullName ?? "Student"}
                      </p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--accent-deep)]">
                        <GraduationCap size={12} /> {user.targetRole}
                      </p>
                    </div>
                    <Link
                      href="/app/settings"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-muted transition hover:bg-[var(--wash)] hover:text-fg"
                    >
                      <SettingsIcon size={14} /> Profile & settings
                    </Link>
                    <button
                      type="button"
                      onClick={signOut}
                      className="flex w-full items-center gap-2.5 border-t border-[var(--hair)] px-4 py-2.5 text-left text-[13px] text-[var(--signal)] transition hover:bg-[color-mix(in_srgb,var(--signal)_8%,transparent)]"
                    >
                      <LogOut size={14} /> Sign out
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="border-t border-[var(--hair)] px-6 py-4 text-[12px] text-muted">
          <span className="flex items-center gap-2">
            <Sparkles size={12} className="text-[var(--accent)]" />
            PrepMate AI — every figure on these pages is computed from your own records.
          </span>
        </footer>
      </div>

      <GuidedTour
        initialStatus={user.guidedTourStatus}
        sidebarCollapsed={collapsed}
        onActiveHrefChange={setTourHref}
      />
    </div>
  );
}
