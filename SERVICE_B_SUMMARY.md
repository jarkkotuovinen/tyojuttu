# Service B - TaskFlow Collaboration & Real-time Features

## Overview

Service B provides collaboration and real-time features including activity feeds, notifications, and file metadata management. Built with NestJS backend (GraphQL API) and Next.js frontend with Zustand state management.

## Backend (NestJS + GraphQL)

### Technology Stack
- **Framework**: NestJS 10.3
- **API**: GraphQL with Apollo Server
- **Database**: DynamoDB (3 tables)
- **Authentication**: AWS Cognito (JWT)
- **Lambda**: @vendia/serverless-express
- **Monitoring**: Sentry

### Project Structure

```
service-b/backend/
├── src/
│   ├── config/
│   │   └── configuration.ts       # App configuration
│   ├── auth/
│   │   ├── auth.guard.ts          # Cognito JWT guard
│   │   └── current-user.decorator.ts
│   ├── common/
│   │   └── dynamodb.service.ts    # DynamoDB wrapper
│   ├── activity/
│   │   ├── entities/
│   │   │   └── activity.entity.ts
│   │   ├── dto/
│   │   │   └── create-activity.input.ts
│   │   ├── activity.service.ts
│   │   ├── activity.resolver.ts
│   │   └── activity.module.ts
│   ├── notifications/
│   │   ├── entities/
│   │   │   └── notification.entity.ts
│   │   ├── dto/
│   │   │   └── create-notification.input.ts
│   │   ├── notifications.service.ts
│   │   ├── notifications.resolver.ts
│   │   └── notifications.module.ts
│   ├── files/
│   │   ├── entities/
│   │   │   └── file-metadata.entity.ts
│   │   ├── dto/
│   │   │   └── upload-file.input.ts
│   │   ├── files.service.ts
│   │   ├── files.resolver.ts
│   │   └── files.module.ts
│   ├── app.module.ts
│   └── main.ts
├── lambda.ts                      # Lambda handler
├── package.json
├── nest-cli.json
├── tsconfig.json
└── .env.example
```

### GraphQL Schema

#### Activity Module

**Type:**
```graphql
type Activity {
  activityId: ID!
  userId: String!
  timestamp: String!
  activityType: String!      # task_created, task_updated, comment_added
  projectId: String!
  taskId: String
  description: String
  metadata: String           # JSON string
  createdAt: String!
}
```

**Queries:**
```graphql
activities(limit: Int): [Activity!]!
activitiesByProject(projectId: String!, limit: Int): [Activity!]!
activitiesByType(activityType: String!, limit: Int): [Activity!]!
```

**Mutations:**
```graphql
createActivity(input: CreateActivityInput!): Activity!
deleteActivity(activityId: String!): Boolean!
```

#### Notifications Module

**Type:**
```graphql
type Notification {
  notificationId: ID!
  userId: String!
  type: String!              # task_assigned, comment_mention, deadline_reminder
  message: String!
  link: String
  read: Boolean!
  timestamp: String!
  createdAt: String!
}
```

**Queries:**
```graphql
notifications(limit: Int): [Notification!]!
unreadNotifications: [Notification!]!
```

**Mutations:**
```graphql
createNotification(input: CreateNotificationInput!): Notification!
markNotificationAsRead(notificationId: String!): Notification!
markAllNotificationsAsRead: Boolean!
deleteNotification(notificationId: String!): Boolean!
```

#### Files Module

**Type:**
```graphql
type FileMetadata {
  fileId: ID!
  name: String!
  s3Key: String!
  size: Int!
  mimeType: String!
  projectId: String!
  uploadedBy: String!
  uploadedAt: String!
  description: String
}
```

**Queries:**
```graphql
fileMetadata(fileId: String!): FileMetadata
filesByProject(projectId: String!): [FileMetadata!]!
myFiles: [FileMetadata!]!
```

**Mutations:**
```graphql
uploadFile(input: UploadFileInput!): FileMetadata!
deleteFile(fileId: String!): Boolean!
```

### DynamoDB Tables

#### 1. **Activities Table**
```
PK: userId#timestamp (composite for sorting)
SK: activityId
Attributes:
  - activityType
  - projectId
  - taskId
  - description
  - metadata
  - createdAt

GSI: projectId-timestamp-index
GSI: activityType-timestamp-index
```

#### 2. **Notifications Table**
```
PK: userId
SK: notificationId
Attributes:
  - type
  - message
  - link
  - read
  - timestamp
  - createdAt

GSI: userId-read-index
TTL: enabled for automatic cleanup
```

#### 3. **File Metadata Table**
```
PK: fileId
Attributes:
  - name
  - s3Key
  - size
  - mimeType
  - projectId
  - uploadedBy
  - uploadedAt
  - description

GSI: projectId-uploadedAt-index
GSI: uploadedBy-uploadedAt-index
```

### Authentication

**Cognito JWT Guard:**
- Verifies access tokens using `aws-jwt-verify`
- Extracts user info (userId, username, groups)
- Applied via `@UseGuards(AuthGuard)` decorator
- User injected via `@CurrentUser()` decorator

### Features

✅ **GraphQL API** with code-first approach
✅ **DynamoDB Integration** with wrapper service
✅ **JWT Authentication** with Cognito
✅ **Activity Tracking** with multiple query options
✅ **Notification System** with read/unread status
✅ **File Metadata Management**
✅ **Lambda Integration** via serverless-express
✅ **Error Handling** with Sentry
✅ **CORS Configuration**
✅ **Health Check** endpoint
✅ **GraphQL Playground** (dev mode)

---

## Frontend (Next.js + Zustand)

### Technology Stack
- **Framework**: Next.js 14.1 (App Router)
- **State Management**: Zustand 4.4
- **GraphQL Client**: Apollo Client 3.8
- **Authentication**: AWS Amplify Auth
- **Styling**: Tailwind CSS
- **Type Safety**: TypeScript

### Project Structure

```
service-b/frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout with Apollo Provider
│   │   ├── page.tsx               # Home page
│   │   └── globals.css            # Global styles
│   ├── stores/
│   │   ├── useAuthStore.ts        # Authentication
│   │   ├── useActivityStore.ts    # Activity feed
│   │   └── useNotificationStore.ts# Notifications
│   ├── lib/
│   │   └── apollo-client.ts       # Apollo client setup
│   ├── components/                # React components
│   └── types/                     # TypeScript types
├── package.json
├── tsconfig.json
├── next.config.js
└── tailwind.config.ts
```

### Zustand Stores

#### 1. **useAuthStore**
```typescript
interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  accessToken: string | null
  checkAuth: () => Promise<void>
  login: (username, password) => Promise<Result>
  logout: () => Promise<void>
  getAuthHeaders: () => Record<string, string>
}
```

Features:
- AWS Amplify integration
- Token storage in localStorage
- Automatic token injection for Apollo

#### 2. **useActivityStore**
```typescript
interface ActivityState {
  activities: Activity[]
  isLoading: boolean
  error: string | null
  fetchActivities: (limit?) => Promise<void>
  fetchActivitiesByProject: (projectId, limit?) => Promise<void>
  createActivity: (input) => Promise<void>
}
```

GraphQL Queries:
- `GET_ACTIVITIES`
- `GET_ACTIVITIES_BY_PROJECT`
- `CREATE_ACTIVITY`

#### 3. **useNotificationStore**
```typescript
interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  isLoading: boolean
  error: string | null
  fetchNotifications: (limit?) => Promise<void>
  fetchUnreadNotifications: () => Promise<void>
  markAsRead: (id) => Promise<void>
  markAllAsRead: () => Promise<void>
}
```

GraphQL Queries:
- `GET_NOTIFICATIONS`
- `GET_UNREAD_NOTIFICATIONS`
- `MARK_AS_READ`
- `MARK_ALL_AS_READ`

### Apollo Client Setup

```typescript
- HttpLink to GraphQL endpoint
- Auth link with Bearer token from localStorage
- InMemoryCache for caching
- cache-and-network fetch policy
```

### Features

✅ **Zustand State Management** with simple API
✅ **Apollo GraphQL Client** with auth integration
✅ **AWS Cognito Authentication** via Amplify
✅ **TypeScript** for type safety
✅ **Tailwind CSS** for styling
✅ **Next.js App Router** for modern routing
✅ **Automatic Token Management**
✅ **Error Handling**
✅ **Responsive Design** ready

---

## Development Setup

### Backend

```bash
cd service-b/backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run development server
npm run start:dev
```

GraphQL Playground will be available at: http://localhost:3000/graphql

### Frontend

```bash
cd service-b/frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your configuration

# Run development server
npm run dev
```

Frontend will run on: http://localhost:3001

### Environment Variables

#### Backend (.env)
```
ENVIRONMENT=dev
PORT=3000
AWS_REGION=us-east-1
USER_POOL_ID=your_cognito_user_pool_id
ACTIVITIES_TABLE=dev-taskflow-activities
NOTIFICATIONS_TABLE=dev-taskflow-notifications
FILE_METADATA_TABLE=dev-taskflow-file-metadata
FILES_BUCKET=your_s3_bucket
SENTRY_DSN=your_sentry_dsn (optional)
```

#### Frontend (.env.local)
```
NEXT_PUBLIC_GRAPHQL_URL=http://localhost:3000/graphql
NEXT_PUBLIC_USER_POOL_ID=your_cognito_user_pool_id
NEXT_PUBLIC_USER_POOL_CLIENT_ID=your_cognito_client_id
NEXT_PUBLIC_AWS_REGION=us-east-1
```

---

## Deployment

### Backend to Lambda

The backend is Lambda-ready using serverless-express:

```typescript
// lambda.ts
export const handler = async (event, context) => {
  const server = await bootstrapServer();
  return server(event, context);
};
```

CDK will bundle and deploy:
```bash
cdk deploy TaskFlowComputeStack-dev
```

### Frontend

Build and deploy:
```bash
cd service-b/frontend
npm run build
aws s3 sync out/ s3://your-static-bucket/
```

---

## GraphQL Examples

### Query Activities
```graphql
query {
  activities(limit: 10) {
    activityId
    activityType
    description
    timestamp
  }
}
```

### Create Notification
```graphql
mutation {
  createNotification(input: {
    type: "task_assigned"
    message: "You've been assigned to Task #123"
    link: "/tasks/123"
  }) {
    notificationId
    message
  }
}
```

### Get Unread Notifications
```graphql
query {
  unreadNotifications {
    notificationId
    type
    message
    timestamp
  }
}
```

### Upload File Metadata
```graphql
mutation {
  uploadFile(input: {
    name: "document.pdf"
    s3Key: "files/abc123.pdf"
    size: 102400
    mimeType: "application/pdf"
    projectId: "1"
    description: "Project requirements"
  }) {
    fileId
    name
    uploadedAt
  }
}
```

---

## Testing

### Backend Tests
```bash
cd service-b/backend
npm run test
npm run test:e2e
```

### Frontend Tests
```bash
cd service-b/frontend
npm run test
```

---

## Next Steps

1. ✅ Backend GraphQL API complete
2. ✅ Frontend structure complete
3. ⏳ Add remaining frontend pages:
   - `/activity` - Activity feed
   - `/notifications` - Notifications center
   - `/files` - File browser
4. ⏳ Add frontend components:
   - ActivityFeed
   - NotificationBell
   - FileUploader
   - FileList
5. ⏳ Real-time subscriptions (GraphQL subscriptions)
6. ⏳ File upload to S3 (presigned URLs)
7. ⏳ Integration tests
8. ⏳ E2E tests

---

## Files Created

### Backend (27 files)
- Config: configuration.ts
- Auth: auth.guard.ts, current-user.decorator.ts
- Common: dynamodb.service.ts
- Activity: entity, dto, service, resolver, module (5 files)
- Notifications: entity, dto, service, resolver, module (5 files)
- Files: entity, dto, service, resolver, module (5 files)
- Core: app.module.ts, main.ts, lambda.ts
- Config: package.json, nest-cli.json, tsconfig.json, .env.example

### Frontend (10 files)
- Stores: useAuthStore.ts, useActivityStore.ts, useNotificationStore.ts
- Lib: apollo-client.ts
- App: layout.tsx, page.tsx, globals.css
- Config: package.json, tsconfig.json, next.config.js

**Total: 37 files**

---

## Architecture Benefits

1. **GraphQL**: Flexible querying, type safety, single endpoint
2. **NestJS**: Modular architecture, dependency injection, decorators
3. **DynamoDB**: Serverless, auto-scaling, pay-per-use
4. **Zustand**: Simple state management, no boilerplate
5. **Apollo Client**: Caching, optimistic updates, dev tools
6. **TypeScript**: Full type safety across stack
7. **Lambda**: Serverless, auto-scaling, cost-effective
8. **Cognito**: Managed authentication, JWT tokens

---

## Integration with Service A

Service B complements Service A:
- **Service A**: Core business logic (projects, tasks, reports)
- **Service B**: Collaboration features (activities, notifications, files)

Both services:
- Share Cognito authentication
- Can communicate via internal API calls
- Store user data separately but reference same user IDs
- Deploy independently to Lambda
- Scale independently

---

## Support

For questions or issues:
- GraphQL Playground: `/graphql`
- Check CloudWatch logs
- Review Sentry for errors
- Check main ARCHITECTURE.md documentation
