import { ArrayMaxSize, IsArray, IsOptional, IsString } from 'class-validator';

export class CompleteOnboardingDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  mediaIds?: string[];

  // Compatibility (pre-media-unification): accepted and treated as `mediaIds`.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  animeIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  followUserIds?: string[];
}
