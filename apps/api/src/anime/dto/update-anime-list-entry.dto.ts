import { MediaListStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateAnimeListEntryDto {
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
  @IsDateString()
  startedAt?: string;

  @IsOptional()
  @IsDateString()
  completedAt?: string;
}
