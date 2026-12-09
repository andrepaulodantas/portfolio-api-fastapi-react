"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { Modal } from "@/components/modal";
import { ApiError, api } from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import {
  emptyTask,
  taskToDraft,
  type Item,
  type ItemPage,
  type Priority,
  type Task,
  type TaskDraft,
  type TaskPage,
  type TaskStatus,
} from "@/lib/types";

const PAGE_SIZE = 8;
const STATUSES: TaskStatus[] = ["pending", "in_progress", "done"];
const PRIORITIES: Priority[] = ["low", "medium", "high"];

function toPayload(draft: TaskDraft) {
  if (!draft.title.trim()) return null;
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    priority: draft.priority,
    due_date: draft.due_date || null,
    item_id: draft.item_id ? Number(draft.item_id) : null,
  };
}

export default function TasksPage() {
  const { t, fill, day, errorText } = useI18n();
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<TaskPage | null>(null);
  const [catalog, setCatalog] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [form, setForm] = useState<{ id: number | null; draft: TaskDraft } | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const closeForm = useCallback(() => {
    setForm(null);
    setFormError("");
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(PAGE_SIZE),
    });
    if (appliedQuery) params.set("q", appliedQuery);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    let active = true;
    setLoading(true);
    api<TaskPage>(`/api/tasks?${params.toString()}`)
      .then((pageData) => {
        if (!active) return;
        setData(pageData);
        setError("");
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? errorText(err.code) : errorText("request_failed"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, appliedQuery, status, priority, revision, errorText]);

  useEffect(() => {
    let active = true;
    api<ItemPage>("/api/items?page_size=100&sort=name")
      .then((pageData) => {
        if (active) setCatalog(pageData.items);
      })
      .catch(() => {
        if (active) setCatalog([]);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  useEffect(() => {
    if (data && data.items.length === 0 && page > 1 && data.total > 0) {
      setPage(page - 1);
    }
  }, [data, page]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    const payload = toPayload(form.draft);
    if (!payload) {
      setFormError(t("required"));
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      if (form.id === null) {
        await api<Task>("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await api<Task>(`/api/tasks/${form.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      }
      setNotice(t("saved"));
      closeForm();
      setPage(1);
      setRevision((value) => value + 1);
    } catch (err) {
      setFormError(err instanceof ApiError ? errorText(err.code) : errorText("request_failed"));
    } finally {
      setSaving(false);
    }
  }

  async function remove(task: Task) {
    if (confirmId !== task.id) {
      setConfirmId(task.id);
      return;
    }
    try {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      setConfirmId(null);
      setNotice(t("saved"));
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err instanceof ApiError ? errorText(err.code) : errorText("request_failed"));
    }
  }

  function updateDraft<K extends keyof TaskDraft>(field: K, value: TaskDraft[K]) {
    setForm((current) => (current ? { ...current, draft: { ...current.draft, [field]: value } } : current));
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl">{t("tasks")}</h1>
          <p className="mt-1 text-sm text-mist">{data ? fill("records", { count: data.total }) : t("loading")}</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setForm({ id: null, draft: emptyTask() });
            setFormError("");
          }}
        >
          {t("newTask")}
        </button>
      </header>

      <form
        className="card flex flex-wrap items-end gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setAppliedQuery(query.trim());
        }}
      >
        <label className="min-w-56 flex-1">
          <span className="label">{t("search")}</span>
          <input
            className="field"
            value={query}
            placeholder={t("searchTasks")}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="min-w-40">
          <span className="label">{t("status")}</span>
          <select
            className="field"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("allStatuses")}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-40">
          <span className="label">{t("priority")}</span>
          <select
            className="field"
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("allPriorities")}</option>
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {t(value)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="btn-ghost">
            {t("search")}
          </button>
        </div>
      </form>

      {notice ? <p className="text-sm text-pine">{notice}</p> : null}
      {error ? <p className="text-sm text-clay">{error}</p> : null}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-gold">
            <tr>
              <th className="px-4 py-3 font-semibold">{t("title")}</th>
              <th className="px-4 py-3 font-semibold">{t("status")}</th>
              <th className="px-4 py-3 font-semibold">{t("priority")}</th>
              <th className="px-4 py-3 font-semibold">{t("dueDate")}</th>
              <th className="px-4 py-3 font-semibold">{t("linkedItem")}</th>
              <th className="px-4 py-3 font-semibold">{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {loading && !data ? (
              <tr>
                <td className="px-4 py-6 text-mist" colSpan={6}>
                  {t("loading")}
                </td>
              </tr>
            ) : null}
            {data && data.items.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-mist" colSpan={6}>
                  {t("noTasks")}
                </td>
              </tr>
            ) : null}
            {data?.items.map((task) => (
              <tr key={task.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <span className="block font-medium">{task.title}</span>
                  {task.description ? <span className="line-clamp-1 text-mist">{task.description}</span> : null}
                </td>
                <td className="px-4 py-3">{t(task.status as MessageKey)}</td>
                <td className="px-4 py-3">{t(task.priority as MessageKey)}</td>
                <td className="px-4 py-3">{day(task.due_date)}</td>
                <td className="px-4 py-3">{task.item_name ?? t("noItem")}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn-ghost px-2.5 py-1"
                      onClick={() => {
                        setForm({ id: task.id, draft: taskToDraft(task) });
                        setFormError("");
                        setConfirmId(null);
                      }}
                    >
                      {t("edit")}
                    </button>
                    <button
                      type="button"
                      className={confirmId === task.id ? "btn-danger px-2.5 py-1" : "btn-ghost px-2.5 py-1"}
                      onClick={() => remove(task)}
                    >
                      {confirmId === task.id ? t("confirmDelete") : t("delete")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.pages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {t("previous")}
          </button>
          <span>{fill("pageStatus", { page: data.page, pages: data.pages })}</span>
          <button type="button" className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
            {t("next")}
          </button>
        </div>
      ) : null}

      {form ? (
        <Modal title={form.id === null ? t("newTask") : t("editTask")} closeLabel={t("close")} onClose={closeForm}>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={onSubmit}>
            <label className="sm:col-span-2">
              <span className="label">{t("title")}</span>
              <input className="field" value={form.draft.title} onChange={(event) => updateDraft("title", event.target.value)} required />
            </label>
            <label className="sm:col-span-2">
              <span className="label">{t("description")}</span>
              <textarea className="field min-h-24" value={form.draft.description} onChange={(event) => updateDraft("description", event.target.value)} />
            </label>
            <label>
              <span className="label">{t("status")}</span>
              <select className="field" value={form.draft.status} onChange={(event) => updateDraft("status", event.target.value as TaskStatus)}>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {t(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">{t("priority")}</span>
              <select className="field" value={form.draft.priority} onChange={(event) => updateDraft("priority", event.target.value as Priority)}>
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {t(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">{t("dueDate")}</span>
              <input className="field" type="date" value={form.draft.due_date} onChange={(event) => updateDraft("due_date", event.target.value)} />
            </label>
            <label>
              <span className="label">{t("linkedItem")}</span>
              <select className="field" value={form.draft.item_id} onChange={(event) => updateDraft("item_id", event.target.value)}>
                <option value="">{t("noItem")}</option>
                {catalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} — {item.name}
                  </option>
                ))}
              </select>
            </label>
            {formError ? <p className="text-sm text-clay sm:col-span-2">{formError}</p> : null}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-ghost" onClick={closeForm}>
                {t("cancel")}
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? t("saving") : t("save")}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
