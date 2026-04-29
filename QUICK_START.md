# TaskFlow - Quick Start Guide

This guide will help you get TaskFlow up and running quickly on your local machine.

## Prerequisites

- **Python 3.11+** - for Service A backend
- **Node.js 20+** - for Service B backend and both frontends
- **PostgreSQL 15+** - for Service A database
- **AWS CLI** - configured with credentials (optional for local dev)

## Quick Start

### Option 1: Automated Setup (Recommended)

#### Service A (Python FastAPI)

```bash
cd service-a/backend
./setup.sh
```

This script will:
- Create a virtual environment
- Install all Python dependencies
- Create `.env` file from template
- Check PostgreSQL status

Then:
```bash
# Activate virtual environment
source venv/bin/activate

# Edit .env with your database credentials
nano .env

# Run database migrations
alembic upgrade head

# Start the server
uvicorn app.main:app --reload --port 8000
```

Visit: http://localhost:8000/docs

#### Service B (NestJS GraphQL)

```bash
cd service-b/backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env (mainly for local dev, DynamoDB will use DynamoDB Local or real AWS)
nano .env

# Start the server
npm run start:dev
```

Visit: http://localhost:3000/graphql

---

### Option 2: Manual Setup

#### Service A Backend

```bash
cd service-a/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --port 8000
```

#### Service A Frontend

```bash
cd service-a/frontend

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Edit .env.local with your configuration

# Start development server
npm run dev
```

#### Service B Backend

```bash
cd service-b/backend

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Start development server
npm run start:dev
```

#### Service B Frontend

```bash
cd service-b/frontend

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Edit .env.local with your configuration

# Start development server
npm run dev
```

---

## Database Setup

### PostgreSQL (for Service A)

#### Using Homebrew (macOS)

```bash
# Install
brew install postgresql@15

# Start service
brew services start postgresql@15

# Create database
psql postgres
```

```sql
CREATE DATABASE taskflow;
CREATE USER taskflow_admin WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE taskflow TO taskflow_admin;
ALTER DATABASE taskflow OWNER TO taskflow_admin;
\q
```

#### Using Docker

```bash
docker run -d \
  --name taskflow-postgres \
  -e POSTGRES_DB=taskflow \
  -e POSTGRES_USER=taskflow_admin \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  postgres:15
```

### DynamoDB (for Service B)

For local development, you can use:

#### DynamoDB Local (Docker)

```bash
docker run -d \
  --name taskflow-dynamodb \
  -p 8000:8000 \
  amazon/dynamodb-local
```

Then create tables:
```bash
# See service-b/backend/scripts/create-tables.sh
```

#### Or use AWS DynamoDB

Just deploy the CDK infrastructure and it will create the tables for you.

---

## Environment Configuration

### Service A Backend (.env)

```env
ENVIRONMENT=dev
DB_ENDPOINT=localhost
DB_PORT=5432
DB_NAME=taskflow
DB_USER=taskflow_admin
DB_PASSWORD=your_password
USER_POOL_ID=your_cognito_user_pool_id
FILES_BUCKET=your_s3_bucket
AWS_REGION=us-east-1
```

### Service A Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_USER_POOL_ID=your_cognito_user_pool_id
NEXT_PUBLIC_USER_POOL_CLIENT_ID=your_cognito_client_id
NEXT_PUBLIC_AWS_REGION=us-east-1
```

### Service B Backend (.env)

```env
ENVIRONMENT=dev
PORT=3000
AWS_REGION=us-east-1
USER_POOL_ID=your_cognito_user_pool_id
ACTIVITIES_TABLE=dev-taskflow-activities
NOTIFICATIONS_TABLE=dev-taskflow-notifications
FILE_METADATA_TABLE=dev-taskflow-file-metadata
FILES_BUCKET=your_s3_bucket
```

### Service B Frontend (.env.local)

```env
NEXT_PUBLIC_GRAPHQL_URL=http://localhost:3000/graphql
NEXT_PUBLIC_USER_POOL_ID=your_cognito_user_pool_id
NEXT_PUBLIC_USER_POOL_CLIENT_ID=your_cognito_client_id
NEXT_PUBLIC_AWS_REGION=us-east-1
```

---

## Verify Setup

### Service A (FastAPI)

1. **Backend**: Visit http://localhost:8000/docs
   - You should see Swagger UI
   - Try the `/health` endpoint

2. **Frontend**: Visit http://localhost:3000
   - You should see the app
   - Login page if not authenticated

### Service B (NestJS)

1. **Backend**: Visit http://localhost:3000/graphql
   - You should see GraphQL Playground
   - Try a sample query:
   ```graphql
   query {
     __typename
   }
   ```

2. **Frontend**: Visit http://localhost:3001
   - You should see the app

---

## Common Issues

### Python: "externally-managed-environment"

**Solution**: Always use a virtual environment

```bash
cd service-a/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### PostgreSQL: Connection refused

**Solution**: Make sure PostgreSQL is running

```bash
# Check status
pg_isready

# Start PostgreSQL
brew services start postgresql@15
# OR
docker start taskflow-postgres
```

### Port already in use

**Solution**: Kill the process using the port

```bash
# Find process on port 8000
lsof -ti:8000 | xargs kill -9

# Find process on port 3000
lsof -ti:3000 | xargs kill -9

# Find process on port 3001
lsof -ti:3001 | xargs kill -9
```

### Module not found errors

**Solution**: Make sure dependencies are installed

```bash
# Python
source venv/bin/activate
pip install -r requirements.txt

# Node.js
npm install
```

---

## Development Workflow

### Making Database Changes (Service A)

```bash
cd service-a/backend
source venv/bin/activate

# 1. Modify models in app/models/
# 2. Generate migration
alembic revision --autogenerate -m "add new field"

# 3. Review generated migration in alembic/versions/
# 4. Apply migration
alembic upgrade head
```

### Testing GraphQL (Service B)

Use the GraphQL Playground at http://localhost:3000/graphql

Example queries:
```graphql
# Get activities
query {
  activities(limit: 10) {
    activityId
    activityType
    description
  }
}

# Create notification
mutation {
  createNotification(input: {
    type: "test"
    message: "Hello World"
  }) {
    notificationId
    message
  }
}
```

---

## Next Steps

1. **Deploy Infrastructure**
   ```bash
   cd cdk
   npm install
   cdk deploy --all --context environment=dev
   ```

2. **Set up Cognito**
   - Get User Pool ID from CDK outputs
   - Update `.env` files

3. **Build Features**
   - Add more pages to frontends
   - Implement remaining components
   - Add tests

4. **Add Bedrock AI** (Optional)
   - See BEDROCK_INTEGRATION.md

---

## Documentation

- **Architecture**: [ARCHITECTURE.md](ARCHITECTURE.md)
- **Service A**: [SERVICE_A_SUMMARY.md](SERVICE_A_SUMMARY.md)
- **Service B**: [SERVICE_B_SUMMARY.md](SERVICE_B_SUMMARY.md)
- **CDK**: [CDK_SUMMARY.md](CDK_SUMMARY.md)
- **Deployment**: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- **Bedrock**: [BEDROCK_INTEGRATION.md](BEDROCK_INTEGRATION.md)

---

## Getting Help

1. Check the specific service README:
   - `service-a/backend/README.md`
   - `service-b/backend/README.md`

2. Review CloudWatch logs (if deployed)

3. Check error messages in browser console

4. Review the troubleshooting sections in each README

---

## Useful Commands

```bash
# Service A Backend
cd service-a/backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000

# Service A Frontend
cd service-a/frontend
npm run dev

# Service B Backend
cd service-b/backend
npm run start:dev

# Service B Frontend
cd service-b/frontend
npm run dev

# CDK
cd cdk
cdk synth
cdk deploy --all
```

Happy coding! 🚀
