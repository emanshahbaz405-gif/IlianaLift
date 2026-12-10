import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { PasswordRegisterForm } from "../components/PasswordRegisterForm";
import { useAuth } from "../helpers/useAuth";
import styles from "./login.module.css";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const { authState } = useAuth();
  if (authState.type === "authenticated") return <Navigate to="/" replace />;

  return (
    <main className={styles.page} dir="rtl" lang="fa">
      <a className={styles.brand} href="/">ILIANA<span>LIFT</span></a>
      <section className={styles.panel}>
        <p className={styles.kicker}>ILIANA LIFT · ACCOUNT</p>
        <h1>{mode === "login" ? "ورود به حساب کاربری" : "ایجاد حساب مشتری"}</h1>
        <p className={styles.intro}>برای پیگیری درخواست‌ها و مدیریت پروژه‌های خود وارد شوید.</p>
        <div className={styles.tabs} role="tablist" aria-label="Account access">
          <button type="button" className={mode === "login" ? styles.active : ""} onClick={() => setMode("login")}>ورود</button>
          <button type="button" className={mode === "register" ? styles.active : ""} onClick={() => setMode("register")}>ثبت‌نام مشتری</button>
        </div>
        {mode === "login" ? <PasswordLoginForm /> : <PasswordRegisterForm />}
        <a className={styles.back} href="/">بازگشت به وب‌سایت</a>
      </section>
      <p className={styles.foot}>Precision engineering for confident movement.</p>
    </main>
  );
}
