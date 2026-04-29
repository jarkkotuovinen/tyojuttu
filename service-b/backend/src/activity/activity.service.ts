import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DynamoDBService } from '../common/dynamodb.service';
import { Activity } from './entities/activity.entity';
import { CreateActivityInput } from './dto/create-activity.input';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ActivityService {
  private tableName: string;

  constructor(
    private dynamoDBService: DynamoDBService,
    private configService: ConfigService,
  ) {
    this.tableName = this.configService.get<string>(
      'dynamodb.activitiesTable',
    );
  }

  async create(
    userId: string,
    createActivityInput: CreateActivityInput,
  ): Promise<Activity> {
    const now = new Date().toISOString();
    const activity: Activity = {
      activityId: uuidv4(),
      userId,
      timestamp: now,
      ...createActivityInput,
      createdAt: now,
    };

    await this.dynamoDBService.put(this.tableName, {
      userId: `${userId}#${now}`, // Composite key for sorting
      activityId: activity.activityId,
      ...activity,
    });

    return activity;
  }

  async findByUser(userId: string, limit: number = 20): Promise<Activity[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      KeyConditionExpression: 'begins_with(userId, :userId)',
      ExpressionAttributeValues: {
        ':userId': userId,
      },
      ScanIndexForward: false, // Descending order
      Limit: limit,
    });

    return items as Activity[];
  }

  async findByProject(projectId: string, limit: number = 20): Promise<Activity[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      IndexName: 'projectId-timestamp-index',
      KeyConditionExpression: 'projectId = :projectId',
      ExpressionAttributeValues: {
        ':projectId': projectId,
      },
      ScanIndexForward: false,
      Limit: limit,
    });

    return items as Activity[];
  }

  async findByType(
    activityType: string,
    limit: number = 20,
  ): Promise<Activity[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      IndexName: 'activityType-timestamp-index',
      KeyConditionExpression: 'activityType = :activityType',
      ExpressionAttributeValues: {
        ':activityType': activityType,
      },
      ScanIndexForward: false,
      Limit: limit,
    });

    return items as Activity[];
  }

  async delete(userId: string, activityId: string): Promise<boolean> {
    await this.dynamoDBService.delete(this.tableName, {
      userId,
      activityId,
    });
    return true;
  }
}
