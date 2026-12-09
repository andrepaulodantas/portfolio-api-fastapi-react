"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { CategoryChart, StatusChart } from "@/components/chart";
import { useAuth } from "@/components/shell";
import { ApiError, api } from "@/lib/api";
import { useI18n, type MessageKey } from "@/lib/i18n";
import type { Summary } from "@/lib/types";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <article className="card px-4 py-4">
      <p className="label">{label}</p>
      <p className="mt-2 font-serif text-3xl tabular-nums text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-mist">{hint}</p> : null}
    </article>
  );
}

export default function DashboardPage() {
  const { t, fill, category, money, day, errorText, lang } = useI18n();
  const { user } = useAuth();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<Summary>("/api/summary")
      .then((summary) => {
        if (active) setData(summary);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? errorText(err.code) : errorText("request_failed"));
      });
    return () => {
      active = false;
    };
  }, [errorText]);

  if (!data) {
    return <p className="text-sm text-mist">{error || t("loading")}</p>;
  }

  const todayLabel = new Intl.DateTimeFormat(lang === "pt" ? "pt-BR" : "en-US", {
    dateStyle: "full",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-mist">{todayLabel}</p>
          <h1 className="font-serif text-4xl text-ink">{fill("welcome", { name: user.full_name })}</h1>
        </div>
        <p className="text-sm text-mist">{t("tagline")}</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t("items")} value={String(data.item_count)} />
        <Stat label={t("units")} value={String(data.total_units)} />
        <Stat label={t("inventoryValue")} value={money(data.inventory_value)} />
        <Stat label={t("lowStock")} value={String(data.low_stock_count)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-5">
        <article className="card p-5 lg:col-span-3">
          <h2 className="font-serif text-2xl">{t("byCategory")}</h2>
          <CategoryChart
            rows={data.items_by_category}
            label={category}
            empty={t("emptyChart")}
            caption={t("byCategory")}
          />
        </article>
        <article className="card p-5 lg:col-span-2">
          <h2 className="font-serif text-2xl">{t("taskStatus")}</h2>
          <StatusChart
            counts={data.tasks_by_status}
            label={(status) => t(status as MessageKey)}
          />
          <p className="mt-4 text-sm text-mist">
            {t("openTasks")}: <span className="tabular-nums text-ink">{data.open_tasks}</span>
          </p>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-2xl">{t("lowStockList")}</h2>
            <Link href="/inventory" className="text-sm text-pine hover:underline">
              {t("navInventory")}
            </Link>
          </div>
          {data.low_stock_items.length === 0 ? (
            <p className="text-sm text-mist">{t("emptyLow")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.low_stock_items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>
                    <span className="block font-medium">{item.name}</span>
                    <span className="text-mist">{item.sku}</span>
                  </span>
                  <span className="tabular-nums text-clay">
                    {item.quantity}/{item.min_quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-2xl">{t("openTaskList")}</h2>
            <Link href="/tasks" className="text-sm text-pine hover:underline">
              {t("navTasks")}
            </Link>
          </div>
          {data.open_task_list.length === 0 ? (
            <p className="text-sm text-mist">{t("emptyTasks")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.open_task_list.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>
                    <span className="block font-medium">{task.title}</span>
                    <span className="text-mist">{task.item_name ?? t("noItem")}</span>
                  </span>
                  <span className="text-right">
                    <span className="block">{t(task.priority as MessageKey)}</span>
                    <span className="text-mist">{day(task.due_date)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
