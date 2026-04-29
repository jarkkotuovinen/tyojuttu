# Service A Backend - Setup Guide

## Prerequisites

- Python 3.11 or higher
- PostgreSQL (local or RDS)
- AWS CLI configured (for deployment)

## Local Development Setup

### 1. Create Virtual Environment

```bash
# Navigate to backend directory
cd service-a/backend

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate  # On macOS/Linux
# OR
venv\Scripts\activate     # On Windows
```

### 2. Install Dependencies

```bash
# Install all dependencies
pip install -r requirements.txt
```

### 3. Set Up Environment Variables

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your configuration
nano .env  # or use your preferred editor
```

Required environment variables:
```env
ENVIRONMENT=dev
DB_ENDPOINT=localhost
DB_PORT=5432
DB_NAME=taskflow
DB_USER=taskflow_admin
DB_PASSWORD=your_password_here
USER_POOL_ID=your_cognito_user_pool_id
FILES_BUCKET=your_s3_bucket
AWS_REGION=us-east-1
```

### 4. Set Up PostgreSQL Database

#### Option A: Local PostgreSQL

```bash
# Install PostgreSQL (macOS)
brew install postgresql@15
brew services start postgresql@15

# Create database and user
psql postgres
```

```sql
CREATE DATABASE taskflow;
CREATE USER taskflow_admin WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE taskflow TO taskflow_admin;
\q
```

#### Option B: Docker PostgreSQL

```bash
# Run PostgreSQL in Docker
docker run --name taskflow-postgres \
  -e POSTGRES_DB=taskflow \
  -e POSTGRES_USER=taskflow_admin \
  -e POSTGRES_PASSWORD=your_password \
  -p 5432:5432 \
  -d postgres:15
```

### 5. Run Database Migrations

```bash
# Make sure virtual environment is activated
alembic upgrade head
```

### 6. Run Development Server

```bash
# Run with uvicorn
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- API: http://localhost:8000
- Swagger Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Health Check: http://localhost:8000/health

## Common Commands

### Database Migrations

```bash
# Create a new migration
alembic revision --autogenerate -m "description of changes"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1

# View migration history
alembic history
```

### Testing

```bash
# Run tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Run specific test file
pytest tests/test_projects.py
```

### Code Quality

```bash
# Format code with black
black app/

# Lint with flake8
flake8 app/

# Type checking with mypy
mypy app/
```

## Troubleshooting

### Virtual Environment Not Activating

```bash
# Make sure you're in the backend directory
cd service-a/backend

# Try creating venv again
rm -rf venv
python3 -m venv venv
source venv/bin/activate
```

### Database Connection Error

Check:
1. PostgreSQL is running: `pg_isready`
2. Database exists: `psql -l`
3. Credentials in `.env` are correct
4. Port 5432 is not blocked

### Import Errors

Make sure virtual environment is activated and dependencies are installed:
```bash
source venv/bin/activate
pip install -r requirements.txt
```

### Alembic Migration Errors

If you get "can't locate revision" errors:
```bash
# Check current revision
alembic current

# Reset to base (WARNING: drops all tables)
alembic downgrade base
alembic upgrade head
```

## Project Structure

```
service-a/backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   ├── core/
│   │   ├── config.py        # Configuration
│   │   ├── database.py      # Database setup
│   │   └── auth.py          # Authentication
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic schemas
│   └── api/                 # API endpoints
├── alembic/                 # Database migrations
├── tests/                   # Test files
├── requirements.txt         # Python dependencies
├── .env.example            # Environment template
└── README.md               # This file
```

## API Endpoints

### Projects
- `POST /api/projects` - Create project
- `GET /api/projects` - List projects
- `GET /api/projects/{id}` - Get project
- `PUT /api/projects/{id}` - Update project
- `DELETE /api/projects/{id}` - Delete project

### Tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks` - List tasks
- `GET /api/tasks/stats` - Get statistics
- `GET /api/tasks/{id}` - Get task
- `PUT /api/tasks/{id}` - Update task
- `DELETE /api/tasks/{id}` - Delete task

### Reports
- `GET /api/reports/project-health` - Project health metrics
- `GET /api/reports/productivity` - Productivity metrics
- `GET /api/reports/timeline` - Timeline report

## Deployment

See main [DEPLOYMENT_GUIDE.md](../../DEPLOYMENT_GUIDE.md) for AWS deployment instructions.

## Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [Pydantic Documentation](https://docs.pydantic.dev/)
