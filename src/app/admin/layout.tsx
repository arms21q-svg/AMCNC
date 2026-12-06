"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut, Menu, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { Logo } from "@/components/layout/logo";
import { Toaster } from "sonner";
import { SetAdminRtl } from "@/components/admin/set-admin-rtl";
import { ADMIN } from "@/lib/admin-labels";
import { ADMIN_NAV_ITEMS, isAdminNavActive } from "@/lib/admin-nav-config";
import { AdminDashboardNav } from "@/components/admin/admin-dashboard-nav";
import { AdminSidebarAccount } from "@/components/admin/admin-sidebar-account";
import { AdminImagesProvider } from "@/components/admin/admin-images-provider";
import { ErrorBoundary } from "@/components/error-boundary";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLoginPage = pathname === "/admin/login";
  const pageTitle =
    ADMIN_NAV_ITEMS.find((item) =>
      isAdminNavActive(pathname, item.href, item.exact)
    )?.label || ADMIN.dashboard;

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sidebarOpen]);

  const handleLogout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/admin/login");
  };

  if (isLoginPage) {
    return (
      <>
        <SetAdminRtl />
        {children}
        <Toaster richColors closeButton />
      </>
    );
  }

  return (
    <div className="dark flex min-h-dvh w-full overflow-x-hidden bg-background">
      <SetAdminRtl />

      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-[min(18rem,88vw)] flex-col border-e border-border bg-card transition-transform duration-200 lg:static lg:h-dvh lg:w-64 lg:shrink-0 lg:translate-x-0",
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full rtl:translate-x-full"
        )}
      >
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
          <Logo variant="compact" className="h-9" />
          <Button
            variant="ghost"
            size="icon"
            className="ms-auto lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="إغلاق القائمة"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto overscroll-contain p-3">
          {ADMIN_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                isAdminNavActive(pathname, item.href, item.exact)
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted hover:bg-card hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-border p-3">
          <AdminSidebarAccount />
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted hover:text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {ADMIN.logout}
          </Button>
        </div>
      </aside>

      {sidebarOpen ? (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:gap-3 sm:px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="فتح القائمة"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <h1 className="min-w-0 flex-1 truncate font-display text-base font-semibold sm:text-lg">
            {pageTitle}
          </h1>

          <Link
            href="/admin/projects?add=1"
            prefetch={false}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:px-3"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{ADMIN.addProjectShortcut}</span>
          </Link>

          <Link
            href="/ar"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2 py-1.5 text-xs text-primary transition-colors hover:bg-background sm:px-2.5"
            title={ADMIN.viewSite}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{ADMIN.viewSite}</span>
          </Link>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-4 lg:p-6">
          <AdminImagesProvider>
            <AdminDashboardNav />
            <ErrorBoundary fallbackTitle="خطأ في تحميل المحتوى">
              {children}
            </ErrorBoundary>
          </AdminImagesProvider>
        </main>
      </div>

      <Toaster richColors closeButton />
    </div>
  );
}
