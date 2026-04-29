#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { NetworkStack } from '../lib/network-stack';
import { AuthStack } from '../lib/auth-stack';
import { DatabaseStack } from '../lib/database-stack';
import { StorageStack } from '../lib/storage-stack';
import { ComputeStack } from '../lib/compute-stack';
import { MonitoringStack } from '../lib/monitoring-stack';

const app = new cdk.App();

// Get environment from context or default to 'dev'
const environmentName = app.node.tryGetContext('environment') || 'dev';
const alertEmail = app.node.tryGetContext('alertEmail');
const emailFromAddress = app.node.tryGetContext('emailFrom') || 'noreply@taskflow.com';

// AWS Account and Region
const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
};

console.log(`Deploying TaskFlow infrastructure for environment: ${environmentName}`);
console.log(`Region: ${env.region}`);
console.log(`Account: ${env.account}`);

// 1. Network Stack - VPC, Security Groups
const networkStack = new NetworkStack(app, `TaskFlowNetworkStack-${environmentName}`, {
  environmentName,
  env,
  description: `TaskFlow Network Infrastructure (${environmentName})`,
});

// 2. Auth Stack - Cognito User Pool
const authStack = new AuthStack(app, `TaskFlowAuthStack-${environmentName}`, {
  environmentName,
  emailFromAddress,
  emailFromName: 'TaskFlow',
  env,
  description: `TaskFlow Authentication (${environmentName})`,
});

// 3. Database Stack - RDS PostgreSQL & DynamoDB
const databaseStack = new DatabaseStack(app, `TaskFlowDatabaseStack-${environmentName}`, {
  environmentName,
  vpc: networkStack.vpc,
  rdsSecurityGroup: networkStack.rdsSecurityGroup,
  env,
  description: `TaskFlow Databases (${environmentName})`,
});
databaseStack.addDependency(networkStack);

// 4. Storage Stack - S3 & CloudFront
const storageStack = new StorageStack(app, `TaskFlowStorageStack-${environmentName}`, {
  environmentName,
  env,
  description: `TaskFlow Storage (${environmentName})`,
});

// 5. Compute Stack - Lambda & ALB
const computeStack = new ComputeStack(app, `TaskFlowComputeStack-${environmentName}`, {
  environmentName,
  vpc: networkStack.vpc,
  albSecurityGroup: networkStack.albSecurityGroup,
  lambdaSecurityGroup: networkStack.lambdaSecurityGroup,
  userPool: authStack.userPool,
  postgresSecret: databaseStack.postgresSecret,
  postgresEndpoint: databaseStack.postgresInstance.dbInstanceEndpointAddress,
  filesBucket: storageStack.filesBucket,
  activitiesTable: databaseStack.activitiesTable,
  notificationsTable: databaseStack.notificationsTable,
  fileMetadataTable: databaseStack.fileMetadataTable,
  env,
  description: `TaskFlow Compute Resources (${environmentName})`,
});
computeStack.addDependency(networkStack);
computeStack.addDependency(authStack);
computeStack.addDependency(databaseStack);
computeStack.addDependency(storageStack);

// 6. Monitoring Stack - CloudWatch
const monitoringStack = new MonitoringStack(
  app,
  `TaskFlowMonitoringStack-${environmentName}`,
  {
    environmentName,
    serviceALambda: computeStack.serviceALambda,
    serviceBLambda: computeStack.serviceBLambda,
    postgresInstance: databaseStack.postgresInstance,
    activitiesTable: databaseStack.activitiesTable,
    notificationsTable: databaseStack.notificationsTable,
    fileMetadataTable: databaseStack.fileMetadataTable,
    alb: computeStack.alb,
    alertEmail,
    env,
    description: `TaskFlow Monitoring (${environmentName})`,
  }
);
monitoringStack.addDependency(computeStack);

// Add tags to all stacks
const tags = {
  Project: 'TaskFlow',
  Environment: environmentName,
  ManagedBy: 'CDK',
  Repository: 'taskflow-infrastructure',
};

Object.entries(tags).forEach(([key, value]) => {
  cdk.Tags.of(app).add(key, value);
});

app.synth();
