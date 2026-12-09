"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Lang = "pt" | "en";

const messages = {
  pt: {
    appName: "Arca",
    tagline: "Estoque e tarefas no mesmo fluxo.",
    navDashboard: "Painel",
    navInventory: "Estoque",
    navTasks: "Tarefas",
    logout: "Sair",
    language: "Idioma",
    loginTitle: "Entrar",
    loginSubtitle: "Use a conta de demonstração ou cadastre a sua no Swagger.",
    loginAside: "Um painel para o que está na prateleira e o que ainda precisa ser feito.",
    loginPoint1: "Itens com mínimo, local e custo.",
    loginPoint2: "Tarefas ligadas ao item que elas afetam.",
    loginPoint3: "Resumo do que está curto e do que está em aberto.",
    email: "E-mail",
    password: "Senha",
    signIn: "Entrar",
    signingIn: "Entrando…",
    invalidCredentials: "E-mail ou senha inválidos.",
    demoHint: "Conta de demonstração",
    welcome: "Olá, {name}",
    dashboard: "Painel",
    items: "Itens",
    units: "Unidades",
    inventoryValue: "Valor em estoque",
    lowStock: "Abaixo do mínimo",
    openTasks: "Tarefas abertas",
    byCategory: "Unidades por categoria",
    taskStatus: "Tarefas por situação",
    lowStockList: "Itens curtos",
    openTaskList: "Próximas tarefas",
    emptyLow: "Nenhum item abaixo do mínimo.",
    emptyTasks: "Nenhuma tarefa em aberto.",
    emptyChart: "Sem categorias ainda.",
    loading: "Carregando…",
    inventory: "Estoque",
    search: "Buscar",
    searchItems: "Nome, SKU, local ou categoria",
    category: "Categoria",
    allCategories: "Todas",
    lowStockOnly: "Só abaixo do mínimo",
    newItem: "Novo item",
    editItem: "Editar item",
    name: "Nome",
    sku: "SKU",
    unit: "Unidade",
    location: "Local",
    minQuantity: "Mínimo",
    unitCost: "Custo unitário",
    notes: "Notas",
    quantity: "Quantidade",
    actions: "Ações",
    save: "Salvar",
    saving: "Salvando…",
    cancel: "Cancelar",
    edit: "Editar",
    delete: "Excluir",
    confirmDelete: "Confirmar",
    noItems: "Nenhum item com esse filtro.",
    previous: "Anterior",
    next: "Próxima",
    pageStatus: "Página {page} de {pages}",
    records: "{count} registros",
    tasks: "Tarefas",
    searchTasks: "Título ou descrição",
    status: "Situação",
    priority: "Prioridade",
    allStatuses: "Todas",
    allPriorities: "Todas",
    newTask: "Nova tarefa",
    editTask: "Editar tarefa",
    title: "Título",
    description: "Descrição",
    dueDate: "Prazo",
    linkedItem: "Item ligado",
    noItem: "Nenhum",
    noTasks: "Nenhuma tarefa com esse filtro.",
    pending: "Pendente",
    in_progress: "Em andamento",
    done: "Concluída",
    low: "Baixa",
    medium: "Média",
    high: "Alta",
    required: "Preencha os campos obrigatórios.",
    skuTaken: "Esse SKU já existe.",
    validation: "Confira os valores informados.",
    genericError: "Não foi possível concluir. Tente de novo.",
    saved: "Salvo.",
    minShort: "mín.",
    docsLink: "Documentação da API",
    sort: "Ordenar",
    sortName: "Nome",
    sortQuantity: "Maior quantidade",
    sortUpdated: "Atualização",
    close: "Fechar",
    useDemo: "Usar conta de demonstração",
    cost: "Custo",
  },
  en: {
    appName: "Arca",
    tagline: "Stock and tasks in one flow.",
    navDashboard: "Dashboard",
    navInventory: "Inventory",
    navTasks: "Tasks",
    logout: "Sign out",
    language: "Language",
    loginTitle: "Sign in",
    loginSubtitle: "Use the demo account, or register one from the API docs.",
    loginAside: "One board for what is on the shelf and what still needs doing.",
    loginPoint1: "Items with a minimum, a place and a cost.",
    loginPoint2: "Tasks linked to the item they affect.",
    loginPoint3: "A summary of what is short and what is open.",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signingIn: "Signing in…",
    invalidCredentials: "Invalid email or password.",
    demoHint: "Demo account",
    welcome: "Hello, {name}",
    dashboard: "Dashboard",
    items: "Items",
    units: "Units",
    inventoryValue: "Inventory value",
    lowStock: "Below minimum",
    openTasks: "Open tasks",
    byCategory: "Units by category",
    taskStatus: "Tasks by status",
    lowStockList: "Short items",
    openTaskList: "Next tasks",
    emptyLow: "Nothing is below its minimum.",
    emptyTasks: "No open tasks.",
    emptyChart: "No categories yet.",
    loading: "Loading…",
    inventory: "Inventory",
    search: "Search",
    searchItems: "Name, SKU, location or category",
    category: "Category",
    allCategories: "All",
    lowStockOnly: "Below minimum only",
    newItem: "New item",
    editItem: "Edit item",
    name: "Name",
    sku: "SKU",
    unit: "Unit",
    location: "Location",
    minQuantity: "Minimum",
    unitCost: "Unit cost",
    notes: "Notes",
    quantity: "Quantity",
    actions: "Actions",
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    confirmDelete: "Confirm",
    noItems: "No items match this filter.",
    previous: "Previous",
    next: "Next",
    pageStatus: "Page {page} of {pages}",
    records: "{count} records",
    tasks: "Tasks",
    searchTasks: "Title or description",
    status: "Status",
    priority: "Priority",
    allStatuses: "All",
    allPriorities: "All",
    newTask: "New task",
    editTask: "Edit task",
    title: "Title",
    description: "Description",
    dueDate: "Due date",
    linkedItem: "Linked item",
    noItem: "None",
    noTasks: "No tasks match this filter.",
    pending: "Pending",
    in_progress: "In progress",
    done: "Done",
    low: "Low",
    medium: "Medium",
    high: "High",
    required: "Fill in the required fields.",
    skuTaken: "That SKU already exists.",
    validation: "Check the values you entered.",
    genericError: "Could not finish that. Try again.",
    saved: "Saved.",
    minShort: "min.",
    docsLink: "API docs",
    sort: "Sort",
    sortName: "Name",
    sortQuantity: "Highest quantity",
    sortUpdated: "Updated",
    close: "Close",
    useDemo: "Use demo account",
    cost: "Cost",
  },
} as const;

export type MessageKey = keyof typeof messages.pt;

const categoryLabels: Record<string, Record<Lang, string>> = {
  Óptica: { pt: "Óptica", en: "Optics" },
  Eletrônicos: { pt: "Eletrônicos", en: "Electronics" },
  Computação: { pt: "Computação", en: "Computing" },
  Consumíveis: { pt: "Consumíveis", en: "Consumables" },
  Ferramentas: { pt: "Ferramentas", en: "Tools" },
};

const unitLabels: Record<string, Record<Lang, string>> = {
  un: { pt: "un", en: "ea" },
  rolo: { pt: "rolo", en: "roll" },
  kit: { pt: "kit", en: "kit" },
};

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey) => string;
  fill: (key: MessageKey, vars: Record<string, string | number>) => string;
  category: (name: string) => string;
  unit: (name: string) => string;
  money: (value: number) => string;
  day: (value: string | null) => string;
  errorText: (code: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("pt");

  useEffect(() => {
    const stored = localStorage.getItem("arca_lang");
    if (stored === "pt" || stored === "en") setLangState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    localStorage.setItem("arca_lang", lang);
  }, [lang]);

  const value = useMemo<I18nValue>(() => {
    const locale = lang === "pt" ? "pt-BR" : "en-US";
    const money = new Intl.NumberFormat(locale, { style: "currency", currency: "BRL" });
    const dates = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
    const t = (key: MessageKey) => messages[lang][key];
    return {
      lang,
      setLang: setLangState,
      t,
      fill: (key, vars) =>
        t(key).replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? "")),
      category: (name) => categoryLabels[name]?.[lang] ?? name,
      unit: (name) => unitLabels[name]?.[lang] ?? name,
      money: (amount) => money.format(amount),
      day: (iso) => (iso ? dates.format(new Date(`${iso}T00:00:00`)) : "—"),
      errorText: (code) => {
        if (code === "invalid_credentials") return t("invalidCredentials");
        if (code === "sku_taken") return t("skuTaken");
        if (code === "validation_error") return t("validation");
        return t("genericError");
      },
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n outside provider");
  return value;
}
