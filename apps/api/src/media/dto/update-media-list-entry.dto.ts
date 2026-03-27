import { MediaListStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateMediaListEntryDto {
  @IsOptional()
  @IsEnum(MediaListStatus)
  status?: MediaListStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  progress?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  score?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  startedAt?: string;

  @IsOptional()
  completedAt?: string;
}
