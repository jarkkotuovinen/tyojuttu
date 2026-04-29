from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
from ..core.database import get_db
from ..core.auth import get_current_user
from ..models import Task, Project, TimeEntry, TaskStatus, ProjectStatus

router = APIRouter(prefix="/reports", tags=["reports"])


class ProjectHealthResponse(BaseModel):
    """Project health metrics"""
    project_id: int
    project_name: str
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    overdue_tasks: int
    completion_rate: float
    health_score: str  # excellent, good, fair, poor


class ProductivityResponse(BaseModel):
    """Team productivity metrics"""
    total_hours_logged: float
    tasks_completed: int
    average_completion_time: Optional[float]  # in days
    top_contributors: list[dict]


class TimelineResponse(BaseModel):
    """Timeline and milestone tracking"""
    project_id: int
    project_name: str
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    days_remaining: Optional[int]
    progress_percentage: float
    on_track: bool


@router.get("/project-health", response_model=list[ProjectHealthResponse])
def get_project_health(
    project_id: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get health metrics for projects"""
    query = db.query(Project)
    if project_id:
        query = query.filter(Project.id == project_id)

    projects = query.filter(Project.status != ProjectStatus.ARCHIVED).all()
    results = []

    for project in projects:
        # Count tasks by status
        total_tasks = db.query(Task).filter(Task.project_id == project.id).count()
        completed_tasks = (
            db.query(Task)
            .filter(
                and_(
                    Task.project_id == project.id,
                    Task.status == TaskStatus.DONE,
                )
            )
            .count()
        )
        in_progress_tasks = (
            db.query(Task)
            .filter(
                and_(
                    Task.project_id == project.id,
                    Task.status == TaskStatus.IN_PROGRESS,
                )
            )
            .count()
        )

        # Count overdue tasks
        now = datetime.utcnow()
        overdue_tasks = (
            db.query(Task)
            .filter(
                and_(
                    Task.project_id == project.id,
                    Task.status != TaskStatus.DONE,
                    Task.due_date < now,
                )
            )
            .count()
        )

        # Calculate completion rate
        completion_rate = (
            (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
        )

        # Determine health score
        if completion_rate >= 80 and overdue_tasks == 0:
            health_score = "excellent"
        elif completion_rate >= 60 and overdue_tasks < 3:
            health_score = "good"
        elif completion_rate >= 40:
            health_score = "fair"
        else:
            health_score = "poor"

        results.append(
            ProjectHealthResponse(
                project_id=project.id,
                project_name=project.name,
                total_tasks=total_tasks,
                completed_tasks=completed_tasks,
                in_progress_tasks=in_progress_tasks,
                overdue_tasks=overdue_tasks,
                completion_rate=round(completion_rate, 2),
                health_score=health_score,
            )
        )

    return results


@router.get("/productivity", response_model=ProductivityResponse)
def get_productivity_metrics(
    project_id: Optional[int] = None,
    days: int = Query(30, ge=1, le=365),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get team productivity metrics"""
    start_date = datetime.utcnow() - timedelta(days=days)

    # Build queries
    time_query = db.query(func.sum(TimeEntry.hours)).filter(
        TimeEntry.date >= start_date
    )
    task_query = db.query(Task).filter(
        and_(
            Task.status == TaskStatus.DONE,
            Task.completed_at >= start_date,
        )
    )

    if project_id:
        time_query = time_query.join(Task).filter(Task.project_id == project_id)
        task_query = task_query.filter(Task.project_id == project_id)

    # Total hours logged
    total_hours = time_query.scalar() or 0.0

    # Tasks completed
    completed_tasks = task_query.count()

    # Average completion time
    avg_completion = (
        db.query(
            func.avg(
                func.extract(
                    "epoch",
                    Task.completed_at - Task.created_at,
                )
                / 86400  # Convert to days
            )
        )
        .filter(
            and_(
                Task.status == TaskStatus.DONE,
                Task.completed_at >= start_date,
            )
        )
        .scalar()
    )

    # Top contributors by hours logged
    top_contributors_data = (
        db.query(
            TimeEntry.user_id,
            func.sum(TimeEntry.hours).label("total_hours"),
        )
        .filter(TimeEntry.date >= start_date)
        .group_by(TimeEntry.user_id)
        .order_by(func.sum(TimeEntry.hours).desc())
        .limit(5)
        .all()
    )

    top_contributors = [
        {"user_id": user_id, "hours": float(hours)}
        for user_id, hours in top_contributors_data
    ]

    return ProductivityResponse(
        total_hours_logged=round(total_hours, 2),
        tasks_completed=completed_tasks,
        average_completion_time=round(avg_completion, 2) if avg_completion else None,
        top_contributors=top_contributors,
    )


@router.get("/timeline", response_model=list[TimelineResponse])
def get_timeline_report(
    project_id: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get timeline and progress for projects"""
    query = db.query(Project)
    if project_id:
        query = query.filter(Project.id == project_id)

    projects = query.filter(
        Project.status.in_([ProjectStatus.PLANNING, ProjectStatus.ACTIVE])
    ).all()
    results = []

    for project in projects:
        # Calculate progress
        total_tasks = db.query(Task).filter(Task.project_id == project.id).count()
        completed_tasks = (
            db.query(Task)
            .filter(
                and_(
                    Task.project_id == project.id,
                    Task.status == TaskStatus.DONE,
                )
            )
            .count()
        )

        progress_percentage = (
            (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
        )

        # Calculate days remaining
        days_remaining = None
        on_track = True
        if project.end_date:
            now = datetime.utcnow()
            days_remaining = (project.end_date - now).days

            # Check if on track (simple heuristic)
            if days_remaining > 0:
                expected_progress = (
                    (now - project.start_date).days
                    / (project.end_date - project.start_date).days
                    * 100
                    if project.start_date
                    else 0
                )
                on_track = progress_percentage >= expected_progress * 0.9
            else:
                on_track = progress_percentage >= 100

        results.append(
            TimelineResponse(
                project_id=project.id,
                project_name=project.name,
                start_date=project.start_date,
                end_date=project.end_date,
                days_remaining=days_remaining,
                progress_percentage=round(progress_percentage, 2),
                on_track=on_track,
            )
        )

    return results
