"""Task routes."""

import math

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlmodel import Session, col, func, or_, select

from app.database import get_session
from app.deps import get_current_user
from app.models import Item, Task, utcnow
from app.schemas import TaskCreate, TaskList, TaskRead, TaskUpdate

router = APIRouter(dependencies=[Depends(get_current_user)])


def _window(page: int, page_size: int) -> tuple[int, int, int]:
    page = max(1, page)
    page_size = min(100, max(1, page_size))
    return page, page_size, (page - 1) * page_size


def to_read(session: Session, task: Task) -> TaskRead:
    item_name = None
    if task.item_id is not None:
        item = session.get(Item, task.item_id)
        item_name = item.name if item is not None else None
    return TaskRead.model_validate(task).model_copy(update={"item_name": item_name})


def _ensure_item(session: Session, item_id: int | None) -> None:
    if item_id is None:
        return
    if session.get(Item, item_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="item_not_found")


@router.get("", response_model=TaskList)
def list_tasks(
    q: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = None,
    item_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    session: Session = Depends(get_session),
) -> TaskList:
    page, page_size, offset = _window(page, page_size)
    statement = select(Task)
    if q:
        term = f"%{q.strip()}%"
        statement = statement.where(or_(col(Task.title).ilike(term), col(Task.description).ilike(term)))
    if status_filter:
        statement = statement.where(Task.status == status_filter)
    if priority:
        statement = statement.where(Task.priority == priority)
    if item_id is not None:
        statement = statement.where(Task.item_id == item_id)
    total = session.exec(select(func.count()).select_from(statement.subquery())).one()
    total = int(total[0] if isinstance(total, tuple) else total)
    rows = session.exec(
        statement.order_by(col(Task.updated_at).desc()).offset(offset).limit(page_size)
    ).all()
    pages = math.ceil(total / page_size) if total else 0
    return TaskList(
        items=[to_read(session, row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(body: TaskCreate, session: Session = Depends(get_session)) -> TaskRead:
    _ensure_item(session, body.item_id)
    task = Task(**body.model_dump())
    session.add(task)
    session.commit()
    session.refresh(task)
    return to_read(session, task)


@router.get("/{task_id}", response_model=TaskRead)
def get_task(task_id: int, session: Session = Depends(get_session)) -> TaskRead:
    task = session.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    return to_read(session, task)


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(task_id: int, body: TaskUpdate, session: Session = Depends(get_session)) -> TaskRead:
    task = session.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    changes = body.model_dump(exclude_unset=True)
    if "item_id" in changes:
        _ensure_item(session, changes["item_id"])
    for key, value in changes.items():
        setattr(task, key, value)
    task.updated_at = utcnow()
    session.add(task)
    session.commit()
    session.refresh(task)
    return to_read(session, task)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, session: Session = Depends(get_session)) -> Response:
    task = session.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    session.delete(task)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
