"""Item catalog routes."""

import math

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlmodel import Session, col, func, or_, select

from app.database import get_session
from app.deps import get_current_user
from app.models import Item, Task, utcnow
from app.schemas import ItemCreate, ItemList, ItemRead, ItemUpdate

router = APIRouter(dependencies=[Depends(get_current_user)])

_SORTS = {
    "name": col(Item.name).asc(),
    "-name": col(Item.name).desc(),
    "quantity": col(Item.quantity).asc(),
    "-quantity": col(Item.quantity).desc(),
    "updated_at": col(Item.updated_at).asc(),
    "-updated_at": col(Item.updated_at).desc(),
}


def _window(page: int, page_size: int) -> tuple[int, int, int]:
    page = max(1, page)
    page_size = min(100, max(1, page_size))
    return page, page_size, (page - 1) * page_size


def _filtered(q: str | None, category: str | None, low_stock: bool):
    statement = select(Item)
    if q:
        term = f"%{q.strip()}%"
        statement = statement.where(
            or_(
                col(Item.name).ilike(term),
                col(Item.sku).ilike(term),
                col(Item.location).ilike(term),
                col(Item.category).ilike(term),
            )
        )
    if category:
        statement = statement.where(Item.category == category)
    if low_stock:
        statement = statement.where(Item.quantity <= Item.min_quantity)
    return statement


def _sku_taken(session: Session, sku: str, ignore_id: int | None = None) -> bool:
    statement = select(Item).where(Item.sku == sku)
    if ignore_id is not None:
        statement = statement.where(Item.id != ignore_id)
    return session.exec(statement).first() is not None


@router.get("", response_model=ItemList)
def list_items(
    q: str | None = None,
    category: str | None = None,
    low_stock: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    sort: str = "name",
    session: Session = Depends(get_session),
) -> ItemList:
    page, page_size, offset = _window(page, page_size)
    statement = _filtered(q, category, low_stock)
    total = session.exec(select(func.count()).select_from(statement.subquery())).one()
    total = int(total[0] if isinstance(total, tuple) else total)
    order = _SORTS.get(sort, _SORTS["name"])
    rows = session.exec(statement.order_by(order).offset(offset).limit(page_size)).all()
    pages = math.ceil(total / page_size) if total else 0
    return ItemList(
        items=[ItemRead.model_validate(row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/categories", response_model=list[str])
def list_categories(session: Session = Depends(get_session)) -> list[str]:
    rows = session.exec(select(Item.category).distinct().order_by(Item.category)).all()
    names: list[str] = []
    for row in rows:
        names.append(row[0] if isinstance(row, tuple) else row)
    return names


@router.post("", response_model=ItemRead, status_code=status.HTTP_201_CREATED)
def create_item(body: ItemCreate, session: Session = Depends(get_session)) -> Item:
    if _sku_taken(session, body.sku):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="sku_taken")
    item = Item(**body.model_dump())
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@router.get("/{item_id}", response_model=ItemRead)
def get_item(item_id: int, session: Session = Depends(get_session)) -> Item:
    item = session.get(Item, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    return item


@router.patch("/{item_id}", response_model=ItemRead)
def update_item(item_id: int, body: ItemUpdate, session: Session = Depends(get_session)) -> Item:
    item = session.get(Item, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    changes = body.model_dump(exclude_unset=True)
    if "sku" in changes and _sku_taken(session, changes["sku"], ignore_id=item_id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="sku_taken")
    for key, value in changes.items():
        setattr(item, key, value)
    item.updated_at = utcnow()
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: int, session: Session = Depends(get_session)) -> Response:
    item = session.get(Item, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    linked = session.exec(select(Task).where(Task.item_id == item_id)).all()
    for task in linked:
        task.item_id = None
        task.updated_at = utcnow()
        session.add(task)
    session.delete(item)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
