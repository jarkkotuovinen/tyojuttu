import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { Notification } from './entities/notification.entity';
import { CreateNotificationInput } from './dto/create-notification.input';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, User } from '../auth/current-user.decorator';

@Resolver(() => Notification)
@UseGuards(AuthGuard)
export class NotificationsResolver {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Mutation(() => Notification)
  async createNotification(
    @Args('input') createNotificationInput: CreateNotificationInput,
    @CurrentUser() user: User,
  ): Promise<Notification> {
    return this.notificationsService.create(user.userId, createNotificationInput);
  }

  @Query(() => [Notification], { name: 'notifications' })
  async findNotifications(
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 50 })
    limit: number,
    @CurrentUser() user: User,
  ): Promise<Notification[]> {
    return this.notificationsService.findByUser(user.userId, limit);
  }

  @Query(() => [Notification], { name: 'unreadNotifications' })
  async findUnreadNotifications(
    @CurrentUser() user: User,
  ): Promise<Notification[]> {
    return this.notificationsService.findUnreadByUser(user.userId);
  }

  @Mutation(() => Notification)
  async markNotificationAsRead(
    @Args('notificationId') notificationId: string,
    @CurrentUser() user: User,
  ): Promise<Notification> {
    return this.notificationsService.markAsRead(user.userId, notificationId);
  }

  @Mutation(() => Boolean)
  async markAllNotificationsAsRead(@CurrentUser() user: User): Promise<boolean> {
    return this.notificationsService.markAllAsRead(user.userId);
  }

  @Mutation(() => Boolean)
  async deleteNotification(
    @Args('notificationId') notificationId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.notificationsService.delete(user.userId, notificationId);
  }
}
