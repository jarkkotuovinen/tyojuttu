# TaskFlow CDK Infrastructure

This directory contains the AWS CDK infrastructure code for the TaskFlow project management platform.

## Architecture Overview

The infrastructure is organized into the following stacks:

1. **NetworkStack** - VPC, subnets, security groups, VPC endpoints
2. **AuthStack** - Cognito User Pool, user pool clients, post-confirmation Lambda
3. **DatabaseStack** - RDS PostgreSQL, DynamoDB tables
4. **StorageStack** - S3 buckets for files and static assets, CloudFront distribution
5. **ComputeStack** - Lambda functions, Application Load Balancer
6. **MonitoringStack** - CloudWatch dashboards, alarms, SNS topics

## Prerequisites

- Node.js 18+ and npm
- AWS CLI configured with credentials
- AWS CDK CLI installed: `npm install -g aws-cdk`
- Docker (for Lambda bundling)

## Installation

```bash
cd cdk
npm install
```

## Configuration

The infrastructure can be configured using CDK context variables:

```bash
# Deploy to development environment
cdk deploy --all --context environment=dev

# Deploy to production with custom email
cdk deploy --all \
  --context environment=prod \
  --context alertEmail=alerts@example.com \
  --context emailFrom=noreply@taskflow.com
```

### Context Variables

- `environment` - Environment name (dev, staging, prod). Default: dev
- `alertEmail` - Email address for CloudWatch alarms
- `emailFrom` - Email address for Cognito emails

## Deployment

### Bootstrap (First Time Only)

Bootstrap your AWS account for CDK:

```bash
cdk bootstrap aws://ACCOUNT-ID/REGION
```

### Deploy All Stacks

```bash
npm run deploy
```

Or deploy individual stacks:

```bash
npm run deploy:network
npm run deploy:auth
npm run deploy:database
npm run deploy:storage
npm run deploy:compute
npm run deploy:monitoring
```

### Deploy to Different Environments

```bash
# Development
cdk deploy --all --context environment=dev

# Staging
cdk deploy --all --context environment=staging

# Production
cdk deploy --all --context environment=prod
```

## Stack Dependencies

The stacks have the following dependencies:

```
NetworkStack
├── DatabaseStack
├── ComputeStack
│   └── MonitoringStack
└── (depends on) AuthStack, StorageStack

AuthStack (independent)

StorageStack (independent)
```

## Outputs

After deployment, important values are exported as CloudFormation outputs:

### Network Stack
- `VpcId` - VPC ID
- `AlbSecurityGroupId` - ALB Security Group ID

### Auth Stack
- `UserPoolId` - Cognito User Pool ID
- `UserPoolArn` - Cognito User Pool ARN
- `ServiceAClientId` - Client ID for Service A
- `ServiceBClientId` - Client ID for Service B

### Database Stack
- `PostgresEndpoint` - RDS PostgreSQL endpoint
- `PostgresSecretArn` - Secrets Manager ARN for DB credentials
- `ActivitiesTableName` - DynamoDB activities table
- `NotificationsTableName` - DynamoDB notifications table
- `FileMetadataTableName` - DynamoDB file metadata table

### Storage Stack
- `FilesBucketName` - S3 bucket for user files
- `StaticAssetsBucketName` - S3 bucket for static assets
- `CloudFrontUrl` - CloudFront distribution URL

### Compute Stack
- `LoadBalancerDns` - ALB DNS name
- `ServiceALambdaArn` - Service A Lambda function ARN
- `ServiceBLambdaArn` - Service B Lambda function ARN
- `ServiceAUrl` - Service A API URL
- `ServiceBUrl` - Service B GraphQL URL

### Monitoring Stack
- `DashboardUrl` - CloudWatch Dashboard URL
- `AlarmTopicArn` - SNS Topic ARN for alarms

## Useful Commands

```bash
# Synthesize CloudFormation templates
npm run synth

# Compare deployed stack with current state
npm run diff

# List all stacks
cdk list

# Destroy all stacks (be careful!)
npm run destroy

# Watch for changes and automatically deploy (development)
npm run watch
```

## Cost Estimates

### Development Environment (~$150-250/month)
- Lambda: $20-50
- RDS PostgreSQL (db.t3.micro): $30
- DynamoDB: $5-15 (on-demand)
- S3 + CloudFront: $5-20
- ALB: $20
- Cognito: Free tier
- CloudWatch: $10
- NAT Gateway: $30-40

### Production Environment (~$500-800/month)
- Lambda: $50-100
- RDS PostgreSQL (db.t3.small, Multi-AZ): $60-80
- DynamoDB: $20-50
- S3 + CloudFront: $20-50
- ALB: $20-30
- Cognito: Depends on MAU
- CloudWatch: $20-30
- NAT Gateway: $60-80 (2x for Multi-AZ)

## Security Best Practices

1. **Secrets Management**: Database credentials stored in AWS Secrets Manager
2. **Network Isolation**: RDS in isolated subnets, Lambda in private subnets
3. **Encryption**: S3 buckets encrypted, DynamoDB encrypted at rest
4. **Access Control**: Least privilege IAM policies, security groups
5. **Monitoring**: CloudWatch alarms for errors, throttles, high CPU
6. **Deletion Protection**: Enabled for production RDS instances

## Environment Differences

### Development
- Single NAT Gateway
- db.t3.micro RDS instance
- Single-AZ RDS
- 1-day backup retention
- Relaxed deletion policies

### Production
- Multiple NAT Gateways (HA)
- db.t3.small RDS instance (or larger)
- Multi-AZ RDS
- 7-day backup retention
- Deletion protection enabled
- Point-in-time recovery for DynamoDB

## Troubleshooting

### Lambda Functions Not Working
- Check Lambda logs in CloudWatch
- Verify security groups allow database access
- Check IAM permissions

### Database Connection Issues
- Verify RDS is in correct security group
- Check Lambda security group ingress rules
- Verify database credentials in Secrets Manager

### ALB Health Checks Failing
- Ensure Lambda functions have `/health` endpoint
- Check Lambda timeout settings
- Review Lambda CloudWatch logs

## Next Steps

After deploying the infrastructure:

1. Deploy Service A (Python FastAPI backend)
2. Deploy Service B (Node.js NestJS backend)
3. Deploy frontends to S3/CloudFront
4. Set up CI/CD pipeline
5. Configure custom domain names
6. Set up SSL/TLS certificates
7. Configure Sentry for error tracking
8. Set up Grafana dashboards

## Support

For issues or questions, please refer to the main project documentation or open an issue in the repository.
