import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class Notification {
  @Field(() => ID)
  notificationId: string;

  @Field()
  userId: string;

  @Field()
  type: string; // 'task_assigned', 'comment_mention', 'deadline_reminder', etc.

  @Field()
  message: string;

  @Field({ nullable: true })
  link?: string; // Link to related resource

  @Field()
  read: boolean;

  @Field()
  timestamp: string;

  @Field()
  createdAt: string;
}
