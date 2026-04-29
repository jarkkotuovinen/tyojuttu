import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DynamoDBService } from '../common/dynamodb.service';
import { Notification } from './entities/notification.entity';
import { CreateNotificationInput } from './dto/create-notification.input';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class NotificationsService {
  private tableName: string;

  constructor(
    private dynamoDBService: DynamoDBService,
    private configService: ConfigService,
  ) {
    this.tableName = this.configService.get<string>(
      'dynamodb.notificationsTable',
    );
  }

  async create(
    userId: string,
    createNotificationInput: CreateNotificationInput,
  ): Promise<Notification> {
    const now = new Date().toISOString();
    const notification: Notification = {
      notificationId: uuidv4(),
      userId,
      ...createNotificationInput,
      read: false,
      timestamp: now,
      createdAt: now,
    };

    await this.dynamoDBService.put(this.tableName, notification);

    return notification;
  }

  async findByUser(userId: string, limit: number = 50): Promise<Notification[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId,
      },
      ScanIndexForward: false,
      Limit: limit,
    });

    return items as Notification[];
  }

  async findUnreadByUser(userId: string): Promise<Notification[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      IndexName: 'userId-read-index',
      KeyConditionExpression: 'userId = :userId AND #read = :read',
      ExpressionAttributeNames: {
        '#read': 'read',
      },
      ExpressionAttributeValues: {
        ':userId': userId,
        ':read': false,
      },
      ScanIndexForward: false,
    });

    return items as Notification[];
  }

  async markAsRead(
    userId: string,
    notificationId: string,
  ): Promise<Notification> {
    const updated = await this.dynamoDBService.update(
      this.tableName,
      { userId, notificationId },
      { read: true },
    );

    return updated as Notification;
  }

  async markAllAsRead(userId: string): Promise<boolean> {
    const notifications = await this.findUnreadByUser(userId);

    await Promise.all(
      notifications.map((notification) =>
        this.markAsRead(userId, notification.notificationId),
      ),
    );

    return true;
  }

  async delete(userId: string, notificationId: string): Promise<boolean> {
    await this.dynamoDBService.delete(this.tableName, {
      userId,
      notificationId,
    });
    return true;
  }
}
