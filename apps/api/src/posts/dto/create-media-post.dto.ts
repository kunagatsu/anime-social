import { PostCategory } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateMediaPostDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  content?: string;

  @IsOptional()
  @IsString()
  mediaId?: string;

  // Compatibility (pre-media-unification): `animeId` is accepted and treated as `mediaId`.
  @IsOptional()
  @IsString()
  animeId?: string;

  @IsOptional()
  @IsString()
  characterId?: string;

  @IsOptional()
  @IsEnum(PostCategory)
  category?: PostCategory;
}
