import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, FolderOpen, Mail, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAdminStats } from "@/lib/services.server";
import { ADMIN } from "@/lib/admin-labels";
import { SeedDemoCard } from "@/components/admin/seed-demo-card";
import { QuickProjectShortcuts } from "@/components/admin/quick-project-shortcuts";
import { RecentMessagesCard } from "@/components/admin/recent-messages-card";
import { RecentProjectsCard } from "@/components/admin/recent-projects-card";
import { AdminAccountCard } from "@/components/admin/admin-account-card";

export default async function AdminDashboard() {
  const stats = await getAdminStats();

  const cards = [
    {
      label: ADMIN.projects,
      value: stats.projects,
      icon: FolderOpen,
      color: "text-blue-400",
      href: "/admin/projects",
    },
    {
      label: ADMIN.orders,
      value: stats.messages,
      badge: stats.newMessages > 0 ? stats.newMessages : null,
      icon: Mail,
      color: "text-green-400",
      href: "/admin/messages",
    },
    {
      label: ADMIN.customers,
      value: stats.customers,
      icon: Users,
      color: "text-amber-400",
      href: "/admin/customers",
    },
    {
      label: ADMIN.homepage,
      value: "—",
      icon: Home,
      color: "text-primary",
      href: "/admin/homepage",
    },
  ];

  return (
    <div>
      <h2 className="font-display mb-4 text-xl font-bold sm:mb-6 sm:text-2xl">
        {ADMIN.dashboard}
      </h2>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {cards.map((stat) => (
          <Link key={stat.label} href={stat.href} prefetch={false} className="min-w-0">
            <Card className="h-full transition-colors hover:border-primary/40">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="truncate text-xs font-medium text-muted sm:text-sm">
                  {stat.label}
                </CardTitle>
                <stat.icon className={cn("h-4 w-4 shrink-0", stat.color)} />
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="text-xl font-bold sm:text-2xl">{stat.value}</div>
                  {"badge" in stat && stat.badge ? (
                    <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-[10px] font-medium text-green-400 sm:text-xs">
                      {stat.badge} {ADMIN.newOrders}
                    </span>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mb-6 grid gap-4 sm:gap-6 lg:mb-8 lg:grid-cols-2">
        <AdminAccountCard />

        <Card>
          <CardHeader>
            <CardTitle>{ADMIN.projectsShortcuts}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted text-sm">{ADMIN.projectsShortcutsHint}</p>
            <QuickProjectShortcuts layout="grid" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{ADMIN.quickActions}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <Link href="/admin/messages" className="text-primary hover:underline">
              {ADMIN.orders}
            </Link>
            <Link href="/admin/customers" className="text-primary hover:underline">
              {ADMIN.customers}
            </Link>
            <Link href="/admin/homepage" className="text-primary hover:underline">
              تعديل الصفحة الرئيسية
            </Link>
            <Link href="/admin/about" className="text-primary hover:underline">
              تعديل صفحة من نحن
            </Link>
            <Link href="/admin/floating-links" className="text-primary hover:underline">
              رقم التواصل والموقع والزر العائم
            </Link>
            <Link href="/admin/account" className="text-primary hover:underline">
              إدارة الحساب (البريد وكلمة المرور)
            </Link>
            <Link href="/ar/portfolio" target="_blank" className="text-primary hover:underline">
              معاينة أعمالنا ↗
            </Link>
            <Link href="/ar" target="_blank" className="text-primary hover:underline">
              {ADMIN.viewSite} ↗
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 grid gap-4 sm:gap-6 lg:mb-8 lg:grid-cols-2">
        <RecentMessagesCard />
        <RecentProjectsCard />
      </div>

      <SeedDemoCard />
    </div>
  );
}
