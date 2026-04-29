# TaskFlow Deployment Guide

This guide walks you through deploying the TaskFlow infrastructure to AWS.

## Prerequisites

Before you begin, ensure you have:

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured
3. **Node.js 18+** and npm installed
4. **Docker** installed (for Lambda bundling)
5. **AWS CDK CLI** installed globally:
   ```bash
   npm install -g aws-cdk
   ```

## Step 1: Configure AWS Credentials

```bash
# Configure AWS CLI with your credentials
aws configure

# Verify configuration
aws sts get-caller-identity
```

You should see output showing your AWS account ID and ARN.

## Step 2: Install CDK Dependencies

```bash
cd cdk
npm install
```

## Step 3: Bootstrap CDK (First Time Only)

Bootstrap your AWS account and region for CDK:

```bash
cdk bootstrap aws://YOUR-ACCOUNT-ID/us-east-1
```

Replace `YOUR-ACCOUNT-ID` with your actual AWS account ID and adjust the region if needed.

## Step 4: Review and Synthesize

Generate CloudFormation templates to review what will be created:

```bash
npm run synth
```

This creates CloudFormation templates in the `cdk.out/` directory.

## Step 5: Deploy Infrastructure

### Option A: Deploy All Stacks at Once

```bash
# Development environment
cdk deploy --all --context environment=dev

# With email alerts
cdk deploy --all \
  --context environment=dev \
  --context alertEmail=your-email@example.com
```

### Option B: Deploy Stacks Individually

Deploy in order of dependencies:

```bash
# 1. Network infrastructure
cdk deploy TaskFlowNetworkStack-dev

# 2. Authentication
cdk deploy TaskFlowAuthStack-dev

# 3. Databases (depends on network)
cdk deploy TaskFlowDatabaseStack-dev

# 4. Storage
cdk deploy TaskFlowStorageStack-dev

# 5. Compute resources (depends on network, auth, database, storage)
cdk deploy TaskFlowComputeStack-dev

# 6. Monitoring (depends on compute)
cdk deploy TaskFlowMonitoringStack-dev
```

## Step 6: Verify Deployment

After deployment completes, verify the outputs:

```bash
# List stack outputs
aws cloudformation describe-stacks \
  --stack-name TaskFlowComputeStack-dev \
  --query 'Stacks[0].Outputs'
```

Key outputs to note:
- `LoadBalancerDns` - Your application endpoint
- `UserPoolId` - For authentication configuration
- `PostgresEndpoint` - Database endpoint
- `FilesBucketName` - S3 bucket for files

## Step 7: Post-Deployment Configuration

### 7.1 Verify Cognito User Pool

```bash
# Get User Pool ID from outputs
aws cognito-idp describe-user-pool \
  --user-pool-id <UserPoolId>
```

### 7.2 Subscribe to CloudWatch Alarms (if email provided)

Check your email for an SNS subscription confirmation and click the confirmation link.

### 7.3 Test Database Connection

The RDS PostgreSQL database is created with credentials stored in AWS Secrets Manager:

```bash
# Get the secret ARN from outputs
aws secretsmanager get-secret-value \
  --secret-id <PostgresSecretArn> \
  --query SecretString \
  --output text
```

### 7.4 Access CloudWatch Dashboard

Open the dashboard URL from the outputs to view metrics and alarms.

## Step 8: Deploy Application Code

### 8.1 Service A (Python FastAPI)

```bash
cd service-a/backend

# Install dependencies
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Package for Lambda
# (Will be automated in CI/CD)
```

### 8.2 Service B (Node.js NestJS)

```bash
cd service-b/backend

# Install dependencies
npm install

# Build the application
npm run build

# Package for Lambda
# (Will be automated in CI/CD)
```

## Environment-Specific Deployments

### Development

```bash
cdk deploy --all --context environment=dev
```

Characteristics:
- Single NAT Gateway
- db.t3.micro RDS
- Single-AZ RDS
- Destroy-friendly policies

### Staging

```bash
cdk deploy --all --context environment=staging
```

Characteristics:
- Similar to production but smaller resources
- Multi-AZ RDS
- Longer backup retention

### Production

```bash
cdk deploy --all --context environment=prod
```

Characteristics:
- Multiple NAT Gateways (HA)
- db.t3.small+ RDS
- Multi-AZ RDS
- Deletion protection
- 7-day backup retention

## Monitoring and Maintenance

### View CloudWatch Logs

```bash
# Service A logs
aws logs tail /aws/lambda/dev-taskflow-service-a --follow

# Service B logs
aws logs tail /aws/lambda/dev-taskflow-service-b --follow
```

### Check CloudWatch Alarms

```bash
aws cloudwatch describe-alarms \
  --alarm-name-prefix dev-
```

### View RDS Metrics

```bash
aws rds describe-db-instances \
  --db-instance-identifier dev-taskflow-postgres
```

## Updating Infrastructure

When you make changes to the CDK code:

```bash
# See what will change
cdk diff

# Deploy changes
cdk deploy --all --context environment=dev
```

## Rollback

If you need to rollback:

```bash
# Rollback a specific stack
aws cloudformation rollback-stack \
  --stack-name TaskFlowComputeStack-dev

# Or destroy and redeploy
cdk destroy TaskFlowComputeStack-dev
cdk deploy TaskFlowComputeStack-dev --context environment=dev
```

## Troubleshooting

### Lambda Timeout Errors

Increase timeout in `compute-stack.ts`:

```typescript
timeout: cdk.Duration.seconds(60), // Increase from 30
```

### Database Connection Issues

1. Check security group rules
2. Verify Lambda is in correct VPC subnets
3. Check RDS endpoint and port
4. Verify Secrets Manager credentials

### ALB Health Check Failures

1. Ensure Lambda functions respond to `/health` endpoint
2. Check Lambda execution role permissions
3. Review Lambda CloudWatch logs

### Out of Memory Errors

Increase Lambda memory in `compute-stack.ts`:

```typescript
memorySize: 1024, // Increase from 512
```

## Cost Optimization

### Development

1. Use single NAT Gateway
2. Use smallest RDS instance (db.t3.micro)
3. Use DynamoDB on-demand pricing
4. Short log retention periods
5. Destroy resources when not in use

### Production

1. Use Reserved Instances for RDS
2. Use Savings Plans for Lambda
3. Enable S3 Intelligent-Tiering
4. Use CloudFront caching effectively
5. Monitor and optimize Lambda memory

## Destroying Infrastructure

⚠️ **Warning**: This will delete all resources and data!

```bash
# Destroy all stacks
cdk destroy --all --context environment=dev

# Destroy specific stack
cdk destroy TaskFlowComputeStack-dev
```

For production, you may want to:
1. Take final database snapshots
2. Backup S3 buckets
3. Export CloudWatch logs

## CI/CD Integration

Example GitHub Actions workflow:

```yaml
name: Deploy Infrastructure

on:
  push:
    branches: [main]
    paths:
      - 'cdk/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install dependencies
        run: |
          cd cdk
          npm ci

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - name: Deploy CDK
        run: |
          cd cdk
          npm run deploy -- --context environment=prod --require-approval never
```

## Security Checklist

- [ ] Rotate database credentials regularly
- [ ] Enable MFA on AWS account
- [ ] Review IAM policies for least privilege
- [ ] Enable CloudTrail logging
- [ ] Set up AWS Config rules
- [ ] Enable GuardDuty
- [ ] Review security group rules
- [ ] Enable VPC Flow Logs
- [ ] Set up AWS WAF on ALB (production)
- [ ] Enable S3 bucket versioning (production)

## Next Steps

After successful deployment:

1. ✅ Set up custom domain names
2. ✅ Configure SSL/TLS certificates
3. ✅ Deploy application backends
4. ✅ Deploy frontends to CloudFront
5. ✅ Set up CI/CD pipelines
6. ✅ Configure Sentry error tracking
7. ✅ Set up Grafana dashboards
8. ✅ Create runbooks for operations
9. ✅ Set up backup and disaster recovery
10. ✅ Document API endpoints

## Support

For issues or questions:
- Check CloudWatch logs
- Review CDK documentation: https://docs.aws.amazon.com/cdk/
- Open an issue in the repository
