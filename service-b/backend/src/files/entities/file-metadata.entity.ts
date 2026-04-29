import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class FileMetadata {
  @Field(() => ID)
  fileId: string;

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

  @Field()
  uploadedBy: string;

  @Field()
  uploadedAt: string;

  @Field({ nullable: true })
  description?: string;
}
