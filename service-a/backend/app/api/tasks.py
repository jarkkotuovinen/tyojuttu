from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import Optional
from datetime import datetime, timedelta
from ..core.database import get_db
from ..core.auth import get_current_user
from ..models import Task, Project, TaskStatus, TaskPriority
from ..schemas import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskListResponse,
    TaskStatsResponse,
)
import math

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task: TaskCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new task"""
    # Verify project exists
    project = db.query(Project).filter(Project.id == task.project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    # Create task
    task_data = task.model_dump(exclude={"assigned_to"})
    db_task = Task(
        **task_data,
        created_by=current_user["user_id"],
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


@router.get("", response_model=TaskListResponse)
def list_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    project_id: Optional[int] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List tasks with pagination and filters"""
    query = db.query(Task)

    # Filter by project
    if project_id:
        query = query.filter(Task.project_id == project_id)

    # Filter by status
    if status:
        query = query.filter(Task.status == status)

    # Filter by priority
    if priority:
        query = query.filter(Task.priority == priority)

    # Search by title or description
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Task.title.ilike(search_term)) | (Task.description.ilike(search_term))
        )

    # Get total count
    total = query.count()

    # Apply pagination
    offset = (page - 1) * page_size
    tasks = query.order_by(Task.updated_at.desc()).offset(offset).limit(page_size).all()

    # Calculate total pages
    total_pages = math.ceil(total / page_size)

    return TaskListResponse(
        items=tasks,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/stats", response_model=TaskStatsResponse)
def get_task_stats(
    project_id: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get task statistics"""
    query = db.query(Task)

    if project_id:
        query = query.filter(Task.project_id == project_id)

    # Total tasks
    total = query.count()

    # Count by status
    by_status = {}
    status_counts = (
        query.with_entities(Task.status, func.count(Task.id))
        .group_by(Task.status)
        .all()
    )
    for status, count in status_counts:
        by_status[status.value] = count

    # Count by priority
    by_priority = {}
    priority_counts = (
        query.with_entities(Task.priority, func.count(Task.id))
        .group_by(Task.priority)
        .all()
    )
    for priority, count in priority_counts:
        by_priority[priority.value] = count

    # Completed this week
    week_ago = datetime.utcnow() - timedelta(days=7)
    completed_this_week = query.filter(
        and_(
            Task.status == TaskStatus.DONE,
            Task.completed_at >= week_ago,
        )
    ).count()

    # Overdue tasks
    now = datetime.utcnow()
    overdue = query.filter(
        and_(
            Task.status != TaskStatus.DONE,
            Task.due_date < now,
        )
    ).count()

    return TaskStatsResponse(
        total=total,
        by_status=by_status,
        by_priority=by_priority,
        completed_this_week=completed_this_week,
        overdue=overdue,
    )


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a task by ID"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )
    return task


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_update: TaskUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a task"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    # Update fields
    update_data = task_update.model_dump(exclude_unset=True, exclude={"assigned_to"})
    for field, value in update_data.items():
        setattr(task, field, value)

    # If status changed to DONE, set completed_at
    if task_update.status == TaskStatus.DONE and not task.completed_at:
        task.completed_at = datetime.utcnow()
    elif task_update.status and task_update.status != TaskStatus.DONE:
        task.completed_at = None

    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a task"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    # Check if user is creator or admin
    if (
        task.created_by != current_user["user_id"]
        and "admin" not in current_user.get("groups", [])
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this task",
        )

    db.delete(task)
    db.commit()
    return None
