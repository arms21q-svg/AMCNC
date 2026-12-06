"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ADMIN } from "@/lib/admin-labels";
import { fetchJson } from "@/lib/fetch-json";
import { useAdminList } from "@/hooks/use-admin-list";
import { useMountFetch } from "@/hooks/use-mount-fetch";
import { useSubmitLock } from "@/hooks/use-submit-lock";
import { AdminSearch } from "@/components/admin/admin-search";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminTableSkeleton } from "@/components/admin/admin-table-skeleton";

interface CustomerProject {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  published: boolean;
}

interface CustomerRow {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  projectCount: number;
  orderCount: number;
  lastOrderAt?: string | null;
  latestDeliveryStatus?:
    | "PENDING"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | null;
  projects: CustomerProject[];
}

interface ProjectOption {
  id: string;
  titleAr: string;
  slug: string;
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  notes: "",
  projectIds: [] as string[],
};

const deliveryColors = {
  PENDING: "bg-amber-500/10 text-amber-400",
  PROCESSING: "bg-blue-500/10 text-blue-400",
  SHIPPED: "bg-purple-500/10 text-purple-400",
  DELIVERED: "bg-green-500/10 text-green-400",
  CANCELLED: "bg-red-500/10 text-red-400",
};

const deliveryLabels = {
  PENDING: ADMIN.deliveryPending,
  PROCESSING: ADMIN.deliveryProcessing,
  SHIPPED: ADMIN.deliveryShipped,
  DELIVERED: ADMIN.deliveryDelivered,
  CANCELLED: ADMIN.deliveryCancelled,
};

export function CustomersManager() {
  const { runLocked } = useSubmitLock();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [projectOptions, setProjectOptions] = useState<ProjectOption[]>([]);

  const handleLoadError = useCallback(() => {
    toast.error(ADMIN.customersLoadFailed);
  }, []);

  const {
    items: customers,
    meta,
    loading,
    fetching,
    setPage,
    search,
    setSearch,
    reload: load,
  } = useAdminList<"customers", CustomerRow>({
    endpoint: "/api/admin/customers",
    listKey: "customers",
    limit: 20,
    onError: handleLoadError,
  });

  const fetchProjects = useCallback(async (isActive: () => boolean) => {
    try {
      const data = await fetchJson<{ projects?: ProjectOption[] }>(
        "/api/admin/projects?limit=100"
      );
      if (isActive()) setProjectOptions(data.projects || []);
    } catch {
      if (isActive()) setProjectOptions([]);
    }
  }, []);

  useMountFetch(fetchProjects);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const startEdit = (customer: CustomerRow) => {
    setEditingId(customer.id);
    setForm({
      name: customer.name,
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      notes: customer.notes || "",
      projectIds: customer.projects.map((p) => p.id),
    });
    setShowForm(true);
  };

  const toggleProject = (projectId: string) => {
    setForm((prev) => ({
      ...prev,
      projectIds: prev.projectIds.includes(projectId)
        ? prev.projectIds.filter((id) => id !== projectId)
        : [...prev.projectIds, projectId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLocked(async () => {
      setSaving(true);
      try {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          notes: form.notes.trim() || null,
          projectIds: form.projectIds,
        };

        const res = editingId
          ? await fetch(`/api/admin/customers/${editingId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch("/api/admin/customers", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });

        if (!res.ok) throw new Error("Save failed");
        toast.success(ADMIN.customerSaved);
        resetForm();
        await load();
        await fetchProjects(() => true);
      } catch {
        toast.error(ADMIN.saveFailed);
      } finally {
        setSaving(false);
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm(ADMIN.customerDeleteConfirm)) return;
    await runLocked(async () => {
      try {
        const res = await fetch(`/api/admin/customers/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Delete failed");
        toast.success(ADMIN.customerDeleted);
        if (editingId === id) resetForm();
        await load();
      } catch {
        toast.error(ADMIN.deleteFailed);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold sm:text-2xl">{ADMIN.customers}</h2>
          <p className="text-muted mt-1 text-sm">{ADMIN.customersHint}</p>
        </div>
        <Button className="gap-2 w-full sm:w-auto" onClick={startCreate}>
          <Plus className="h-4 w-4" />
          {ADMIN.addCustomer}
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? ADMIN.editCustomer : ADMIN.addCustomer}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>{ADMIN.customerName}</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>
                  {ADMIN.customerEmail}{" "}
                  <span className="text-muted font-normal">{ADMIN.optional}</span>
                </Label>
                <Input
                  type="email"
                  dir="ltr"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>
                  {ADMIN.customerPhone}{" "}
                  <span className="text-muted font-normal">{ADMIN.optional}</span>
                </Label>
                <Input
                  dir="ltr"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>
                  {ADMIN.customerAddress}{" "}
                  <span className="text-muted font-normal">{ADMIN.optional}</span>
                </Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>
                  {ADMIN.customerNotes}{" "}
                  <span className="text-muted font-normal">{ADMIN.optional}</span>
                </Label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="space-y-3 md:col-span-2">
                <div>
                  <Label>{ADMIN.customerProjects}</Label>
                  <p className="text-muted mt-1 text-xs">{ADMIN.customerProjectsHint}</p>
                </div>
                {projectOptions.length === 0 ? (
                  <p className="text-muted text-sm">{ADMIN.noProjects}</p>
                ) : (
                  <div className="grid max-h-56 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
                    {projectOptions.map((project) => (
                      <label
                        key={project.id}
                        className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-background"
                      >
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={form.projectIds.includes(project.id)}
                          onChange={() => toggleProject(project.id)}
                        />
                        <span className="min-w-0">
                          <span className="block font-medium break-words">
                            {project.titleAr}
                          </span>
                          <span className="block text-xs text-muted" dir="ltr">
                            {project.slug}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row md:col-span-2">
                <Button type="button" variant="outline" onClick={resetForm}>
                  {ADMIN.cancel}
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? ADMIN.saving : editingId ? ADMIN.save : ADMIN.add}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="space-y-4">
          <CardTitle>
            {ADMIN.customers} ({meta.total})
          </CardTitle>
          <AdminSearch
            value={search}
            onChange={setSearch}
            placeholder={ADMIN.customersSearchPlaceholder}
          />
        </CardHeader>
        <CardContent>
          {loading && customers.length === 0 ? (
            <AdminTableSkeleton rows={4} />
          ) : customers.length === 0 ? (
            <div className="space-y-3">
              <p className="text-muted text-sm">{ADMIN.noCustomers}</p>
              <Button type="button" size="sm" onClick={startCreate}>
                <Plus className="h-4 w-4" />
                {ADMIN.addCustomer}
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {customers.map((customer) => (
                  <div
                    key={customer.id}
                    className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-start sm:justify-between sm:p-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium break-words">{customer.name}</p>
                      {customer.email ? (
                        <a
                          href={`mailto:${customer.email}`}
                          className="flex items-center gap-1 break-all text-sm text-primary"
                          dir="ltr"
                        >
                          <Mail className="h-3 w-3 shrink-0" />
                          {customer.email}
                        </a>
                      ) : null}
                      {customer.phone ? (
                        <p className="flex items-center gap-1 text-sm text-muted" dir="ltr">
                          <Phone className="h-3 w-3 shrink-0" />
                          {customer.phone}
                        </p>
                      ) : null}
                      {customer.address ? (
                        <p className="text-sm text-muted break-words">{customer.address}</p>
                      ) : null}
                      {customer.projects.length > 0 ? (
                        <div className="pt-2">
                          <p className="text-xs font-medium text-muted mb-1">
                            {ADMIN.customerProjects}
                          </p>
                          <ul className="space-y-1">
                            {customer.projects.map((project) => (
                              <li key={project.id}>
                                <Link
                                  href={`/ar/portfolio/${project.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary hover:underline"
                                >
                                  {project.titleAr}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="pt-2 text-xs text-muted">{ADMIN.noCustomerProjects}</p>
                      )}
                      {customer.lastOrderAt ? (
                        <p className="text-xs text-muted pt-1">
                          {ADMIN.lastOrder}:{" "}
                          {new Date(customer.lastOrderAt).toLocaleString("ar-IQ")}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                      <span className="text-sm">
                        {ADMIN.projectCount}: {customer.projectCount}
                      </span>
                      <span className="text-sm">
                        {ADMIN.orderCount}: {customer.orderCount}
                      </span>
                      {customer.latestDeliveryStatus ? (
                        <span
                          className={cn(
                            "w-fit rounded-full px-2 py-0.5 text-xs",
                            deliveryColors[customer.latestDeliveryStatus]
                          )}
                        >
                          {deliveryLabels[customer.latestDeliveryStatus]}
                        </span>
                      ) : null}
                      {customer.email ? (
                        <Link
                          href={`/admin/messages?q=${encodeURIComponent(customer.email)}`}
                          className="text-xs text-primary hover:underline"
                        >
                          {ADMIN.viewCustomerOrders} ←
                        </Link>
                      ) : null}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(customer)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() => void handleDelete(customer.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <AdminPagination meta={meta} onPageChange={setPage} disabled={fetching} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
