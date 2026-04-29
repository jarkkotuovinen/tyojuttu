from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from ..models.task import TaskStatus, TaskPriority


class TaskBase(BaseModel):
    """Base schema for Task"""

    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    priority: TaskPriority = TaskPriority.MEDIUM
    estimated_hours: Optional[int] = Field(None, ge=0)
    due_date: Optional[datetime] = None


class TaskCreate(TaskBase):
    """Schema for creating a task"""

    project_id: int
    assigned_to: Optional[list[str]] = None


class TaskUpdate(BaseModel):
    """Schema for updating a task"""

    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    due_date: Optional[datetime] = None
    assigned_to: Optional[list[str]] = None


class TaskResponse(TaskBase):
    """Schema for task response"""

    id: int
    project_id: int
    created_by: str
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskListResponse(BaseModel):
    """Schema for task list response"""

    items: list[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TaskStatsResponse(BaseModel):
    """Schema for task statistics"""

    total: int
    by_status: dict[str, int]
    by_priority: dict[str, int]
    completed_this_week: int
    overdue: int
