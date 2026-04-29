# CI/CD Pipeline Documentation

This document describes the Continuous Integration and Continuous Deployment (CI/CD) pipeline for the TaskFlow application.

## Table of Contents

- [Overview](#overview)
- [Workflows](#workflows)
- [Environment Setup](#environment-setup)
- [Branch Strategy](#branch-strategy)
- [Deployment Process](#deployment-process)
- [Secrets Configuration](#secrets-configuration)
- [Monitoring and Rollback](#monitoring-and-rollback)

## Overview

The TaskFlow CI/CD pipeline uses GitHub Actions to automate:

- Code quality checks (linting, formatting)
- Automated testing
- Security scanning
- Building applications
- Deploying to AWS environments

### Architecture

```
┌─────────────┐
│  Developer  │
└──────┬──────┘
       │ Push/PR
       ▼
┌─────────────────┐
│  GitHub Actions │
└────────┬────────┘
         │
    ┌────┴────┐
    │   CI    │ (Lint, Test, Build, Security)
    └────┬────┘
         │
    ┌────┴────┐
    │   CD    │ (Deploy to AWS)
    └────┬────┘
         │
    ┌────┴────┐
    │   AWS   │ (Lambda, RDS, S3, etc.)
    └─────────┘
```

## Workflows

### 1. Service A CI/CD (`.github/workflows/service-a.yml`)

Handles the FastAPI backend and Next.js frontend for Service A (Project Management).

**Triggers:**

- Push to `main` or `develop` branches
- Pull requests to `main` or `develop` branches
- Changes in `service-a/` directory

**Jobs:**

- **lint-backend**: Python code quality checks (Black, Flake8, MyPy)
- **test-backend**: Unit and integration tests with PostgreSQL
- **security-scan-backend**: Bandit and Safety security scans
- **lint-frontend**: ESLint and TypeScript checks
- **test-frontend**: Jest tests with coverage
- **build-frontend**: Next.js production build
- **security-scan-frontend**: npm audit
- **deploy-staging**: Automated deployment to staging (on develop branch)
- **deploy-production**: Manual approval deployment to production (on main branch)

### 2. Service B CI/CD (`.github/workflows/service-b.yml`)

Handles the NestJS backend and Next.js frontend for Service B (Collaboration).

**Triggers:**

- Push to `main` or `develop` branches
- Pull requests to `main` or `develop` branches
- Changes in `service-b/` directory

**Jobs:**

- **lint-backend**: ESLint and TypeScript checks
- **test-backend**: Jest tests with DynamoDB Local
- **build-backend**: NestJS production build
- **security-scan-backend**: npm audit and Snyk scan
- **lint-frontend**: ESLint and TypeScript checks
- **test-frontend**: Jest tests with coverage
- **build-frontend**: Next.js production build
- **security-scan-frontend**: npm audit
- **deploy-staging**: Automated deployment to staging
- **deploy-production**: Manual approval deployment to production

### 3. CDK Infrastructure (`.github/workflows/cdk-deploy.yml`)

Manages AWS infrastructure deployment using CDK.

**Triggers:**

- Push to `main` or `develop` branches
- Pull requests to `main` or `develop` branches
- Changes in `cdk/` directory
- Manual workflow dispatch

**Jobs:**

- **validate**: TypeScript checks and CDK synth
- **security-scan**: cfn-nag CloudFormation security scan
- **deploy-staging**: Deploy all stacks to staging
- **deploy-production**: Deploy all stacks to production (requires manual approval)
- **cleanup-old-resources**: Clean up old Lambda versions

### 4. Pull Request Validation (`.github/workflows/pr-validation.yml`)

Validates pull requests for quality and completeness.

**Features:**

- Checks PR title follows conventional commits format
- Validates PR has appropriate labels
- Checks PR size and warns if too large
- Scans for secrets in code
- Detects merge conflicts
- Auto-labels PRs based on changed files
- Posts summary comment with statistics

### 5. Dependabot (`.github/dependabot.yml`)

Automatically creates PRs for dependency updates.

**Configuration:**

- Weekly updates on Mondays at 9:00 AM
- Separate configurations for each service and package ecosystem
- Ignores major version updates for critical dependencies
- Auto-labels PRs with appropriate tags

## Environment Setup

### GitHub Environments

Configure these environments in your GitHub repository settings:

1. **staging** (Service A/B)
   - Auto-deploys from `develop` branch
   - No manual approval required

2. **production** (Service A/B)
   - Deploys from `main` branch
   - **Requires manual approval**
   - Add required reviewers in GitHub settings

3. **staging-infrastructure**
   - Infrastructure deployment for staging
   - Auto-deploys from `develop` branch

4. **production-infrastructure**
   - Infrastructure deployment for production
   - **Requires manual approval**

### Environment Variables

Configure these in each GitHub environment:

```yaml
# AWS Configuration
AWS_ACCESS_KEY_ID: <your-access-key>
AWS_SECRET_ACCESS_KEY: <your-secret-key>
AWS_REGION: us-east-1

# Staging Database
STAGING_DB_ENDPOINT: <rds-endpoint>
STAGING_DB_USER: <username>
STAGING_DB_PASSWORD: <password>

# Production Database
PROD_DB_ENDPOINT: <rds-endpoint>
PROD_DB_USER: <username>
PROD_DB_PASSWORD: <password>

# Optional
SNYK_TOKEN: <snyk-api-token>
CODECOV_TOKEN: <codecov-token>
```

## Branch Strategy

```
main (production)
  │
  ├── Requires PR with approvals
  ├── Triggers production deployment (manual approval)
  └── Protected branch

develop (staging)
  │
  ├── Requires PR
  ├── Triggers automatic staging deployment
  └── Protected branch

feature/* (development)
  │
  ├── Created from develop
  ├── Triggers CI checks only
  └── Merged back to develop via PR
```

### Branch Protection Rules

**main branch:**

- Require pull request before merging
- Require 2 approvals
- Require status checks to pass
- Require branches to be up to date
- No force pushes
- No deletions

**develop branch:**

- Require pull request before merging
- Require 1 approval
- Require status checks to pass
- No force pushes

## Deployment Process

### Automatic Deployment (Staging)

1. Create feature branch from `develop`
2. Make changes and commit
3. Push to GitHub
4. Create PR to `develop`
5. CI checks run automatically
6. After approval and merge, automatic deployment to staging

### Manual Deployment (Production)

1. Create PR from `develop` to `main`
2. Team review and approval
3. Merge to `main`
4. CI checks run
5. **Manual approval required** in GitHub Actions
6. Deployment proceeds after approval
7. Deployment tag created automatically

### Manual Trigger

For infrastructure changes, you can manually trigger deployment:

```bash
# Via GitHub UI
Actions → CDK Infrastructure Deployment → Run workflow
Select environment: staging or production
```

## Secrets Configuration

### Required Secrets

Add these in **Settings → Secrets and variables → Actions**:

```yaml
# AWS Credentials
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
AWS_REGION

# Database (per environment)
STAGING_DB_ENDPOINT
STAGING_DB_USER
STAGING_DB_PASSWORD
PROD_DB_ENDPOINT
PROD_DB_USER
PROD_DB_PASSWORD

# Optional Services
SNYK_TOKEN          # For security scanning
CODECOV_TOKEN       # For code coverage
SENTRY_DSN          # For error tracking
```

### AWS IAM Permissions

The GitHub Actions IAM user needs these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "lambda:UpdateFunctionCode",
        "lambda:GetFunction",
        "lambda:ListVersionsByFunction",
        "lambda:DeleteFunction",
        "s3:PutObject",
        "s3:GetObject",
        "cloudformation:*",
        "iam:PassRole",
        "ec2:DescribeSecurityGroups",
        "ec2:DescribeSubnets",
        "ec2:DescribeVpcs",
        "rds:DescribeDBInstances"
      ],
      "Resource": "*"
    }
  ]
}
```

## Monitoring and Rollback

### Monitoring Deployments

1. **GitHub Actions UI**: Check workflow status
2. **AWS CloudWatch**: Monitor Lambda logs
3. **Sentry**: Track application errors
4. **CloudWatch Alarms**: Get notified of issues

### Rollback Procedures

#### Quick Rollback (Lambda)

```bash
# List versions
aws lambda list-versions-by-function \
  --function-name taskflow-service-a-prod

# Rollback to previous version
aws lambda update-alias \
  --function-name taskflow-service-a-prod \
  --name live \
  --function-version <previous-version>
```

#### Database Rollback

```bash
# Connect to database
cd service-a/backend

# Downgrade one migration
alembic downgrade -1

# Or downgrade to specific version
alembic downgrade <revision-id>
```

#### Full Infrastructure Rollback

```bash
cd cdk

# Destroy specific stack
npx cdk destroy TaskFlowComputeStack-prod

# Redeploy from previous commit
git checkout <previous-commit>
npx cdk deploy TaskFlowComputeStack-prod
```

### Deployment Verification

After each deployment, verify:

1. ✅ Lambda functions are running
2. ✅ API endpoints respond correctly
3. ✅ Database migrations completed
4. ✅ No errors in CloudWatch Logs
5. ✅ Frontend is accessible
6. ✅ Smoke tests pass

## Troubleshooting

### Common Issues

**1. Deployment fails with "No changes to deploy"**

- CDK didn't detect changes
- Try: `npx cdk deploy --force`

**2. Lambda deployment timeout**

- Package size too large
- Try: Use layers for dependencies

**3. Database migration fails**

- Connection issues or schema conflicts
- Check: Database credentials and network access

**4. Frontend build fails**

- Environment variables missing
- Check: `.env.local` configuration

**5. Security scan fails**

- Vulnerable dependencies detected
- Action: Update dependencies or add to ignore list (with justification)

## Best Practices

1. **Always test locally first**
   - Run tests: `npm test` or `pytest`
   - Build: `npm run build`

2. **Keep PRs small**
   - Under 500 lines of code
   - Single feature or fix
   - Easy to review

3. **Write meaningful commit messages**
   - Follow conventional commits
   - Example: `feat(service-a): add project filtering`

4. **Monitor deployments**
   - Watch CloudWatch logs during deployment
   - Check Sentry for errors
   - Verify in staging before production

5. **Use feature flags**
   - For gradual rollouts
   - Easy to disable features without redeployment

6. **Document changes**
   - Update README when needed
   - Add comments for complex logic
   - Keep CHANGELOG updated

## Support

For issues with CI/CD:

1. Check workflow logs in GitHub Actions
2. Review CloudWatch Logs in AWS Console
3. Contact DevOps team
4. Open issue in repository

---

**Last Updated:** April 2026
**Maintained By:** DevOps Team
