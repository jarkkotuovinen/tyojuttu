import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class UploadFileInput {
  @Field()
  name: string;

  @Field()
  s3Key: string;

  @Field(() => Int)
  size: number;

  @Field()
  mimeType: string;

  @Field()
  projectId: string;

  @Field({ nullable: true })
  description?: string;
}
