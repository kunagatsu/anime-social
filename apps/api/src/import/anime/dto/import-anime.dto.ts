import { IsInt, Min } from 'class-validator';

export class ImportAnimeDto {
  @IsInt()
  @Min(1)
  externalId!: number;
}
