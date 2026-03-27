import { Module } from '@nestjs/common';
import { AnimeImportController } from './anime-import.controller';
import { MangaImportController } from './manga-import.controller';
import { MediaImportModule } from '../media/media-import.module';

@Module({
  imports: [MediaImportModule],
  controllers: [AnimeImportController, MangaImportController],
})
export class AnimeImportModule {}
