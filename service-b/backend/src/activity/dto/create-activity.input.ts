import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class CreateActivityInput {
  @Field()
  activityType: string;

  @Field()
  projectId: string;

  @Field({ nullable: true })
  taskId?: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  metadata?: string;
}
