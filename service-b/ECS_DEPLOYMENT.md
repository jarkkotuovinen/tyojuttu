# Service B - ECS Fargate Deployment Guide

Service B (Collaboration & Real-time Features) runs on **AWS ECS Fargate** as a containerized NestJS application, while Service A continues to run on Lambda.

## Architecture

```
User → ALB → ├─ Service A (Lambda) - /api/projects, /api/tasks
             └─ Service B (ECS Fargate) - /graphql, /api/activities
```

## Why ECS for Service B?

- **No cold starts** - Containers stay warm for real-time features
- **WebSocket support** - Better for GraphQL subscriptions
- **Consistent performance** - ~200ms latency vs Lambda's 1-2s cold start
- **Cost-effective at scale** - $35/month vs Lambda at high traffic
- **Full container control** - Custom runtime, debugging tools

## Infrastructure Components

### ECS Resources

- **ECS Cluster**: Logical grouping of services
- **Fargate Service**: Manages container instances
- **Task Definition**: Container configuration (CPU, memory, env vars)
- **ECR Repository**: Docker image storage
- **Auto Scaling**: Scale 1-10 tasks based on CPU/memory/requests

### Networking

- **ALB Target Group**: Routes traffic to ECS tasks (IP targets on port 4000)
- **Security Group**: Allows traffic from ALB to containers
- **VPC Private Subnets**: Containers run in private subnets with NAT

### Monitoring

- **CloudWatch Logs**: Container stdout/stderr
- **Container Insights**: CPU, memory, network metrics (prod only)
- **Health Checks**: HTTP GET /health every 30s

## Local Development

### Using Docker Compose

```bash
cd service-b

# Start all services (backend + DynamoDB Local + frontend)
docker-compose up

# Start only backend
docker-compose up service-b-backend

# View logs
docker-compose logs -f service-b-backend

# Rebuild after code changes
docker-compose up --build

# Stop all services
docker-compose down
```

**Access points**:

- Backend API: http://localhost:4000/graphql
- DynamoDB Admin: http://localhost:8001
- Frontend: http://localhost:3001

### Build Docker Image Locally

```bash
cd service-b/backend

# Build
docker build -t taskflow-service-b:latest .

# Run locally
docker run -p 4000:4000 \
  -e NODE_ENV=development \
  -e AWS_REGION=us-east-1 \
  taskflow-service-b:latest

# Test
curl http://localhost:4000/health
```

## AWS Deployment

### Prerequisites

1. **Deploy Infrastructure** (one-time):

```bash
cd cdk

# Deploy in order
npx cdk deploy TaskFlowNetworkStack-staging
npx cdk deploy TaskFlowDatabaseStack-staging
npx cdk deploy TaskFlowAuthStack-staging
npx cdk deploy TaskFlowStorageStack-staging
npx cdk deploy TaskFlowEcsStack-staging
npx cdk deploy TaskFlowHybridComputeStack-staging
```

2. **Note the ECR Repository URI** from outputs

### Deploy Service B

#### Option 1: Automated Script (Recommended)

```bash
# Deploy to staging
./scripts/deploy-service-b.sh staging us-east-1

# Deploy to production
./scripts/deploy-service-b.sh prod us-east-1
```

The script will:

1. Build Docker image
2. Tag with latest and git commit SHA
3. Login to ECR
4. Push image to ECR
5. Force new ECS deployment
6. Wait for deployment to complete

#### Option 2: Manual Deployment

```bash
# Get AWS account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REGION=us-east-1
ENV=staging

# ECR repository URI
ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/${ENV}-taskflow-service-b"

# Build and tag
cd service-b/backend
docker build -t ${ENV}-taskflow-service-b:latest .
docker tag ${ENV}-taskflow-service-b:latest ${ECR_URI}:latest

# Login to ECR
aws ecr get-login-password --region ${REGION} | \
  docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com

# Push to ECR
docker push ${ECR_URI}:latest

# Update ECS service
aws ecs update-service \
  --cluster ${ENV}-taskflow-cluster \
  --service ${ENV}-taskflow-service-b \
  --force-new-deployment \
  --region ${REGION}

# Check deployment status
aws ecs describe-services \
  --cluster ${ENV}-taskflow-cluster \
  --services ${ENV}-taskflow-service-b \
  --region ${REGION}
```

### CI/CD Integration

Update `.github/workflows/service-b.yml` to build and deploy Docker image:

```yaml
deploy-staging:
  - name: Build and push Docker image
    working-directory: service-b/backend
    run: |
      docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG .
      docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG

  - name: Update ECS service
    run: |
      aws ecs update-service \
        --cluster staging-taskflow-cluster \
        --service staging-taskflow-service-b \
        --force-new-deployment
```

## Configuration

### Environment Variables

Set in ECS Task Definition (managed by CDK):

```typescript
environment: {
  NODE_ENV: 'production',
  PORT: '4000',
  ENVIRONMENT: props.environmentName,
  USER_POOL_ID: props.userPool.userPoolId,
  ACTIVITIES_TABLE: props.activitiesTable.tableName,
  NOTIFICATIONS_TABLE: props.notificationsTable.tableName,
  FILE_METADATA_TABLE: props.fileMetadataTable.tableName,
  FILES_BUCKET: props.filesBucket.bucketName,
  AWS_REGION: this.region,
}
```

### Resource Limits

**Staging**:

- CPU: 0.5 vCPU (512 units)
- Memory: 1 GB
- Tasks: 1-3 (auto-scaling)
- Capacity: Fargate Spot (cheaper)

**Production**:

- CPU: 0.5 vCPU (512 units)
- Memory: 1 GB
- Tasks: 2-10 (auto-scaling, multi-AZ)
- Capacity: Fargate (on-demand)

### Auto Scaling

Triggers:

- CPU > 70%: Scale out
- Memory > 80%: Scale out
- Requests > 1000/target: Scale out
- Cooldown: 60 seconds

## Monitoring & Debugging

### CloudWatch Logs

```bash
# View logs
aws logs tail /ecs/staging/taskflow-service-b --follow

# Filter errors
aws logs filter-log-events \
  --log-group-name /ecs/staging/taskflow-service-b \
  --filter-pattern "ERROR"
```

### ECS Exec (SSH into container)

```bash
# Enable execute command (already enabled in CDK)
aws ecs execute-command \
  --cluster staging-taskflow-cluster \
  --task <task-id> \
  --container service-b \
  --interactive \
  --command "/bin/sh"
```

### Metrics

View in CloudWatch or via CLI:

```bash
# CPU utilization
aws cloudwatch get-metric-statistics \
  --namespace AWS/ECS \
  --metric-name CPUUtilization \
  --dimensions Name=ClusterName,Value=staging-taskflow-cluster \
  --start-time 2026-04-29T00:00:00Z \
  --end-time 2026-04-29T23:59:59Z \
  --period 300 \
  --statistics Average
```

## Troubleshooting

### Container Not Starting

1. **Check task logs**:

   ```bash
   aws ecs describe-tasks \
     --cluster staging-taskflow-cluster \
     --tasks <task-arn>
   ```

2. **Common issues**:
   - Health check failing: Check `/health` endpoint responds 200
   - Insufficient resources: Increase CPU/memory in task definition
   - Image pull error: Verify ECR permissions

### High Memory Usage

1. Check for memory leaks in application
2. Increase memory limit in task definition
3. Enable auto-scaling on memory utilization

### Slow Response Times

1. Check if scaling is triggered
2. Review database query performance
3. Enable CloudWatch Container Insights for detailed metrics

## Cost Optimization

### Staging

- Use **Fargate Spot** (70% cheaper)
- Scale to zero during off-hours (not implemented, but possible)
- Single task, scale only on high load

### Production

- Use **Fargate** for reliability
- Right-size CPU/memory after monitoring
- Multi-AZ with minimum 2 tasks

### Estimated Costs

| Configuration                   | Monthly Cost |
| ------------------------------- | ------------ |
| Staging (1 task, Spot)          | ~$10-15      |
| Production (2 tasks, on-demand) | ~$35-40      |
| Production (10 tasks peak)      | ~$150-175    |

## Rollback

### Rollback to Previous Image

```bash
# List recent images
aws ecr describe-images \
  --repository-name staging-taskflow-service-b \
  --query 'sort_by(imageDetails,& imagePushedAt)[-5:]'

# Deploy specific tag
aws ecs update-service \
  --cluster staging-taskflow-cluster \
  --service staging-taskflow-service-b \
  --task-definition staging-taskflow-service-b:<revision>
```

### Rollback via CDK

```bash
# Deploy previous CDK version
git checkout <previous-commit>
cd cdk
npx cdk deploy TaskFlowEcsStack-staging
```

## Security

### Best Practices Implemented

✅ Multi-stage Docker build (smaller image)  
✅ Non-root user in container  
✅ Image scanning on push (ECR)  
✅ Private subnets with NAT gateway  
✅ IAM roles for task permissions (not keys)  
✅ Secrets in AWS Secrets Manager (not env vars)  
✅ Security groups restrict traffic to ALB only  
✅ Health checks enabled

## Next Steps

1. **Add GraphQL Subscriptions** for real-time updates
2. **Configure CloudFront** for CDN caching
3. **Set up custom domain** with Route 53 + ACM certificate
4. **Enable HTTPS** on ALB with SSL certificate
5. **Add application-level caching** (Redis/ElastiCache)

---

**Need Help?**

- Check CloudWatch Logs: `/ecs/staging/taskflow-service-b`
- Review ECS console for task status
- Test health endpoint: `curl http://<alb-dns>/health`
