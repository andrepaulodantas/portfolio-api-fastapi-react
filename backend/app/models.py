"""Persistence models for the shared lab workspace."""

from datetime import date, datetime, timezone
from typing import Optional

from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(max_length=255, unique=True, index=True)
    full_name: str = Field(max_length=200)
    hashed_password: str = Field(max_length=255)
    created_at: datetime = Field(default_factory=utcnow)


class Item(SQLModel, table=True):
    __tablename__ = "items"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(max_length=200, index=True)
    sku: str = Field(max_length=40, unique=True, index=True)
    category: str = Field(max_length=80, index=True)
    quantity: int = Field(default=0, ge=0)
    unit: str = Field(max_length=20, default="un")
    location: str = Field(max_length=120, default="")
    min_quantity: int = Field(default=0, ge=0)
    unit_cost: float = Field(default=0, ge=0)
    notes: str = Field(default="", max_length=2000)
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class Task(SQLModel, table=True):
    __tablename__ = "tasks"

    id: Optional[int] = Field(default=None, primary_key=True)
    title: str = Field(max_length=200, index=True)
    description: str = Field(default="", max_length=4000)
    status: str = Field(default="pending", max_length=20, index=True)
    priority: str = Field(default="medium", max_length=20, index=True)
    due_date: Optional[date] = Field(default=None)
    item_id: Optional[int] = Field(default=None, foreign_key="items.id")
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)
