import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { FilesService } from './files.service';
import { FileMetadata } from './entities/file-metadata.entity';
import { UploadFileInput } from './dto/upload-file.input';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, User } from '../auth/current-user.decorator';

@Resolver(() => FileMetadata)
@UseGuards(AuthGuard)
export class FilesResolver {
  constructor(private readonly filesService: FilesService) {}

  @Mutation(() => FileMetadata)
  async uploadFile(
    @Args('input') uploadFileInput: UploadFileInput,
    @CurrentUser() user: User,
  ): Promise<FileMetadata> {
    return this.filesService.create(user.userId, uploadFileInput);
  }

  @Query(() => FileMetadata, { name: 'fileMetadata', nullable: true })
  async findOne(@Args('fileId') fileId: string): Promise<FileMetadata | null> {
    return this.filesService.findOne(fileId);
  }

  @Query(() => [FileMetadata], { name: 'filesByProject' })
  async findByProject(@Args('projectId') projectId: string): Promise<FileMetadata[]> {
    return this.filesService.findByProject(projectId);
  }

  @Query(() => [FileMetadata], { name: 'myFiles' })
  async findMyFiles(@CurrentUser() user: User): Promise<FileMetadata[]> {
    return this.filesService.findByUser(user.userId);
  }

  @Mutation(() => Boolean)
  async deleteFile(@Args('fileId') fileId: string): Promise<boolean> {
    return this.filesService.delete(fileId);
  }
}
