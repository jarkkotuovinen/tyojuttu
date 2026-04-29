import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class CreateNotificationInput {
  @Field()
  type: string;

  @Field()
  message: string;

  @Field({ nullable: true })
  link?: string;
}
