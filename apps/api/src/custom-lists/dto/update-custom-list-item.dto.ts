import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateCustomListItemDto {
  @IsOptional()
  @IsString()
  note?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  position?: number;
}
