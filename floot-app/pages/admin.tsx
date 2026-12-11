import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { getAdminUsers } from "../endpoints/admin/users_GET.schema";
import { postUpdateUserRole } from "../endpoints/admin/update_user_role_POST.schema";
import { toast } from "../helpers/toast";
import styles from "./admin.module.css";
import { useLanguage, LanguageToggle } from "../helpers/i18n";

const roleLabels = {
  admin: "مدیر",
  partner: "همکار",
  customer: "مشتری",
} as const;

export default function AdminPage() {
  const [search, setSearch] = useState("");
  const { tr, direction, formatDate } = useLanguage();
  const queryClient = useQueryClient();
  const usersQuery = useQuery({ queryKey: ["admin", "users"], queryFn: getAdminUsers });
  const roleMutation = useMutation({
    mutationFn: postUpdateUserRole,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      await queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
      toast.success(tr("نقش کاربر به‌روزرسانی شد"));
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : tr("خطا در تغییر نقش")),
  });

  const users = usersQuery.data?.users ?? [];
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return users;
    return users.filter((user) =>
      `${user.displayName} ${user.email} ${tr(roleLabels[user.role])}`.toLocaleLowerCase().includes(term)
    );
  }, [users, search]);

  const counts = useMemo(() => ({
    total: users.length,
    customers: users.filter((user) => user.role === "customer").length,
    partners: users.filter((user) => user.role === "partner").length,
    admins: users.filter((user) => user.role === "admin").length,
  }), [users]);

  return (
    <main className={styles.page} dir={direction}>
      <header className={styles.header}>
        <div>
          <Link to="/" className={styles.back}>{tr(tr("← بازگشت به سایت"))}</Link>
          <p className={styles.eyebrow}>ILIANA LIFT · CONTROL CENTER</p>
          <h1>{tr(tr("مدیریت کاربران"))}</h1>
          <p className={styles.subtitle}>{tr(tr("مدیریت حساب‌ها و سطح دسترسی مشتریان، همکاران و مدیران"))}</p>
        </div>
        <LanguageToggle className="rounded border border-slate-300 px-3 py-2 text-sm" />
        <Button variant="outline" onClick={() => usersQuery.refetch()} disabled={usersQuery.isFetching}>
          {usersQuery.isFetching ? tr("در حال به‌روزرسانی…") : tr("به‌روزرسانی فهرست")}
        </Button>
      </header>

      <section className={styles.stats} aria-label=tr("آمار حساب‌ها")>
        <article><span>{tr(tr("کل حساب‌ها"))}</span><strong>{counts.total}</strong></article>
        <article><span>{tr(tr("مشتریان"))}</span><strong>{counts.customers}</strong></article>
        <article><span>{tr(tr("همکاران"))}</span><strong>{counts.partners}</strong></article>
        <article><span>{tr(tr("مدیران"))}</span><strong>{counts.admins}</strong></article>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div><h2>{tr(tr("فهرست حساب‌ها"))}</h2><p>{tr(tr("تغییر نقش‌ها در پایگاه داده ثبت و در درخواست بعدی اعمال می‌شود."))}</p></div>
          <Input className={styles.search} value={search} onChange={(event) => setSearch(event.target.value)} placeholder=tr("جست‌وجو بر اساس نام یا ایمیل…") aria-label=tr("جست‌وجوی کاربران") />
        </div>

        {usersQuery.isLoading ? <div className={styles.state}>{tr(tr("در حال دریافت اطلاعات کاربران…"))}</div> : null}
        {usersQuery.isError ? <div className={styles.error}>{tr("دریافت فهرست کاربران انجام نشد.")} {usersQuery.error instanceof Error ? usersQuery.error.message : ""}</div> : null}
        {!usersQuery.isLoading && !usersQuery.isError && filteredUsers.length === 0 ? <div className={styles.state}>{tr(tr("کاربری با این مشخصات پیدا نشد."))}</div> : null}

        {filteredUsers.length > 0 && <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>{tr(tr("نام و ایمیل"))}</th><th>{tr(tr("نقش فعلی"))}</th><th>{tr(tr("تاریخ عضویت"))}</th><th>{tr(tr("تغییر نقش"))}</th></tr></thead>
            <tbody>{filteredUsers.map((user) => <tr key={user.id}>
              <td><strong>{user.displayName}</strong><span className={styles.email}>{user.email}</span></td>
              <td><Badge variant={user.role === "admin" ? "primary" : user.role === "partner" ? "success" : "secondary"}>{roleLabels[user.role]}</Badge></td>
              <td>{user.createdAt ? formatDate(user.createdAt) : "—"}</td>
              <td><Select value={user.role} onValueChange={(role) => roleMutation.mutate({ userId: user.id, role: role as "customer" | "partner" | "admin" })} disabled={roleMutation.isPending}>
                <SelectTrigger className={styles.roleSelect}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">{tr(tr("مشتری"))}</SelectItem>
                  <SelectItem value="partner">{tr(tr("همکار"))}</SelectItem>
                  <SelectItem value="admin">{tr(tr("مدیر"))}</SelectItem>
                </SelectContent>
              </Select></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>

      <aside className={styles.note}>
        <strong>{tr(tr("نکته امنیتی"))}</strong>
        <p>{tr(tr("ثبت‌نام عمومی فقط حساب مشتری ایجاد می‌کند. فقط مدیران می‌توانند نقش همکار یا مدیر را اختصاص دهند. حذف آخرین مدیر و کاهش نقش حساب مدیرِ واردشده مسدود است."))}</p>
      </aside>
    </main>
  );
}
