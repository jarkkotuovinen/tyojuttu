import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class Activity {
  @Field(() => ID)
  activityId: string;

  @Field()
  userId: string;

  @Field()
  timestamp: string;

  @Field()
  activityType: string; // 'task_created', 'task_updated', 'comment_added', etc.

  @Field()
  projectId: string;

  @Field({ nullable: true })
  taskId?: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => String, { nullable: true })
  metadata?: string; // JSON string for additional data

  @Field()
  createdAt: string;
}
