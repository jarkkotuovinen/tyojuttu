import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsResolver } from './notifications.resolver';
import { DynamoDBService } from '../common/dynamodb.service';

@Module({
  providers: [NotificationsResolver, NotificationsService, DynamoDBService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
