import { Module } from '@nestjs/common';
import { AnilistClient } from '../anime/providers/anilist.client';
import { MediaImportController } from './media-import.controller';
import { MediaImportService } from './media-import.service';

@Module({
  controllers: [MediaImportController],
  providers: [MediaImportService, AnilistClient],
  exports: [MediaImportService],
})
export class MediaImportModule {}
