import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateCustomListItemDto {
  @IsString()
  mediaId!: string;

  // Compatibility (pre-media-unification): `animeId` is accepted and treated as `mediaId`.
  @IsOptional()
  @IsString()
  animeId?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  position?: number;
}
