import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../helpers/useAuth";
import { useLanguage, LanguageToggle } from "../helpers/i18n";

const elevatorTypes = [
  { id: "passenger", title: "آسانسور مسافربر", detail: "طراحی اولیه سیستم‌های جابه‌جایی مسافر" },
  { id: "freight", title: "آسانسور باربر", detail: "تعریف ظرفیت بار و ابعاد کابین بار" },
  { id: "hospital", title: "آسانسور بیمارستانی", detail: "فضای کابین و الزامات حمل تخت" },
  { id: "home", title: "آسانسور خانگی", detail: "پروژه‌های مسکونی و کم‌توقف" },
  { id: "car_lift", title: "آسانسور خودروبر", detail: "سکوی خودرو و فضای چاه" },
  { id: "industrial", title: "آسانسور صنعتی", detail: "ظرفیت‌ها و ابعاد کاربرد صنعتی" },
] as const;

export default function HomePage() {
  const navigate = useNavigate();
  const { tr, direction } = useLanguage();
  const { authState } = useAuth();
  const canOpenProjects = authState.type === "authenticated" &&
    (authState.user.role === "partner" || authState.user.role === "admin");

  return (
    <main dir={direction} className="min-h-screen bg-slate-100 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <a href="/" className="text-lg font-extrabold tracking-widest text-slate-900">ILIANA<span className="text-amber-600">LIFT</span></a>
          <nav className="flex flex-wrap gap-2">
            <LanguageToggle className="min-h-11 rounded border px-4 text-sm" />
            {canOpenProjects && <button className="min-h-11 rounded border px-4 text-sm" onClick={() => navigate("/projects")}>{tr("پروژه‌های من")}</button>}
            <button className="min-h-11 rounded bg-slate-900 px-4 text-sm text-white" onClick={() => navigate("/cad-workspace")}>{tr("شروع طراحی آسانسور")}</button>
            <button className="min-h-11 rounded border border-amber-500 px-4 text-sm text-amber-800" onClick={() => navigate("/escalator-workspace")}>{tr("طراحی پله‌برقی")}</button>
          </nav>
        </div>
      </header>

      <section className="overflow-hidden bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_.8fr] md:items-center md:py-24">
          <div>
            <p className="text-xs font-semibold tracking-[.2em] text-amber-300">{tr("ELEVATOR & ESCALATOR ENGINEERING")}</p>
            <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-relaxed sm:text-5xl">{tr("طراحی و مهندسی آسانسور و پله‌برقی در یک محیط یکپارچه")}</h1>
            <p className="mt-5 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base">{tr("از تعریف مشخصات اولیه تا مدل‌سازی پارامتریک، اسمبلی، تحلیل مهندسی و تهیه خروجی‌های CAD؛ پروژه را در یک مدل مرکزی دنبال کنید.")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button className="min-h-12 rounded bg-amber-400 px-5 font-semibold text-slate-950" onClick={() => navigate("/cad-workspace")}>{tr("شروع پروژه آسانسور")}</button>
              <button className="min-h-12 rounded border border-slate-500 px-5 text-white" onClick={() => navigate("/escalator-workspace")}>{tr("شروع پروژه پله‌برقی")}</button>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <p className="text-xs tracking-widest text-amber-300">{tr("ENGINEERING WORKFLOW")}</p>
            <ol className="mt-5 space-y-4 text-sm">
              <li className="flex gap-3"><span className="text-amber-300">01</span><span><b>{tr("تعریف پروژه")}</b><small className="mt-1 block text-slate-400">{tr("انتخاب سیستم و مشخصات اصلی")}</small></span></li>
              <li className="flex gap-3"><span className="text-amber-300">02</span><span><b>{tr("مدل‌سازی پارامتریک")}</b><small className="mt-1 block text-slate-400">{tr("هندسه، Sketch، Feature و اسمبلی")}</small></span></li>
              <li className="flex gap-3"><span className="text-amber-300">03</span><span><b>{tr("تحلیل و مستندسازی")}</b><small className="mt-1 block text-slate-400">{tr("محاسبات، بازبینی و تبادل فایل")}</small></span></li>
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-semibold tracking-widest text-amber-700">{tr("START A NEW DESIGN")}</p><h2 className="mt-2 text-2xl font-bold">{tr("نوع آسانسور را انتخاب کنید")}</h2><p className="mt-2 text-sm text-slate-500">{tr("انتخاب نوع، فرم مشخصات متناسب با همان سیستم را در محیط CAD باز می‌کند.")}</p></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {elevatorTypes.map(item => (
            <button key={item.id} className="group min-h-36 rounded-xl border border-slate-200 bg-white p-5 text-right transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md" onClick={() => navigate(`/cad-workspace?category=${item.id}`)}>
              <span className="text-xs font-mono text-amber-700">ELEVATOR / {item.id.toUpperCase()}</span>
              <b className="mt-3 block text-lg">{tr(item.title)}</b>
              <span className="mt-2 block text-sm leading-6 text-slate-500">{tr(item.detail)}</span>
              <span className="mt-4 block text-xs font-semibold text-slate-800">{tr("شروع طراحی ←")}</span>
            </button>
          ))}
          <button className="min-h-36 rounded-xl border border-amber-300 bg-amber-50 p-5 text-right transition hover:-translate-y-0.5 hover:shadow-md" onClick={() => navigate("/escalator-workspace")}>
            <span className="text-xs font-mono text-amber-800">ESCALATOR</span>
            <b className="mt-3 block text-lg">{tr("پله‌برقی")}</b>
            <span className="mt-2 block text-sm leading-6 text-slate-600">{tr("طراحی پارامتریک، هندسه مسیر، پله و خرپا")}</span>
            <span className="mt-4 block text-xs font-semibold text-slate-900">{tr("شروع طراحی ←")}</span>
          </button>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500">{tr("IlianaLift · محیط توسعه و طراحی مهندسی")}</footer>
    </main>
  );
}
