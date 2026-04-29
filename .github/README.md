# GitHub Actions Workflows

This directory contains the CI/CD workflows for the TaskFlow application.

## 📁 Workflow Files

### Service Workflows

- **[service-a.yml](workflows/service-a.yml)** - CI/CD for Service A (Project Management)
  - Python/FastAPI backend
  - Next.js frontend
  - PostgreSQL database
- **[service-b.yml](workflows/service-b.yml)** - CI/CD for Service B (Collaboration)
  - NestJS/GraphQL backend
  - Next.js frontend
  - DynamoDB database

### Infrastructure Workflows

- **[cdk-deploy.yml](workflows/cdk-deploy.yml)** - AWS CDK infrastructure deployment
  - Network, Database, Auth, Storage, Compute stacks
  - Multi-environment support (staging/production)
  - Manual approval for production

### Quality & Automation

- **[pr-validation.yml](workflows/pr-validation.yml)** - Pull request validation
  - PR format checks
  - Size warnings
  - Auto-labeling
  - Summary comments

- **[dependabot.yml](../dependabot.yml)** - Automatic dependency updates
  - Weekly updates
  - Separate configs per service
  - Security-focused

## 🚀 Quick Start

### Running Workflows Locally

Use [act](https://github.com/nektos/act) to test workflows locally:

```bash
# Install act
brew install act

# Run a specific workflow
act -j lint-backend -W .github/workflows/service-a.yml

# Run with secrets
act -j deploy-staging -W .github/workflows/service-a.yml --secret-file .secrets
```

### Triggering Workflows

**Automatic triggers:**

- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`
- Changes in specific paths

**Manual triggers:**

```bash
# Using GitHub CLI
gh workflow run cdk-deploy.yml -f environment=production

# Or via GitHub UI
Actions → Select workflow → Run workflow
```

## 📊 Workflow Status

Add these badges to your README:

```markdown
![Service A CI](https://github.com/YOUR_ORG/taskflow/actions/workflows/service-a.yml/badge.svg)
![Service B CI](https://github.com/YOUR_ORG/taskflow/actions/workflows/service-b.yml/badge.svg)
![Infrastructure](https://github.com/YOUR_ORG/taskflow/actions/workflows/cdk-deploy.yml/badge.svg)
```

## 🔐 Required Secrets

Configure these in **Settings → Secrets and variables → Actions**:

### AWS Credentials

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`

### Database (Staging)

- `STAGING_DB_ENDPOINT`
- `STAGING_DB_USER`
- `STAGING_DB_PASSWORD`

### Database (Production)

- `PROD_DB_ENDPOINT`
- `PROD_DB_USER`
- `PROD_DB_PASSWORD`

### Optional

- `SNYK_TOKEN` - For security scanning
- `CODECOV_TOKEN` - For code coverage reports

## 🌍 Environments

Configure these in **Settings → Environments**:

| Environment                 | Branch  | Approval  | Purpose                   |
| --------------------------- | ------- | --------- | ------------------------- |
| `staging`                   | develop | ❌ Auto   | Service A/B staging       |
| `production`                | main    | ✅ Manual | Service A/B production    |
| `staging-infrastructure`    | develop | ❌ Auto   | Infrastructure staging    |
| `production-infrastructure` | main    | ✅ Manual | Infrastructure production |

### Setting up Environments

1. Go to **Settings → Environments → New environment**
2. Add environment name
3. Configure **Environment protection rules**:
   - ✅ Required reviewers (for production)
   - ✅ Wait timer (optional)
   - ✅ Deployment branches (restrict to main/develop)

## 📝 Workflow Details

### Service A Workflow

```yaml
Lint Backend → Test Backend → Security Scan
↓
Lint Frontend → Test Frontend → Build Frontend
↓
Deploy to Staging (develop)
↓
Deploy to Production (main, requires approval)
```

**Runs on:**

- Push/PR with changes in `service-a/**`
- Python 3.12, Node.js 20

**Services used:**

- PostgreSQL (for tests)

### Service B Workflow

```yaml
Lint Backend → Test Backend → Build Backend → Security Scan
↓
Lint Frontend → Test Frontend → Build Frontend
↓
Deploy to Staging (develop)
↓
Deploy to Production (main, requires approval)
```

**Runs on:**

- Push/PR with changes in `service-b/**`
- Node.js 20

**Services used:**

- DynamoDB Local (for tests)

### CDK Workflow

```yaml
Validate → Security Scan → Deploy Stacks
↓
Network → Database → Auth
↓
Storage → Compute → Monitoring
```

**Deployment order is important:**

1. Network (VPC, subnets)
2. Database (RDS, DynamoDB)
3. Auth (Cognito)
4. Storage (S3)
5. Compute (Lambda, API Gateway)
6. Monitoring (CloudWatch, alarms)

## 🛠️ Maintenance

### Updating Workflows

1. Edit workflow files in `.github/workflows/`
2. Test locally with `act` (if possible)
3. Create PR with changes
4. Workflows will validate on PR

### Adding New Services

1. Copy existing service workflow
2. Update paths, commands, and service names
3. Add new secrets/environment variables
4. Update documentation

### Debugging Workflows

```bash
# View workflow runs
gh run list

# View specific run
gh run view <run-id>

# View logs
gh run view <run-id> --log

# Re-run failed jobs
gh run rerun <run-id> --failed
```

## 📚 Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [TaskFlow CI/CD Guide](../CI_CD_GUIDE.md)

## 🆘 Troubleshooting

### Common Issues

**1. "Resource not accessible by integration"**

- Check workflow permissions
- Go to Settings → Actions → General → Workflow permissions
- Enable "Read and write permissions"

**2. "Secret not found"**

- Verify secret is set in correct environment
- Check secret name matches exactly (case-sensitive)

**3. "Workflow not triggering"**

- Check path filters match changed files
- Verify branch name is correct
- Check if workflows are enabled

**4. "npm/pip install fails"**

- Check lock files are committed
- Clear cache and retry
- Verify dependency versions are compatible

### Getting Help

1. Check workflow logs in GitHub Actions tab
2. Review [CI_CD_GUIDE.md](../CI_CD_GUIDE.md)
3. Open issue with workflow run link
4. Contact DevOps team

---

**Last Updated:** April 2026  
**Maintained By:** DevOps Team
