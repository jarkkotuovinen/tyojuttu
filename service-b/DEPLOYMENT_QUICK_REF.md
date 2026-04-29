# Service B Deployment - Quick Reference

## 🚀 Quick Start (Local Development)

```bash
# Option 1: Docker Compose (recommended)
cd service-b
docker-compose up

# Option 2: Direct npm
cd service-b/backend
npm install
npm run start:dev
```

Access at: http://localhost:4000/graphql

## 📦 Deployment Options

### **AWS ECS Fargate** (Containers - Default)

**Deploy:**

```bash
./scripts/deploy-service-b.sh staging
```

**Pros:**

- No cold starts (~200ms)
- Better for WebSockets/subscriptions
- Consistent performance
- Full container control

**Cons:**

- Always running ($35/month minimum)
- Need to manage Docker images

**Best for:** Real-time features, predictable latency

---

### **AWS Lambda** (Serverless - Alternative)

To switch back to Lambda, use the original `compute-stack.ts` instead of `hybrid-compute-stack.ts`.

**Pros:**

- Pay per request ($0 when idle)
- Zero infrastructure management
- Auto-scales instantly

**Cons:**

- Cold starts (1-2s first request)
- 30s timeout limit
- No WebSocket support

**Best for:** Low traffic, cost optimization

---

## Cost Comparison

| Traffic      | Lambda   | ECS Fargate | Winner  |
| ------------ | -------- | ----------- | ------- |
| None         | $0       | $35/mo      | Lambda  |
| 1k req/day   | $2/mo    | $35/mo      | Lambda  |
| 100k req/day | $15/mo   | $35/mo      | Lambda  |
| 1M req/day   | $60/mo   | $35/mo      | **ECS** |
| Always-on    | $100+/mo | $35/mo      | **ECS** |

## Architecture

```
┌─────────────────┐
│   Application   │
│  Load Balancer  │
└────────┬────────┘
         │
    ┌────┴─────┐
    │          │
┌───▼───┐  ┌───▼───────┐
│Service│  │ Service B │
│   A   │  │  (ECS)    │
│(Lambda│  │ NestJS    │
│       │  │ GraphQL   │
└───────┘  └───────────┘
```

## Environment URLs

After deployment, get URLs from CDK outputs:

```bash
# Staging
GraphQL: http://staging-taskflow-alb-xxx.us-east-1.elb.amazonaws.com/graphql
Health: http://staging-taskflow-alb-xxx.us-east-1.elb.amazonaws.com/health

# Production
GraphQL: http://prod-taskflow-alb-xxx.us-east-1.elb.amazonaws.com/graphql
```

## Common Commands

```bash
# Local development
docker-compose up service-b-backend
docker-compose logs -f service-b-backend

# Build image
cd service-b/backend
docker build -t service-b:latest .

# Deploy to AWS
./scripts/deploy-service-b.sh staging

# View logs
aws logs tail /ecs/staging/taskflow-service-b --follow

# Scale tasks manually
aws ecs update-service \
  --cluster staging-taskflow-cluster \
  --service staging-taskflow-service-b \
  --desired-count 3

# Rollback
aws ecs update-service \
  --cluster staging-taskflow-cluster \
  --service staging-taskflow-service-b \
  --force-new-deployment
```

## Monitoring

- **CloudWatch Logs**: `/ecs/staging/taskflow-service-b`
- **ECS Console**: View tasks, deployments, scaling
- **ALB Target Health**: Check if containers are healthy

## Troubleshooting

| Issue                 | Solution                                    |
| --------------------- | ------------------------------------------- |
| Container won't start | Check CloudWatch logs for errors            |
| Health check failing  | Verify `/health` endpoint works locally     |
| Image push failed     | Run `aws ecr get-login-password` again      |
| Deployment stuck      | Check task definition errors in ECS console |
| High costs            | Enable Fargate Spot for staging             |

## Documentation

- [Full ECS Deployment Guide](ECS_DEPLOYMENT.md)
- [CI/CD Pipeline](../CI_CD_GUIDE.md)
- [CDK Infrastructure](../cdk/README.md)

## Support

- CloudWatch Logs: `aws logs tail /ecs/staging/taskflow-service-b --follow`
- ECS Console: https://console.aws.amazon.com/ecs/
- Health Check: `curl http://<alb-dns>/health`
