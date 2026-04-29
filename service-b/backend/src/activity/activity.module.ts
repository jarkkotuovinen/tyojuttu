import { Module } from '@nestjs/common';
import { ActivityService } from './activity.service';
import { ActivityResolver } from './activity.resolver';
import { DynamoDBService } from '../common/dynamodb.service';

@Module({
  providers: [ActivityResolver, ActivityService, DynamoDBService],
  exports: [ActivityService],
})
export class ActivityModule {}
