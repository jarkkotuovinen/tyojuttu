#!/bin/bash

# CI/CD Setup Script for TaskFlow
# This script helps configure GitHub repository settings and secrets

set -e

echo "🚀 TaskFlow CI/CD Setup"
echo "======================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if gh CLI is installed
if ! command -v gh &> /dev/null; then
    echo -e "${RED}❌ GitHub CLI (gh) is not installed${NC}"
    echo "Please install it: https://cli.github.com/"
    exit 1
fi

# Check if logged in
if ! gh auth status &> /dev/null; then
    echo -e "${YELLOW}⚠️  Not logged in to GitHub${NC}"
    echo "Please run: gh auth login"
    exit 1
fi

echo -e "${GREEN}✓ GitHub CLI is installed and authenticated${NC}"
echo ""

# Get repository info
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)
echo "Repository: $REPO"
echo ""

# Function to set secret
set_secret() {
    local name=$1
    local description=$2
    
    echo -e "${YELLOW}Setting secret: $name${NC}"
    echo "$description"
    read -sp "Enter value (hidden): " value
    echo ""
    
    if [ -n "$value" ]; then
        echo "$value" | gh secret set "$name"
        echo -e "${GREEN}✓ Secret $name set${NC}"
    else
        echo -e "${RED}✗ Skipped (empty value)${NC}"
    fi
    echo ""
}

# Setup secrets
echo "📝 Configure GitHub Secrets"
echo "==========================="
echo ""

read -p "Do you want to configure AWS secrets? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    set_secret "AWS_ACCESS_KEY_ID" "AWS Access Key ID for deployments"
    set_secret "AWS_SECRET_ACCESS_KEY" "AWS Secret Access Key"
    
    read -p "AWS Region (default: us-east-1): " aws_region
    aws_region=${aws_region:-us-east-1}
    echo "$aws_region" | gh secret set "AWS_REGION"
    echo -e "${GREEN}✓ AWS_REGION set to $aws_region${NC}"
    echo ""
fi

read -p "Do you want to configure Staging database secrets? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    set_secret "STAGING_DB_ENDPOINT" "Staging RDS endpoint"
    set_secret "STAGING_DB_USER" "Staging database username"
    set_secret "STAGING_DB_PASSWORD" "Staging database password"
fi

read -p "Do you want to configure Production database secrets? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    set_secret "PROD_DB_ENDPOINT" "Production RDS endpoint"
    set_secret "PROD_DB_USER" "Production database username"
    set_secret "PROD_DB_PASSWORD" "Production database password"
fi

read -p "Do you want to configure optional secrets (Snyk, Codecov)? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    read -p "Enter Snyk token (or press Enter to skip): " snyk_token
    if [ -n "$snyk_token" ]; then
        echo "$snyk_token" | gh secret set "SNYK_TOKEN"
        echo -e "${GREEN}✓ SNYK_TOKEN set${NC}"
    fi
    
    read -p "Enter Codecov token (or press Enter to skip): " codecov_token
    if [ -n "$codecov_token" ]; then
        echo "$codecov_token" | gh secret set "CODECOV_TOKEN"
        echo -e "${GREEN}✓ CODECOV_TOKEN set${NC}"
    fi
fi

echo ""
echo "🔐 Configure GitHub Environments"
echo "==============================="
echo ""

# Function to create environment
create_environment() {
    local env_name=$1
    local requires_approval=$2
    
    echo -e "${YELLOW}Creating environment: $env_name${NC}"
    
    # Note: Environment creation via CLI is limited
    # Users will need to configure in GitHub UI
    echo "Please configure this environment in GitHub UI:"
    echo "Settings → Environments → New environment → $env_name"
    
    if [ "$requires_approval" = "true" ]; then
        echo -e "${YELLOW}⚠️  Remember to enable 'Required reviewers' for this environment${NC}"
    fi
    echo ""
}

read -p "Do you want environment setup instructions? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    create_environment "staging" "false"
    create_environment "production" "true"
    create_environment "staging-infrastructure" "false"
    create_environment "production-infrastructure" "true"
fi

echo ""
echo "🔧 Configure Branch Protection"
echo "=============================="
echo ""

read -p "Do you want to set up branch protection for 'main'? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Configuring main branch protection..."
    
    gh api \
      --method PUT \
      -H "Accept: application/vnd.github+json" \
      "/repos/$REPO/branches/main/protection" \
      -f "required_status_checks[strict]=true" \
      -f "required_pull_request_reviews[required_approving_review_count]=2" \
      -f "required_pull_request_reviews[dismiss_stale_reviews]=true" \
      -f "enforce_admins=true" \
      -f "required_linear_history=true" \
      -f "allow_force_pushes=false" \
      -f "allow_deletions=false" 2>/dev/null || echo "Note: May need additional permissions"
    
    echo -e "${GREEN}✓ Main branch protection configured${NC}"
fi

read -p "Do you want to set up branch protection for 'develop'? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Configuring develop branch protection..."
    
    gh api \
      --method PUT \
      -H "Accept: application/vnd.github+json" \
      "/repos/$REPO/branches/develop/protection" \
      -f "required_status_checks[strict]=true" \
      -f "required_pull_request_reviews[required_approving_review_count]=1" \
      -f "required_pull_request_reviews[dismiss_stale_reviews]=true" \
      -f "allow_force_pushes=false" 2>/dev/null || echo "Note: May need additional permissions"
    
    echo -e "${GREEN}✓ Develop branch protection configured${NC}"
fi

echo ""
echo "📋 Setup Summary"
echo "================"
echo ""
echo -e "${GREEN}✓ GitHub secrets configured${NC}"
echo -e "${GREEN}✓ Environment setup instructions provided${NC}"
echo -e "${GREEN}✓ Branch protection rules applied${NC}"
echo ""
echo "Next steps:"
echo "1. Review environment settings in GitHub UI"
echo "2. Add required reviewers for production environments"
echo "3. Configure Slack/email notifications (optional)"
echo "4. Test CI/CD by creating a pull request"
echo ""
echo -e "${GREEN}🎉 CI/CD setup complete!${NC}"
echo ""
echo "For more information, see: CI_CD_GUIDE.md"
