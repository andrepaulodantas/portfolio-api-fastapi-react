"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { Modal } from "@/components/modal";
import { ApiError, api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import {
  emptyItem,
  itemToDraft,
  type Item,
  type ItemDraft,
  type ItemPage,
} from "@/lib/types";

const PAGE_SIZE = 8;

function toPayload(draft: ItemDraft) {
  const quantity = Number(draft.quantity);
  const minQuantity = Number(draft.min_quantity);
  const unitCost = Number(draft.unit_cost);
  if (
    !draft.name.trim() ||
    !draft.sku.trim() ||
    !draft.category.trim() ||
    !draft.unit.trim() ||
    !draft.location.trim() ||
    !Number.isFinite(quantity) ||
    !Number.isFinite(minQuantity) ||
    !Number.isFinite(unitCost)
  ) {
    return null;
  }
  return {
    name: draft.name.trim(),
    sku: draft.sku.trim(),
    category: draft.category.trim(),
    quantity: Math.trunc(quantity),
    unit: draft.unit.trim(),
    location: draft.location.trim(),
    min_quantity: Math.trunc(minQuantity),
    unit_cost: unitCost,
    notes: draft.notes.trim(),
  };
}

export default function InventoryPage() {
  const { t, fill, category, unit, money, errorText } = useI18n();
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<ItemPage | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [form, setForm] = useState<{ id: number | null; draft: ItemDraft } | null>(null);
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
      sort,
    });
    if (appliedQuery) params.set("q", appliedQuery);
    if (categoryFilter) params.set("category", categoryFilter);
    if (lowOnly) params.set("low_stock", "true");
    let active = true;
    setLoading(true);
    api<ItemPage>(`/api/items?${params.toString()}`)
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
  }, [page, appliedQuery, categoryFilter, lowOnly, sort, revision, errorText]);

  useEffect(() => {
    let active = true;
    api<string[]>("/api/items/categories")
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch(() => {
        if (active) setCategories([]);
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
        await api<Item>("/api/items", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await api<Item>(`/api/items/${form.id}`, { method: "PATCH", body: JSON.stringify(payload) });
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

  async function remove(item: Item) {
    if (confirmId !== item.id) {
      setConfirmId(item.id);
      return;
    }
    try {
      await api(`/api/items/${item.id}`, { method: "DELETE" });
      setConfirmId(null);
      setNotice(t("saved"));
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err instanceof ApiError ? errorText(err.code) : errorText("request_failed"));
    }
  }

  function updateDraft(field: keyof ItemDraft, value: string) {
    setForm((current) => (current ? { ...current, draft: { ...current.draft, [field]: value } } : current));
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl">{t("inventory")}</h1>
          <p className="mt-1 text-sm text-mist">
            {data ? fill("records", { count: data.total }) : t("loading")}
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setForm({ id: null, draft: emptyItem() });
            setFormError("");
          }}
        >
          {t("newItem")}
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
            placeholder={t("searchItems")}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="min-w-40">
          <span className="label">{t("category")}</span>
          <select
            className="field"
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("allCategories")}</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {category(name)}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-40">
          <span className="label">{t("sort")}</span>
          <select
            className="field"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="name">{t("sortName")}</option>
            <option value="-quantity">{t("sortQuantity")}</option>
            <option value="-updated_at">{t("sortUpdated")}</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <label className="mb-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={(event) => {
                setLowOnly(event.target.checked);
                setPage(1);
              }}
            />
            {t("lowStockOnly")}
          </label>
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
              <th className="px-4 py-3 font-semibold">{t("sku")}</th>
              <th className="px-4 py-3 font-semibold">{t("name")}</th>
              <th className="px-4 py-3 font-semibold">{t("category")}</th>
              <th className="px-4 py-3 font-semibold">{t("quantity")}</th>
              <th className="px-4 py-3 font-semibold">{t("location")}</th>
              <th className="px-4 py-3 font-semibold">{t("cost")}</th>
              <th className="px-4 py-3 font-semibold">{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {loading && !data ? (
              <tr>
                <td className="px-4 py-6 text-mist" colSpan={7}>
                  {t("loading")}
                </td>
              </tr>
            ) : null}
            {data && data.items.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-mist" colSpan={7}>
                  {t("noItems")}
                </td>
              </tr>
            ) : null}
            {data?.items.map((item) => (
              <tr key={item.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{item.sku}</td>
                <td className="px-4 py-3">
                  <span className="block">{item.name}</span>
                  {item.low_stock ? (
                    <span className="text-xs text-clay">
                      {t("lowStock")} · {t("minShort")} {item.min_quantity}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3">{category(item.category)}</td>
                <td className="px-4 py-3 tabular-nums">
                  {item.quantity} {unit(item.unit)}
                </td>
                <td className="px-4 py-3">{item.location}</td>
                <td className="px-4 py-3 tabular-nums">{money(item.unit_cost)}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn-ghost px-2.5 py-1"
                      onClick={() => {
                        setForm({ id: item.id, draft: itemToDraft(item) });
                        setFormError("");
                        setConfirmId(null);
                      }}
                    >
                      {t("edit")}
                    </button>
                    <button
                      type="button"
                      className={confirmId === item.id ? "btn-danger px-2.5 py-1" : "btn-ghost px-2.5 py-1"}
                      onClick={() => remove(item)}
                    >
                      {confirmId === item.id ? t("confirmDelete") : t("delete")}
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
          <button
            type="button"
            className="btn-ghost"
            disabled={page >= data.pages}
            onClick={() => setPage(page + 1)}
          >
            {t("next")}
          </button>
        </div>
      ) : null}

      {form ? (
        <Modal title={form.id === null ? t("newItem") : t("editItem")} closeLabel={t("close")} onClose={closeForm}>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={onSubmit}>
            <label className="sm:col-span-2">
              <span className="label">{t("name")}</span>
              <input className="field" value={form.draft.name} onChange={(event) => updateDraft("name", event.target.value)} required />
            </label>
            <label>
              <span className="label">{t("sku")}</span>
              <input className="field" value={form.draft.sku} onChange={(event) => updateDraft("sku", event.target.value)} required />
            </label>
            <label>
              <span className="label">{t("category")}</span>
              <input
                className="field"
                list="arca-categories"
                value={form.draft.category}
                onChange={(event) => updateDraft("category", event.target.value)}
                required
              />
              <datalist id="arca-categories">
                {categories.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </label>
            <label>
              <span className="label">{t("quantity")}</span>
              <input className="field" type="number" min="0" value={form.draft.quantity} onChange={(event) => updateDraft("quantity", event.target.value)} required />
            </label>
            <label>
              <span className="label">{t("minQuantity")}</span>
              <input className="field" type="number" min="0" value={form.draft.min_quantity} onChange={(event) => updateDraft("min_quantity", event.target.value)} required />
            </label>
            <label>
              <span className="label">{t("unit")}</span>
              <input className="field" value={form.draft.unit} onChange={(event) => updateDraft("unit", event.target.value)} required />
            </label>
            <label>
              <span className="label">{t("unitCost")}</span>
              <input className="field" type="number" min="0" step="0.01" value={form.draft.unit_cost} onChange={(event) => updateDraft("unit_cost", event.target.value)} required />
            </label>
            <label className="sm:col-span-2">
              <span className="label">{t("location")}</span>
              <input className="field" value={form.draft.location} onChange={(event) => updateDraft("location", event.target.value)} required />
            </label>
            <label className="sm:col-span-2">
              <span className="label">{t("notes")}</span>
              <textarea className="field min-h-24" value={form.draft.notes} onChange={(event) => updateDraft("notes", event.target.value)} />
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
