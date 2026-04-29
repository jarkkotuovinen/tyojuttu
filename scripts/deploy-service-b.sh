#!/bin/bash

# Deploy Service B to ECS Fargate
# Usage: ./deploy-service-b.sh <environment> [region]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get parameters
ENVIRONMENT=${1:-staging}
AWS_REGION=${2:-us-east-1}

echo -e "${GREEN}🚀 Deploying Service B to ECS Fargate${NC}"
echo "Environment: $ENVIRONMENT"
echo "Region: $AWS_REGION"
echo ""

# Get AWS account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

if [ -z "$AWS_ACCOUNT_ID" ]; then
    echo -e "${RED}❌ Failed to get AWS account ID. Are you logged in?${NC}"
    exit 1
fi

echo "AWS Account: $AWS_ACCOUNT_ID"
echo ""

# ECR repository name
ECR_REPO="${ENVIRONMENT}-taskflow-service-b"
ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPO}"

echo -e "${YELLOW}📦 Building Docker image...${NC}"
cd service-b/backend

# Build the Docker image
docker build -t ${ECR_REPO}:latest -t ${ECR_REPO}:$(git rev-parse --short HEAD) .

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Docker build failed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Docker image built successfully${NC}"
echo ""

echo -e "${YELLOW}🔐 Logging in to ECR...${NC}"

# Login to ECR
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ ECR login failed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Logged in to ECR${NC}"
echo ""

echo -e "${YELLOW}🏷️  Tagging Docker image...${NC}"

# Tag the image
docker tag ${ECR_REPO}:latest ${ECR_URI}:latest
docker tag ${ECR_REPO}:$(git rev-parse --short HEAD) ${ECR_URI}:$(git rev-parse --short HEAD)

echo -e "${GREEN}✓ Image tagged${NC}"
echo ""

echo -e "${YELLOW}☁️  Pushing to ECR...${NC}"

# Push to ECR
docker push ${ECR_URI}:latest
docker push ${ECR_URI}:$(git rev-parse --short HEAD)

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Docker push failed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Image pushed to ECR${NC}"
echo ""

# Get ECS cluster and service names
ECS_CLUSTER="${ENVIRONMENT}-taskflow-cluster"
ECS_SERVICE="${ENVIRONMENT}-taskflow-service-b"

echo -e "${YELLOW}🔄 Updating ECS service...${NC}"

# Force new deployment
aws ecs update-service \
    --cluster ${ECS_CLUSTER} \
    --service ${ECS_SERVICE} \
    --force-new-deployment \
    --region ${AWS_REGION} \
    --no-cli-pager > /dev/null

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to update ECS service${NC}"
    exit 1
fi

echo -e "${GREEN}✓ ECS service deployment triggered${NC}"
echo ""

echo -e "${YELLOW}⏳ Waiting for deployment to complete...${NC}"
echo "This may take a few minutes..."
echo ""

# Wait for the service to become stable
aws ecs wait services-stable \
    --cluster ${ECS_CLUSTER} \
    --services ${ECS_SERVICE} \
    --region ${AWS_REGION}

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
    echo ""
    echo -e "${GREEN}Service B is now running on ECS Fargate${NC}"
    echo ""
    
    # Get load balancer URL
    ALB_DNS=$(aws cloudformation describe-stacks \
        --stack-name ${ENVIRONMENT}-TaskFlowHybridComputeStack \
        --region ${AWS_REGION} \
        --query 'Stacks[0].Outputs[?OutputKey==`LoadBalancerDns`].OutputValue' \
        --output text 2>/dev/null)
    
    if [ ! -z "$ALB_DNS" ]; then
        echo "GraphQL Endpoint: http://${ALB_DNS}/graphql"
        echo "Health Check: http://${ALB_DNS}/health"
    fi
else
    echo -e "${RED}❌ Deployment failed or timed out${NC}"
    echo "Check ECS console for details"
    exit 1
fi

cd ../..
