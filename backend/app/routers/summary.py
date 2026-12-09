"""Workspace summary for the dashboard."""

from fastapi import APIRouter, Depends
from sqlmodel import Session, func, select

from app.database import get_session
from app.deps import get_current_user
from app.models import Item, Task
from app.routers.tasks import to_read
from app.schemas import CategoryUnits, ItemRead, SummaryRead

router = APIRouter(dependencies=[Depends(get_current_user)])

_PRIORITY_RANK = {"high": 0, "medium": 1, "low": 2}


def _scalar(session: Session, statement) -> float:
    value = session.exec(statement).one()
    if isinstance(value, tuple):
        value = value[0]
    return float(value or 0)


@router.get("/summary", response_model=SummaryRead)
def summary(session: Session = Depends(get_session)) -> SummaryRead:
    item_count = int(_scalar(session, select(func.count()).select_from(Item)))
    total_units = int(_scalar(session, select(func.coalesce(func.sum(Item.quantity), 0))))
    low_stock_count = int(
        _scalar(
            session,
            select(func.count()).select_from(Item).where(Item.quantity <= Item.min_quantity),
        )
    )
    inventory_value = round(
        _scalar(session, select(func.coalesce(func.sum(Item.quantity * Item.unit_cost), 0))),
        2,
    )

    grouped = session.exec(
        select(Item.category, func.count(Item.id), func.coalesce(func.sum(Item.quantity), 0))
        .group_by(Item.category)
        .order_by(Item.category)
    ).all()
    categories: list[CategoryUnits] = []
    for row in grouped:
        category, skus, units = row
        categories.append(CategoryUnits(category=category, skus=int(skus), units=int(units)))

    status_rows = session.exec(select(Task.status, func.count(Task.id)).group_by(Task.status)).all()
    tasks_by_status = {"pending": 0, "in_progress": 0, "done": 0}
    for row in status_rows:
        name, count = row
        if name in tasks_by_status:
            tasks_by_status[name] = int(count)

    low_rows = session.exec(
        select(Item).where(Item.quantity <= Item.min_quantity).order_by(Item.quantity, Item.name).limit(5)
    ).all()

    open_rows = session.exec(select(Task).where(Task.status != "done")).all()
    open_rows.sort(
        key=lambda task: (
            _PRIORITY_RANK.get(task.priority, 9),
            task.due_date.isoformat() if task.due_date else "9999-12-31",
        )
    )

    return SummaryRead(
        item_count=item_count,
        total_units=total_units,
        low_stock_count=low_stock_count,
        inventory_value=inventory_value,
        open_tasks=tasks_by_status["pending"] + tasks_by_status["in_progress"],
        tasks_by_status=tasks_by_status,
        items_by_category=categories,
        low_stock_items=[ItemRead.model_validate(row) for row in low_rows],
        open_task_list=[to_read(session, row) for row in open_rows[:5]],
    )
