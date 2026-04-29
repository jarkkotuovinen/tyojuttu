# Service A - TaskFlow Project Management

## Overview

Service A is the core project management service built with Python FastAPI backend and Next.js frontend with MobX state management.

## Backend (Python FastAPI)

### Technology Stack
- **Framework**: FastAPI 0.109.0
- **Database**: PostgreSQL via SQLAlchemy 2.0
- **Migrations**: Alembic 1.13
- **Authentication**: AWS Cognito (JWT)
- **Lambda**: Mangum for AWS Lambda integration
- **Monitoring**: Sentry

### Project Structure

```
service-a/backend/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI app
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py              # Settings
│   │   ├── database.py            # SQLAlchemy setup
│   │   └── auth.py                # Cognito JWT auth
│   ├── models/
│   │   ├── __init__.py
│   │   ├── project.py             # Project model
│   │   ├── task.py                # Task model
│   │   ├── milestone.py           # Milestone model
│   │   └── time_entry.py          # TimeEntry model
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── project.py             # Pydantic schemas
│   │   └── task.py
│   └── api/
│       ├── __init__.py
│       ├── projects.py            # Project endpoints
│       ├── tasks.py               # Task endpoints
│       └── reports.py             # Reporting endpoints
├── alembic/
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 20260429_001_initial_schema.py
├── alembic.ini
├── lambda_handler.py              # Lambda entry point
├── requirements.txt
└── .env.example
```

### Database Models

#### 1. **Project**
```python
- id: Integer (PK)
- name: String(255)
- description: Text
- status: Enum (planning, active, on_hold, completed, archived)
- owner_id: String(255)
- start_date: DateTime
- end_date: DateTime
- created_at: DateTime
- updated_at: DateTime
```

#### 2. **Task**
```python
- id: Integer (PK)
- title: String(500)
- description: Text
- status: Enum (todo, in_progress, in_review, done, blocked)
- priority: Enum (low, medium, high, urgent)
- project_id: Integer (FK)
- created_by: String(255)
- estimated_hours: Integer
- due_date: DateTime
- completed_at: DateTime
- created_at: DateTime
- updated_at: DateTime
```

#### 3. **Milestone**
```python
- id: Integer (PK)
- name: String(255)
- description: Text
- project_id: Integer (FK)
- due_date: DateTime
- completed: Boolean
- completed_at: DateTime
- created_at: DateTime
- updated_at: DateTime
```

#### 4. **TimeEntry**
```python
- id: Integer (PK)
- task_id: Integer (FK)
- user_id: String(255)
- hours: Float
- description: Text
- date: DateTime
- created_at: DateTime
- updated_at: DateTime
```

### API Endpoints

#### Projects API (`/api/projects`)
- `POST /api/projects` - Create new project
- `GET /api/projects` - List projects (paginated, filterable)
- `GET /api/projects/{id}` - Get project by ID
- `PUT /api/projects/{id}` - Update project
- `DELETE /api/projects/{id}` - Delete project

#### Tasks API (`/api/tasks`)
- `POST /api/tasks` - Create new task
- `GET /api/tasks` - List tasks (paginated, filterable)
- `GET /api/tasks/stats` - Get task statistics
- `GET /api/tasks/{id}` - Get task by ID
- `PUT /api/tasks/{id}` - Update task
- `DELETE /api/tasks/{id}` - Delete task

#### Reports API (`/api/reports`)
- `GET /api/reports/project-health` - Project health metrics
- `GET /api/reports/productivity` - Team productivity metrics
- `GET /api/reports/timeline` - Project timeline & progress

### Authentication

**Cognito JWT Integration:**
- Bearer token authentication
- Token verification using Cognito public keys
- Role-based access control (admin, manager, member)
- Authorization headers automatically added

### Features

✅ **CRUD Operations** for projects and tasks
✅ **Pagination** with configurable page sizes
✅ **Filtering & Search** on all list endpoints
✅ **Statistics & Reporting** endpoints
✅ **JWT Authentication** with Cognito
✅ **Role-Based Access Control**
✅ **Database Migrations** with Alembic
✅ **Lambda Integration** via Mangum
✅ **Error Handling** with Sentry
✅ **CORS Configuration**
✅ **Health Check** endpoint

---

## Frontend (Next.js + MobX)

### Technology Stack
- **Framework**: Next.js 14.1 (App Router)
- **State Management**: MobX 6.12
- **Authentication**: AWS Amplify Auth
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **Form Handling**: React Hook Form + Zod

### Project Structure

```
service-a/frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Home page
│   │   ├── providers.tsx          # MobX provider
│   │   └── globals.css            # Global styles
│   ├── stores/
│   │   ├── RootStore.ts           # Root store
│   │   ├── AuthStore.ts           # Authentication
│   │   ├── ProjectStore.ts        # Project management
│   │   ├── TaskStore.ts           # Task management
│   │   └── UIStore.ts             # UI state (toasts, modals)
│   ├── components/                # React components
│   ├── lib/                       # Utilities
│   └── types/                     # TypeScript types
├── package.json
├── tsconfig.json
├── next.config.js
└── tailwind.config.ts
```

### MobX Stores

#### 1. **RootStore**
Central store that instantiates all other stores
```typescript
- authStore: AuthStore
- projectStore: ProjectStore
- taskStore: TaskStore
- uiStore: UIStore
```

#### 2. **AuthStore**
Manages authentication state
```typescript
- user: User | null
- isAuthenticated: boolean
- isLoading: boolean
- accessToken: string | null
- Methods: login(), logout(), checkAuth(), getAuthHeaders()
```

#### 3. **ProjectStore**
Manages project CRUD operations
```typescript
- projects: Project[]
- currentProject: Project | null
- isLoading: boolean
- error: string | null
- Methods: fetchProjects(), createProject(), updateProject(), deleteProject()
```

#### 4. **TaskStore**
Manages task CRUD operations
```typescript
- tasks: Task[]
- currentTask: Task | null
- stats: TaskStats | null
- Methods: fetchTasks(), createTask(), updateTask(), deleteTask(), fetchStats()
```

#### 5. **UIStore**
Manages UI state
```typescript
- toasts: Toast[]
- sidebarOpen: boolean
- modalOpen: string | null
- Methods: showToast(), toggleSidebar(), openModal(), closeModal()
```

### Features

✅ **MobX State Management** with reactive stores
✅ **AWS Cognito Authentication** via Amplify
✅ **TypeScript** for type safety
✅ **Tailwind CSS** for styling
✅ **Next.js App Router** for modern routing
✅ **Automatic Token Management**
✅ **Error Handling** with toast notifications
✅ **Responsive Design** ready

---

## Development Setup

### Backend

```bash
cd service-a/backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run database migrations
alembic upgrade head

# Run development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd service-a/frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your configuration

# Run development server
npm run dev
```

### Environment Variables

#### Backend (.env)
```
ENVIRONMENT=dev
DB_ENDPOINT=localhost
DB_PORT=5432
DB_NAME=taskflow
DB_USER=taskflow_admin
DB_PASSWORD=your_password
USER_POOL_ID=your_cognito_user_pool_id
FILES_BUCKET=your_s3_bucket
AWS_REGION=us-east-1
SENTRY_DSN=your_sentry_dsn (optional)
```

#### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_USER_POOL_ID=your_cognito_user_pool_id
NEXT_PUBLIC_USER_POOL_CLIENT_ID=your_cognito_client_id
NEXT_PUBLIC_AWS_REGION=us-east-1
```

---

## Deployment

### Backend to Lambda

The backend is Lambda-ready using Mangum:

```python
# lambda_handler.py
from mangum import Mangum
from app.main import app

handler = Mangum(app, lifespan="off")
```

CDK will bundle and deploy automatically when you run:
```bash
cdk deploy TaskFlowComputeStack-dev
```

### Frontend

Build the frontend:
```bash
cd service-a/frontend
npm run build
```

Deploy to S3 + CloudFront:
```bash
aws s3 sync out/ s3://your-static-bucket/
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

---

## Testing

### Backend Tests

```bash
cd service-a/backend
pytest
```

### Frontend Tests

```bash
cd service-a/frontend
npm run test
```

---

## API Documentation

When running in development, API docs are available at:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

---

## Next Steps

1. ✅ Backend API complete
2. ✅ Frontend structure complete
3. ⏳ Add remaining frontend pages:
   - `/projects` - Projects list
   - `/projects/[id]` - Project detail
   - `/tasks` - Tasks board (Kanban)
   - `/reports` - Analytics dashboard
   - `/login` - Login page
4. ⏳ Add frontend components:
   - ProjectCard
   - TaskCard
   - KanbanBoard
   - Charts
   - Forms
5. ⏳ Integration tests
6. ⏳ E2E tests
7. ⏳ CI/CD pipeline

---

## Files Created

### Backend (20 files)
- Core: config.py, database.py, auth.py
- Models: project.py, task.py, milestone.py, time_entry.py
- Schemas: project.py, task.py
- API: projects.py, tasks.py, reports.py
- Main: main.py, lambda_handler.py
- Migrations: alembic.ini, env.py, initial_schema.py
- Config: requirements.txt, .env.example

### Frontend (10 files)
- Stores: RootStore.ts, AuthStore.ts, ProjectStore.ts, TaskStore.ts, UIStore.ts
- App: layout.tsx, page.tsx, providers.tsx, globals.css
- Config: package.json, tsconfig.json, next.config.js, tailwind.config.ts

**Total: 30 files**

---

## Architecture Benefits

1. **Separation of Concerns**: Backend and frontend are completely decoupled
2. **Scalability**: Lambda scales automatically
3. **Type Safety**: TypeScript on frontend, Pydantic on backend
4. **State Management**: MobX provides reactive updates
5. **Security**: JWT authentication with Cognito
6. **Database**: PostgreSQL for relational data integrity
7. **Migrations**: Alembic for version-controlled schema changes
8. **Monitoring**: Sentry for error tracking

---

## Support

For questions or issues:
- Check the API docs at `/docs`
- Review CloudWatch logs
- Check Sentry for errors
- Review the main ARCHITECTURE.md documentation
