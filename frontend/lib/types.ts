export type TokenResponse = {
  access_token: string;
  token_type: string;
};

export type User = {
  id: number;
  email: string;
  full_name: string;
};

export type Item = {
  id: number;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  unit: string;
  location: string;
  min_quantity: number;
  unit_cost: number;
  notes: string;
  low_stock: boolean;
  created_at: string;
  updated_at: string;
};

export type ItemPage = {
  items: Item[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type TaskStatus = "pending" | "in_progress" | "done";
export type Priority = "low" | "medium" | "high";

export type Task = {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  item_id: number | null;
  item_name: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskPage = {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type CategoryUnits = {
  category: string;
  skus: number;
  units: number;
};

export type Summary = {
  item_count: number;
  total_units: number;
  low_stock_count: number;
  inventory_value: number;
  open_tasks: number;
  tasks_by_status: Record<TaskStatus, number>;
  items_by_category: CategoryUnits[];
  low_stock_items: Item[];
  open_task_list: Task[];
};

export type ItemDraft = {
  name: string;
  sku: string;
  category: string;
  quantity: string;
  unit: string;
  location: string;
  min_quantity: string;
  unit_cost: string;
  notes: string;
};

export type TaskDraft = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  due_date: string;
  item_id: string;
};

export const emptyItem = (): ItemDraft => ({
  name: "",
  sku: "",
  category: "",
  quantity: "0",
  unit: "un",
  location: "",
  min_quantity: "0",
  unit_cost: "0",
  notes: "",
});

export const emptyTask = (): TaskDraft => ({
  title: "",
  description: "",
  status: "pending",
  priority: "medium",
  due_date: "",
  item_id: "",
});

export function itemToDraft(item: Item): ItemDraft {
  return {
    name: item.name,
    sku: item.sku,
    category: item.category,
    quantity: String(item.quantity),
    unit: item.unit,
    location: item.location,
    min_quantity: String(item.min_quantity),
    unit_cost: String(item.unit_cost),
    notes: item.notes,
  };
}

export function taskToDraft(task: Task): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    due_date: task.due_date ?? "",
    item_id: task.item_id ? String(task.item_id) : "",
  };
}
