export default () => ({
  environment: process.env.ENVIRONMENT || 'dev',
  port: parseInt(process.env.PORT, 10) || 3000,
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    userPoolId: process.env.USER_POOL_ID || '',
  },
  dynamodb: {
    activitiesTable: process.env.ACTIVITIES_TABLE || 'dev-taskflow-activities',
    notificationsTable: process.env.NOTIFICATIONS_TABLE || 'dev-taskflow-notifications',
    fileMetadataTable: process.env.FILE_METADATA_TABLE || 'dev-taskflow-file-metadata',
  },
  s3: {
    filesBucket: process.env.FILES_BUCKET || '',
  },
  sentry: {
    dsn: process.env.SENTRY_DSN || '',
  },
});
