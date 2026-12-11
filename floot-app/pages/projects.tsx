import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getEngineeringProjects, type EngineeringProjectListItem } from "../endpoints/engineering/projects_GET.schema";
import { postDeleteEngineeringProject } from "../endpoints/engineering/projects_DELETE.schema";
import { postSaveEngineeringProject } from "../endpoints/engineering/projects_POST.schema";
import { duplicateEngineeringProject, parseEngineeringProjectModel, type EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { toast } from "../helpers/toast";
import { useLanguage, LanguageToggle } from "../helpers/i18n";

type ProjectEntry = {
  record: EngineeringProjectListItem;
  model: EngineeringProjectModel | null;
};

function describeProject(model: EngineeringProjectModel | null, record: EngineeringProjectListItem) {
  if (!model) return record.category === "escalator" ? "پله‌برقی · مدل قدیمی/نیازمند تبدیل" : "آسانسور · مدل قدیمی/نیازمند تبدیل";
  if (model.equipmentType === "escalator") return "پله‌برقی";
  const labels: Record<string, string> = {
    passenger: "آسانسور مسافربر",
    freight: "آسانسور باربر",
    hospital: "آسانسور بیمارستانی",
    home: "آسانسور خانگی",
    car_lift: "آسانسور خودروبر",
    industrial: "آسانسور صنعتی",
  };
  return labels[model.legacyDesign?.category || String((model.parameters as { system?: string }).system || record.category)] || "آسانسور";
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { tr, direction, formatDate } = useLanguage();
  const queryClient = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<EngineeringProjectListItem | null>(null);
  const projectsQuery = useQuery({ queryKey: ["engineering", "projects"], queryFn: getEngineeringProjects });

  const entries = useMemo<ProjectEntry[]>(() => (projectsQuery.data?.projects || []).map(record => {
    try {
      return { record, model: parseEngineeringProjectModel(record.specs) };
    } catch {
      return { record, model: null };
    }
  }), [projectsQuery.data]);

  const refreshProjects = async () => {
    await queryClient.invalidateQueries({ queryKey: ["engineering", "projects"] });
  };

  const duplicateMutation = useMutation({
    mutationFn: (model: EngineeringProjectModel) => postSaveEngineeringProject({
      project: duplicateEngineeringProject(model),
    }),
    onSuccess: async () => {
      await refreshProjects();
      toast.success(tr("نسخه مستقل پروژه ساخته شد."));
    },
    onError: error => toast.error(error instanceof Error ? error.message : tr("کپی پروژه انجام نشد.")),
  });

  const deleteMutation = useMutation({
    mutationFn: postDeleteEngineeringProject,
    onSuccess: async () => {
      setPendingDelete(null);
      await refreshProjects();
      toast.success(tr("پروژه حذف شد."));
    },
    onError: error => toast.error(error instanceof Error ? error.message : tr("حذف پروژه انجام نشد.")),
  });

  const openProject = (entry: ProjectEntry) => {
    if (!entry.model) {
      toast.error(tr("ساختار این پروژه با مدل مرکزی فعلی سازگار نیست؛ ابتدا باید تبدیل داده انجام شود."));
      return;
    }
    const route = entry.model.equipmentType === "escalator" ? "/escalator-workspace" : "/cad-workspace";
    navigate(`${route}?projectId=${encodeURIComponent(entry.model.id)}`);
  };

  const formatProjectDate = (value: string | Date) => { const date = new Date(value); return Number.isNaN(date.getTime()) ? "—" : formatDate(date); };

  return (
    <main dir={direction} className="min-h-screen bg-slate-100 px-4 py-8 text-slate-800 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-slate-900 p-5 text-white">
          <div>
            <a href="/" className="text-xs tracking-widest text-amber-300">ILIANA LIFT</a>
            <h1 className="mt-2 text-2xl font-bold">{tr("پروژه‌های مهندسی من")}</h1>
            <p className="mt-2 text-sm text-slate-300">{tr("مدیریت پروژه‌های آسانسور و پله‌برقی ذخیره‌شده در مدل مرکزی Floot")}</p>
          </div>
          <div className="flex flex-wrap gap-2"><LanguageToggle className="min-h-11 rounded border border-slate-500 px-4 text-sm" />
            <button className="min-h-11 rounded border border-slate-500 px-4 text-sm" onClick={() => projectsQuery.refetch()} disabled={projectsQuery.isFetching}>{tr("به‌روزرسانی")}</button>
            <button className="min-h-11 rounded bg-amber-400 px-4 text-sm font-semibold text-slate-950" onClick={() => navigate("/cad-workspace")}>{tr("پروژه آسانسور جدید")}</button>
            <button className="min-h-11 rounded border border-amber-300 px-4 text-sm text-amber-100" onClick={() => navigate("/escalator-workspace")}>{tr("پروژه پله‌برقی جدید")}</button>
          </div>
        </header>

        {projectsQuery.isLoading && <div className="rounded-xl border bg-white p-12 text-center text-slate-500">{tr("در حال دریافت پروژه‌ها…")}</div>}
        {projectsQuery.isError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">{tr("دریافت پروژه‌ها انجام نشد.")} {projectsQuery.error instanceof Error ? projectsQuery.error.message : ""}</div>}

        {!projectsQuery.isLoading && !projectsQuery.isError && entries.length === 0 && (
          <section className="rounded-xl border bg-white p-12 text-center">
            <h2 className="text-xl font-bold">{tr("هنوز پروژه‌ای ذخیره نشده است")}</h2>
            <p className="mt-2 text-sm text-slate-500">{tr("با ساخت اولین پروژه، آن را در این فهرست مدیریت خواهی کرد.")}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button className="min-h-11 rounded bg-slate-900 px-4 text-sm text-white" onClick={() => navigate("/cad-workspace")}>{tr("شروع طراحی آسانسور")}</button>
              <button className="min-h-11 rounded border px-4 text-sm" onClick={() => navigate("/escalator-workspace")}>{tr("شروع طراحی پله‌برقی")}</button>
            </div>
          </section>
        )}

        {entries.length > 0 && (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {entries.map(entry => (
              <article key={entry.record.id} className="flex min-h-56 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold">{entry.record.name}</h2>
                    <p className="mt-1 text-xs text-amber-700">{tr(describeProject(entry.model, entry.record))}</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">{entry.model ? `REV ${entry.model.revision}` : tr("قدیمی")}</span>
                </div>
                <div className="mt-4 space-y-1 text-xs text-slate-500">
                  <p>{tr("آخرین ذخیره: ")}{formatProjectDate(entry.record.updatedAt)}</p>
                  {entry.model && <p>{tr("تعداد قطعات افزوده‌شده: ")}{entry.model.additionalParts.length} · Sketch: {entry.model.sketches?.length || 0} · Feature: {entry.model.featureHistory?.length || 0}</p>}
                  {!entry.model && <p className="text-amber-700">{tr("این رکورد مدل نسخه ۲ نیست و فعلاً برای جلوگیری از تبدیل نادرست فقط قابل نگهداری است.")}</p>}
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <button className="min-h-10 flex-1 rounded bg-slate-900 px-3 text-xs text-white disabled:cursor-not-allowed disabled:opacity-40" onClick={() => openProject(entry)} disabled={!entry.model}>{tr("بازکردن")}</button>
                  <button className="min-h-10 rounded border px-3 text-xs disabled:opacity-40" onClick={() => entry.model && duplicateMutation.mutate(entry.model)} disabled={!entry.model || duplicateMutation.isPending}>{tr("کپی")}</button>
                  <button className="min-h-10 rounded border border-red-200 px-3 text-xs text-red-700" onClick={() => setPendingDelete(entry.record)}>{tr("حذف")}</button>
                </div>
              </article>
            ))}
          </section>
        )}

        {pendingDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="presentation">
            <section role="dialog" aria-modal="true" aria-labelledby="delete-project-title" className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
              <h2 id="delete-project-title" className="text-lg font-bold">{tr("حذف پروژه")}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{tr("پروژه «")} {pendingDelete.name} {tr("» حذف شود؟ این عملیات پس از تأیید قابل بازگشت نیست.")}</p>
              <div className="mt-6 flex justify-end gap-2">
                <button className="min-h-11 rounded border px-4 text-sm" onClick={() => setPendingDelete(null)} disabled={deleteMutation.isPending}>{tr("انصراف")}</button>
                <button className="min-h-11 rounded bg-red-700 px-4 text-sm text-white" onClick={() => deleteMutation.mutate(pendingDelete.id)} disabled={deleteMutation.isPending}>{deleteMutation.isPending ? "در حال حذف…" : tr("تأیید حذف")}</button>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
