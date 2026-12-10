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

const roleLabels = {
  admin: "مدیر",
  partner: "همکار",
  customer: "مشتری",
} as const;

export default function AdminPage() {
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const usersQuery = useQuery({ queryKey: ["admin", "users"], queryFn: getAdminUsers });
  const roleMutation = useMutation({
    mutationFn: postUpdateUserRole,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      await queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
      toast.success("نقش کاربر به‌روزرسانی شد");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "خطا در تغییر نقش"),
  });

  const users = usersQuery.data?.users ?? [];
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return users;
    return users.filter((user) =>
      `${user.displayName} ${user.email} ${roleLabels[user.role]}`.toLocaleLowerCase().includes(term)
    );
  }, [users, search]);

  const counts = useMemo(() => ({
    total: users.length,
    customers: users.filter((user) => user.role === "customer").length,
    partners: users.filter((user) => user.role === "partner").length,
    admins: users.filter((user) => user.role === "admin").length,
  }), [users]);

  return (
    <main className={styles.page} dir="rtl" lang="fa">
      <header className={styles.header}>
        <div>
          <Link to="/" className={styles.back}>← بازگشت به سایت</Link>
          <p className={styles.eyebrow}>ILIANA LIFT · CONTROL CENTER</p>
          <h1>مدیریت کاربران</h1>
          <p className={styles.subtitle}>مدیریت حساب‌ها و سطح دسترسی مشتریان، همکاران و مدیران</p>
        </div>
        <Button variant="outline" onClick={() => usersQuery.refetch()} disabled={usersQuery.isFetching}>
          {usersQuery.isFetching ? "در حال به‌روزرسانی…" : "به‌روزرسانی فهرست"}
        </Button>
      </header>

      <section className={styles.stats} aria-label="آمار حساب‌ها">
        <article><span>کل حساب‌ها</span><strong>{counts.total}</strong></article>
        <article><span>مشتریان</span><strong>{counts.customers}</strong></article>
        <article><span>همکاران</span><strong>{counts.partners}</strong></article>
        <article><span>مدیران</span><strong>{counts.admins}</strong></article>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div><h2>فهرست حساب‌ها</h2><p>تغییر نقش‌ها در پایگاه داده ثبت و در درخواست بعدی اعمال می‌شود.</p></div>
          <Input className={styles.search} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجو بر اساس نام یا ایمیل…" aria-label="جست‌وجوی کاربران" />
        </div>

        {usersQuery.isLoading ? <div className={styles.state}>در حال دریافت اطلاعات کاربران…</div> : null}
        {usersQuery.isError ? <div className={styles.error}>دریافت فهرست کاربران انجام نشد. {usersQuery.error instanceof Error ? usersQuery.error.message : ""}</div> : null}
        {!usersQuery.isLoading && !usersQuery.isError && filteredUsers.length === 0 ? <div className={styles.state}>کاربری با این مشخصات پیدا نشد.</div> : null}

        {filteredUsers.length > 0 && <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>نام و ایمیل</th><th>نقش فعلی</th><th>تاریخ عضویت</th><th>تغییر نقش</th></tr></thead>
            <tbody>{filteredUsers.map((user) => <tr key={user.id}>
              <td><strong>{user.displayName}</strong><span className={styles.email}>{user.email}</span></td>
              <td><Badge variant={user.role === "admin" ? "primary" : user.role === "partner" ? "success" : "secondary"}>{roleLabels[user.role]}</Badge></td>
              <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString("fa-IR") : "—"}</td>
              <td><Select value={user.role} onValueChange={(role) => roleMutation.mutate({ userId: user.id, role: role as "customer" | "partner" | "admin" })} disabled={roleMutation.isPending}>
                <SelectTrigger className={styles.roleSelect}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">مشتری</SelectItem>
                  <SelectItem value="partner">همکار</SelectItem>
                  <SelectItem value="admin">مدیر</SelectItem>
                </SelectContent>
              </Select></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>

      <aside className={styles.note}>
        <strong>نکته امنیتی</strong>
        <p>ثبت‌نام عمومی فقط حساب مشتری ایجاد می‌کند. فقط مدیران می‌توانند نقش همکار یا مدیر را اختصاص دهند. حذف آخرین مدیر و کاهش نقش حساب مدیرِ واردشده مسدود است.</p>
      </aside>
    </main>
  );
}
