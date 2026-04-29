import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DynamoDBService } from '../common/dynamodb.service';
import { FileMetadata } from './entities/file-metadata.entity';
import { UploadFileInput } from './dto/upload-file.input';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FilesService {
  private tableName: string;

  constructor(
    private dynamoDBService: DynamoDBService,
    private configService: ConfigService,
  ) {
    this.tableName = this.configService.get<string>(
      'dynamodb.fileMetadataTable',
    );
  }

  async create(
    userId: string,
    uploadFileInput: UploadFileInput,
  ): Promise<FileMetadata> {
    const now = new Date().toISOString();
    const fileMetadata: FileMetadata = {
      fileId: uuidv4(),
      ...uploadFileInput,
      uploadedBy: userId,
      uploadedAt: now,
    };

    await this.dynamoDBService.put(this.tableName, fileMetadata);

    return fileMetadata;
  }

  async findOne(fileId: string): Promise<FileMetadata | null> {
    const item = await this.dynamoDBService.get(this.tableName, { fileId });
    return item as FileMetadata | null;
  }

  async findByProject(projectId: string): Promise<FileMetadata[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      IndexName: 'projectId-uploadedAt-index',
      KeyConditionExpression: 'projectId = :projectId',
      ExpressionAttributeValues: {
        ':projectId': projectId,
      },
      ScanIndexForward: false,
    });

    return items as FileMetadata[];
  }

  async findByUser(userId: string): Promise<FileMetadata[]> {
    const items = await this.dynamoDBService.query({
      TableName: this.tableName,
      IndexName: 'uploadedBy-uploadedAt-index',
      KeyConditionExpression: 'uploadedBy = :uploadedBy',
      ExpressionAttributeValues: {
        ':uploadedBy': userId,
      },
      ScanIndexForward: false,
    });

    return items as FileMetadata[];
  }

  async delete(fileId: string): Promise<boolean> {
    await this.dynamoDBService.delete(this.tableName, { fileId });
    return true;
  }
}
