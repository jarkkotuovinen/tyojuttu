import { Module } from '@nestjs/common';
import { FilesService } from './files.service';
import { FilesResolver } from './files.resolver';
import { DynamoDBService } from '../common/dynamodb.service';

@Module({
  providers: [FilesResolver, FilesService, DynamoDBService],
  exports: [FilesService],
})
export class FilesModule {}
