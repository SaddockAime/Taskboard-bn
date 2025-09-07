import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignTaskDto {
  @ApiProperty({ example: 'user-uuid', description: 'User ID to assign the task to' })
  @IsUUID()
  assigneeId: string;
}
