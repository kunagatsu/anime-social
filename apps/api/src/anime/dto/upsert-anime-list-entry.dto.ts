import { MediaListStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpsertAnimeListEntryDto {
  @IsEnum(MediaListStatus)
  status!: MediaListStatus;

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
}
