import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { PasswordRegisterForm } from "../components/PasswordRegisterForm";
import { useAuth } from "../helpers/useAuth";
import styles from "./login.module.css";
import { useLanguage, LanguageToggle } from "../helpers/i18n";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const { tr, direction } = useLanguage();
  const { authState } = useAuth();
  if (authState.type === "authenticated") return <Navigate to="/" replace />;

  return (
    <main className={styles.page} dir={direction}>
      <div className="flex items-center justify-between"><a className={styles.brand} href="/">ILIANA<span>LIFT</span></a><LanguageToggle className="rounded border px-3 py-2 text-sm" /></div>
      <section className={styles.panel}>
        <p className={styles.kicker}>ILIANA LIFT · ACCOUNT</p>
        <h1>{mode === "login" ? tr("ورود به حساب کاربری") : tr("ایجاد حساب مشتری")}</h1>
        <p className={styles.intro}>{tr("برای پیگیری درخواست‌ها و مدیریت پروژه‌های خود وارد شوید.")}</p>
        <div className={styles.tabs} role="tablist" aria-label="Account access">
          <button type="button" className={mode === "login" ? styles.active : ""} onClick={() => setMode("login")}>{tr("ورود")}</button>
          <button type="button" className={mode === "register" ? styles.active : ""} onClick={() => setMode("register")}>{tr("ثبت‌نام مشتری")}</button>
        </div>
        {mode === "login" ? <PasswordLoginForm /> : <PasswordRegisterForm />}
        <a className={styles.back} href="/">{tr("بازگشت به وب‌سایت")}</a>
      </section>
      <p className={styles.foot}>Precision engineering for confident movement.</p>
    </main>
  );
}
