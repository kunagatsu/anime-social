import { MediaType } from '@prisma/client';
import { IsEnum, IsInt, Min } from 'class-validator';

export class ImportMediaDto {
  @IsEnum(MediaType)
  type!: MediaType;

  @IsInt()
  @Min(1)
  externalId!: number;
}
