"""Request and response shapes for the HTTP API."""

import re
from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

TaskStatus = Literal["pending", "in_progress", "done"]
Priority = Literal["low", "medium", "high"]
_SKU = re.compile(r"[A-Z0-9][A-Z0-9-]{0,39}")


def _clean(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("empty")
    return cleaned


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RegisterRequest(BaseModel):
    email: str
    full_name: str = Field(min_length=1, max_length=200)
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", cleaned):
            raise ValueError("invalid_email")
        return cleaned

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        return _clean(value)

    @field_validator("password")
    @classmethod
    def password_length(cls, value: str) -> str:
        if len(value) < 8 or len(value.encode("utf-8")) > 72:
            raise ValueError("password_length")
        return value


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str


class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    sku: str = Field(min_length=1, max_length=40)
    category: str = Field(min_length=1, max_length=80)
    quantity: int = Field(ge=0)
    unit: str = Field(min_length=1, max_length=20)
    location: str = Field(min_length=1, max_length=120)
    min_quantity: int = Field(default=0, ge=0)
    unit_cost: float = Field(default=0, ge=0)
    notes: str = Field(default="", max_length=2000)

    @field_validator("name", "category", "unit", "location")
    @classmethod
    def clean_text(cls, value: str) -> str:
        return _clean(value)

    @field_validator("sku")
    @classmethod
    def clean_sku(cls, value: str) -> str:
        sku = _clean(value).upper()
        if not _SKU.fullmatch(sku):
            raise ValueError("sku_format")
        return sku

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str) -> str:
        return value.strip()


class ItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    sku: Optional[str] = Field(default=None, min_length=1, max_length=40)
    category: Optional[str] = Field(default=None, min_length=1, max_length=80)
    quantity: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, min_length=1, max_length=20)
    location: Optional[str] = Field(default=None, min_length=1, max_length=120)
    min_quantity: Optional[int] = Field(default=None, ge=0)
    unit_cost: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("name", "category", "unit", "location")
    @classmethod
    def clean_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        return _clean(value)

    @field_validator("sku")
    @classmethod
    def clean_sku(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        sku = _clean(value).upper()
        if not _SKU.fullmatch(sku):
            raise ValueError("sku_format")
        return sku

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        return value.strip()


class ItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sku: str
    category: str
    quantity: int
    unit: str
    location: str
    min_quantity: int
    unit_cost: float
    notes: str
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def low_stock(self) -> bool:
        return self.quantity <= self.min_quantity


class ItemList(BaseModel):
    items: list[ItemRead]
    total: int
    page: int
    page_size: int
    pages: int


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=4000)
    status: TaskStatus = "pending"
    priority: Priority = "medium"
    due_date: Optional[date] = None
    item_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        return _clean(value)

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str) -> str:
        return value.strip()


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    status: Optional[TaskStatus] = None
    priority: Optional[Priority] = None
    due_date: Optional[date] = None
    item_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        return _clean(value)

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        return value.strip()


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    status: str
    priority: str
    due_date: Optional[date]
    item_id: Optional[int]
    item_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskList(BaseModel):
    items: list[TaskRead]
    total: int
    page: int
    page_size: int
    pages: int


class CategoryUnits(BaseModel):
    category: str
    skus: int
    units: int


class SummaryRead(BaseModel):
    item_count: int
    total_units: int
    low_stock_count: int
    inventory_value: float
    open_tasks: int
    tasks_by_status: dict[str, int]
    items_by_category: list[CategoryUnits]
    low_stock_items: list[ItemRead]
    open_task_list: list[TaskRead]
