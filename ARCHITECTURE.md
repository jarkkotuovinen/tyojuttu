# TaskFlow - Project & Task Management Platform

## Overview

A modern project management system with two distinct services:
- **Service A (Python)**: Core project management - projects, tasks, timelines, reports
- **Service B (Node.js)**: Real-time collaboration - comments, notifications, activity feeds, file metadata

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          AWS Cloud                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐              ┌──────────────┐                 │
│  │   Route 53   │              │  CloudFront  │                 │
│  │     DNS      │              │     CDN      │                 │
│  └──────┬───────┘              └──────┬───────┘                 │
│         │                             │                          │
│         │                             │                          │
│  ┌──────▼──────────────────────────────▼──────┐                 │
│  │     Application Load Balancer (ALB)        │                 │
│  └──────┬──────────────────────────┬──────────┘                 │
│         │                          │                             │
│         │                          │                             │
│  ┌──────▼───────────┐      ┌──────▼───────────┐                │
│  │   Service A       │      │   Service B       │                │
│  │   (Python)        │      │   (Node.js)       │                │
│  │                   │      │                   │                │
│  │ ┌──────────────┐ │      │ ┌──────────────┐ │                │
│  │ │   Next.js    │ │      │ │   Next.js    │ │                │
│  │ │   + MobX     │ │      │ │   + Zustand  │ │                │
│  │ │  (Frontend)  │ │      │ │  (Frontend)  │ │                │
│  │ └──────┬───────┘ │      │ └──────┬───────┘ │                │
│  │        │         │      │        │         │                │
│  │ ┌──────▼───────┐ │      │ ┌──────▼───────┐ │                │
│  │ │   FastAPI    │ │      │ │   NestJS     │ │                │
│  │ │   Backend    │ │      │ │   Backend    │ │                │
│  │ │   Lambda     │ │      │ │   Lambda     │ │                │
│  │ └──────┬───────┘ │      │ └──────┬───────┘ │                │
│  │        │         │      │        │         │                │
│  │ ┌──────▼───────┐ │      │ ┌──────▼───────┐ │                │
│  │ │  PostgreSQL  │ │      │ │   DynamoDB   │ │                │
│  │ │     RDS      │ │      │ │  + GraphQL   │ │                │
│  │ └──────────────┘ │      │ └──────────────┘ │                │
│  └──────────────────┘      └──────────────────┘                │
│                                                                   │
│  ┌─────────────────────────────────────────────────────┐        │
│  │              Shared AWS Services                     │        │
│  ├─────────────────────────────────────────────────────┤        │
│  │  • Cognito (Authentication)                          │        │
│  │  • S3 (File Storage)                                 │        │
│  │  • SES (Email Service)                               │        │
│  │  • CloudWatch (Logging & Metrics)                    │        │
│  │  • Sentry (Error Tracking)                           │        │
│  │  • Grafana (Monitoring Dashboards)                   │        │
│  └─────────────────────────────────────────────────────┘        │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
```

---

## Detailed Architecture Breakdown

### Service A: Project Management (Python FastAPI + PostgreSQL)

```
┌─────────────────────────────────────────────────────────────┐
│                    Service A Architecture                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Frontend (Next.js + MobX)                                   │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Pages:                                                 │ │
│  │  • /projects - List all projects                        │ │
│  │  • /projects/[id] - Project details                     │ │
│  │  • /tasks - Task board (Kanban)                         │ │
│  │  • /reports - Analytics & reports                       │ │
│  │  • /settings - User settings                            │ │
│  │                                                          │ │
│  │  MobX Stores:                                            │ │
│  │  • ProjectStore                                          │ │
│  │  • TaskStore                                             │ │
│  │  • UserStore                                             │ │
│  │  • UIStore                                               │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                   │
│                           │ REST API                          │
│                           ▼                                   │
│  Backend (FastAPI on Lambda)                                 │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Endpoints:                                             │ │
│  │  • POST   /api/projects                                 │ │
│  │  • GET    /api/projects/{id}                            │ │
│  │  • PUT    /api/projects/{id}                            │ │
│  │  • DELETE /api/projects/{id}                            │ │
│  │  • POST   /api/tasks                                    │ │
│  │  • GET    /api/tasks?project_id=...                     │ │
│  │  • PUT    /api/tasks/{id}                               │ │
│  │  • GET    /api/reports/analytics                        │ │
│  │                                                          │ │
│  │  Features:                                               │ │
│  │  • SQLAlchemy ORM                                        │ │
│  │  • Pydantic validation                                   │ │
│  │  • Cognito JWT verification                              │ │
│  │  • Database migrations (Alembic)                         │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                   │
│                           ▼                                   │
│  Database (PostgreSQL RDS)                                   │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Tables:                                                │ │
│  │  • users                                                │ │
│  │  • projects (id, name, description, owner_id, ...)      │ │
│  │  • tasks (id, title, status, priority, project_id, ...) │ │
│  │  • task_assignments                                     │ │
│  │  • time_entries                                         │ │
│  │  • milestones                                           │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

**Project Structure:**
```
service-a/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── projects.py
│   │   │   ├── tasks.py
│   │   │   └── reports.py
│   │   ├── models/
│   │   │   ├── project.py
│   │   │   ├── task.py
│   │   │   └── user.py
│   │   ├── schemas/
│   │   │   ├── project.py
│   │   │   └── task.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── auth.py
│   │   │   └── database.py
│   │   └── main.py
│   ├── alembic/
│   ├── requirements.txt
│   └── lambda_handler.py
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── projects/
    │   │   ├── tasks/
    │   │   └── layout.tsx
    │   ├── stores/
    │   │   ├── ProjectStore.ts
    │   │   ├── TaskStore.ts
    │   │   └── RootStore.ts
    │   ├── components/
    │   ├── lib/
    │   │   └── api-client.ts
    │   └── types/
    ├── package.json
    └── next.config.js
```

---

### Service B: Collaboration & Real-time Features (NestJS + DynamoDB + GraphQL)

```
┌─────────────────────────────────────────────────────────────┐
│                    Service B Architecture                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Frontend (Next.js + Zustand)                                │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Pages:                                                 │ │
│  │  • /activity - Real-time activity feed                  │ │
│  │  • /files - File management                             │ │
│  │  • /notifications - User notifications                  │ │
│  │  • /chat - Team chat                                    │ │
│  │                                                          │ │
│  │  Zustand Stores:                                         │ │
│  │  • useActivityStore()                                    │ │
│  │  • useNotificationStore()                                │ │
│  │  • useFileStore()                                        │ │
│  │  • useAuthStore()                                        │ │
│  │                                                          │ │
│  │  GraphQL Client (Apollo/urql):                           │ │
│  │  • Queries, Mutations, Subscriptions                     │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                   │
│                           │ GraphQL API                       │
│                           ▼                                   │
│  Backend (NestJS on Lambda)                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  GraphQL Schema:                                        │ │
│  │                                                          │ │
│  │  type Query {                                            │ │
│  │    activities(limit: Int): [Activity]                   │ │
│  │    notifications: [Notification]                        │ │
│  │    fileMetadata(id: ID!): FileMetadata                  │ │
│  │  }                                                       │ │
│  │                                                          │ │
│  │  type Mutation {                                         │ │
│  │    createComment(input: CommentInput!): Comment         │ │
│  │    uploadFile(input: FileInput!): FileMetadata          │ │
│  │    markNotificationRead(id: ID!): Notification          │ │
│  │  }                                                       │ │
│  │                                                          │ │
│  │  Modules:                                                │ │
│  │  • ActivityModule                                        │ │
│  │  • NotificationModule                                    │ │
│  │  • FileModule                                            │ │
│  │  • AuthModule (Cognito integration)                      │ │
│  │                                                          │ │
│  │  Features:                                               │ │
│  │  • GraphQL Code-First approach                           │ │
│  │  • Dependency Injection                                  │ │
│  │  • Guards & Interceptors                                 │ │
│  │  • Event-driven architecture                             │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                   │
│                           ▼                                   │
│  Database (DynamoDB)                                         │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Tables:                                                │ │
│  │                                                          │ │
│  │  activities                                              │ │
│  │  PK: userId#timestamp                                   │ │
│  │  SK: activityId                                          │ │
│  │  GSI: projectId-timestamp-index                         │ │
│  │                                                          │ │
│  │  notifications                                           │ │
│  │  PK: userId                                              │ │
│  │  SK: timestamp                                           │ │
│  │  Attributes: type, read, message, link                  │ │
│  │                                                          │ │
│  │  file_metadata                                           │ │
│  │  PK: fileId                                              │ │
│  │  Attributes: name, s3Key, size, uploadedBy, projectId   │ │
│  │  GSI: projectId-index                                   │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

**Project Structure:**
```
service-b/
├── backend/
│   ├── src/
│   │   ├── activity/
│   │   │   ├── activity.module.ts
│   │   │   ├── activity.resolver.ts
│   │   │   ├── activity.service.ts
│   │   │   └── entities/activity.entity.ts
│   │   ├── notifications/
│   │   │   ├── notifications.module.ts
│   │   │   ├── notifications.resolver.ts
│   │   │   └── notifications.service.ts
│   │   ├── files/
│   │   │   ├── files.module.ts
│   │   │   ├── files.resolver.ts
│   │   │   └── files.service.ts
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.guard.ts
│   │   │   └── cognito.strategy.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   └── lambda.ts
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── activity/
    │   │   ├── files/
    │   │   ├── notifications/
    │   │   └── layout.tsx
    │   ├── stores/
    │   │   ├── activityStore.ts
    │   │   ├── notificationStore.ts
    │   │   └── fileStore.ts
    │   ├── graphql/
    │   │   ├── queries.ts
    │   │   ├── mutations.ts
    │   │   └── client.ts
    │   └── components/
    └── package.json
```

---

## Authentication Flow with Cognito

```
┌──────────┐         ┌──────────┐         ┌──────────┐
│  User    │         │ Cognito  │         │ Backend  │
│ Browser  │         │ User Pool│         │ Services │
└────┬─────┘         └────┬─────┘         └────┬─────┘
     │                    │                     │
     │  1. Sign Up        │                     │
     ├───────────────────>│                     │
     │                    │                     │
     │  2. Send           │                     │
     │     Confirmation   │                     │
     │<───────────────────┤                     │
     │  (Email via SES)   │                     │
     │                    │                     │
     │  3. Confirm Email  │                     │
     ├───────────────────>│                     │
     │                    │                     │
     │  4. Sign In        │                     │
     ├───────────────────>│                     │
     │                    │                     │
     │  5. JWT Tokens     │                     │
     │  (ID, Access,      │                     │
     │   Refresh)         │                     │
     │<───────────────────┤                     │
     │                    │                     │
     │  6. API Request    │                     │
     │    + JWT Token     │                     │
     ├────────────────────┼────────────────────>│
     │                    │                     │
     │                    │  7. Validate Token  │
     │                    │<────────────────────┤
     │                    │                     │
     │                    │  8. Token Valid     │
     │                    ├────────────────────>│
     │                    │                     │
     │  9. Response       │                     │
     │<────────────────────┼─────────────────────┤
     │                    │                     │
```

---

## Implementation Roadmap

### Phase 1: Infrastructure Foundation (Week 1-2)

```
Infrastructure Setup
├── AWS CDK Project Bootstrap
│   ├── Initialize CDK project
│   ├── Define VPC, subnets, security groups
│   └── Set up IAM roles and policies
│
├── Cognito User Pool
│   ├── Create user pool
│   ├── Configure email verification
│   ├── Set up SES for email delivery
│   └── Create app clients for both services
│
├── Database Setup
│   ├── RDS PostgreSQL instance (Multi-AZ)
│   └── DynamoDB tables with indexes
│
├── S3 Buckets
│   ├── File storage bucket
│   ├── Static assets bucket
│   └── CloudFront distribution
│
└── Load Balancer
    ├── Application Load Balancer
    ├── Target groups for both services
    └── SSL certificates (ACM)
```

**CDK Stack Structure:**
```
cdk/
├── lib/
│   ├── network-stack.ts          # VPC, subnets
│   ├── auth-stack.ts              # Cognito, SES
│   ├── database-stack.ts          # RDS, DynamoDB
│   ├── storage-stack.ts           # S3, CloudFront
│   ├── compute-stack.ts           # Lambda, ALB
│   ├── monitoring-stack.ts        # CloudWatch, Grafana
│   └── main-stack.ts              # Orchestrates all stacks
├── bin/
│   └── app.ts
└── cdk.json
```

---

### Phase 2: Service A - Python FastAPI (Week 3-4)

```
Service A Development
├── Backend Setup
│   ├── FastAPI project structure
│   ├── SQLAlchemy models
│   ├── Alembic migrations
│   ├── Pydantic schemas
│   ├── API endpoints (CRUD)
│   ├── Cognito JWT middleware
│   └── Lambda handler wrapper
│
├── Frontend Setup
│   ├── Next.js project (App Router)
│   ├── MobX store configuration
│   ├── API client layer
│   ├── Authentication flow
│   └── Core UI components
│
└── Features
    ├── Project management
    ├── Task board (Kanban)
    ├── User management
    └── Basic reporting
```

---

### Phase 3: Service B - NestJS + GraphQL (Week 5-6)

```
Service B Development
├── Backend Setup
│   ├── NestJS project structure
│   ├── GraphQL schema (Code-First)
│   ├── DynamoDB integration
│   ├── Resolvers & Services
│   ├── Guards & Middleware
│   └── Lambda handler wrapper
│
├── Frontend Setup
│   ├── Next.js project
│   ├── Zustand stores
│   ├── GraphQL client (Apollo)
│   ├── Real-time subscriptions
│   └── UI components
│
└── Features
    ├── Activity feed
    ├── Notifications system
    ├── File upload/management
    └── Comments & collaboration
```

---

### Phase 4: Monitoring & Observability (Week 7)

```
Monitoring Setup
├── CloudWatch
│   ├── Lambda metrics & logs
│   ├── RDS performance insights
│   ├── DynamoDB metrics
│   ├── ALB metrics
│   └── Custom dashboards
│
├── Sentry Integration
│   ├── Backend error tracking
│   ├── Frontend error tracking
│   ├── Performance monitoring
│   └── Release tracking
│
└── Grafana
    ├── CloudWatch data source
    ├── Custom dashboards
    │   ├── Application metrics
    │   ├── Infrastructure health
    │   ├── Business KPIs
    │   └── Error rates & latency
    └── Alerting rules
```

**Monitoring Stack:**
```
monitoring/
├── cloudwatch/
│   ├── dashboards/
│   │   ├── service-a-dashboard.json
│   │   ├── service-b-dashboard.json
│   │   └── infrastructure-dashboard.json
│   └── alarms/
│       ├── lambda-errors.yaml
│       ├── database-performance.yaml
│       └── load-balancer-health.yaml
│
├── grafana/
│   ├── dashboards/
│   │   ├── application-overview.json
│   │   ├── user-activity.json
│   │   └── cost-analysis.json
│   └── provisioning/
│
└── sentry/
    └── sentry.properties
```

---

### Phase 5: Email & Notifications (Week 8)

```
Email System
├── SES Configuration
│   ├── Domain verification
│   ├── Email templates
│   │   ├── welcome-email.html
│   │   ├── verification-email.html
│   │   ├── password-reset.html
│   │   └── notification-digest.html
│   └── SNS topics for events
│
└── Lambda Triggers
    ├── Post-registration trigger
    ├── Task assignment notification
    ├── Comment notification
    └── Daily digest
```

**Email Flow:**
```
User Registration
     │
     ▼
Cognito Post-Confirmation Trigger
     │
     ▼
Lambda Function
     │
     ├──> Query user data
     ├──> Format email template
     └──> Send via SES
          │
          ▼
     Welcome Email Delivered
```

---

## Technology Stack Summary

| Layer | Service A | Service B | Shared |
|-------|-----------|-----------|--------|
| **Frontend** | Next.js 14+ with MobX | Next.js 14+ with Zustand | React 18, TypeScript |
| **Backend** | FastAPI (Python 3.11+) | NestJS (Node 20+) | Cognito Auth, Lambda |
| **Database** | PostgreSQL (RDS) | DynamoDB | - |
| **API Style** | REST | GraphQL | - |
| **ORM/ODM** | SQLAlchemy + Alembic | DynamoDB DocumentClient | - |
| **Validation** | Pydantic | class-validator | - |
| **IaC** | AWS CDK (TypeScript) | AWS CDK (TypeScript) | CloudFormation |
| **Storage** | S3 (shared) | S3 (shared) | CloudFront CDN |
| **Monitoring** | CloudWatch, Sentry, Grafana | CloudWatch, Sentry, Grafana | - |
| **Email** | AWS SES | AWS SES | SNS for events |

---

## Key CDK Constructs Example

```typescript
// lib/auth-stack.ts
export class AuthStack extends Stack {
  public readonly userPool: cognito.UserPool;

  constructor(scope: Construct, id: string, props: StackProps) {
    super(scope, id, props);

    // Cognito User Pool
    this.userPool = new cognito.UserPool(this, 'TaskFlowUserPool', {
      selfSignUpEnabled: true,
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: false },
        givenName: { required: true, mutable: true },
        familyName: { required: true, mutable: true },
      },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
      },
      email: cognito.UserPoolEmail.withSES({
        fromEmail: 'noreply@taskflow.com',
        fromName: 'TaskFlow',
        sesRegion: 'us-east-1',
      }),
      lambdaTriggers: {
        postConfirmation: new lambda.Function(this, 'PostConfirmation', {
          runtime: lambda.Runtime.NODEJS_20_X,
          handler: 'index.handler',
          code: lambda.Code.fromAsset('lambda/post-confirmation'),
        }),
      },
    });

    // App Clients
    this.userPool.addClient('ServiceAClient', {
      authFlows: { userPassword: true, userSrp: true },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.EMAIL, cognito.OAuthScope.OPENID],
      },
    });
  }
}
```

---

## Cost Estimation (Monthly, Development/Small Scale)

- **Lambda**: ~$20-50 (1M requests)
- **RDS PostgreSQL** (db.t3.small): ~$30
- **DynamoDB**: ~$5-15 (On-demand)
- **S3 + CloudFront**: ~$5-20
- **ALB**: ~$20
- **Cognito**: Free tier (50k MAU)
- **SES**: $0.10 per 1k emails
- **CloudWatch**: ~$10
- **Sentry**: Free tier or ~$26/month
- **Grafana Cloud**: Free tier or ~$49/month

**Total: ~$150-250/month** for development/staging
