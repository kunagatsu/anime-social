import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AnimeModule } from './anime/anime.module';
import { AuthModule } from './auth/auth.module';
import { DbModule } from './db/db.module';
import { DevModule } from './dev/dev.module';
import { FeedModule } from './feed/feed.module';
import { HealthModule } from './health/health.module';
import { PostsModule } from './posts/posts.module';
import { ProfileModule } from './profile/profile.module';
import { CustomListsModule } from './custom-lists/custom-lists.module';
import { UsersModule } from './users/users.module';
import { AnimeImportModule } from './import/anime/anime-import.module';
import { MediaImportModule } from './import/media/media-import.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { ActivityModule } from './activity/activity.module';
import { MediaModule } from './media/media.module';
import { MangaModule } from './manga/manga.module';
import { CharactersModule } from './characters/characters.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    DbModule,
    HealthModule,
    DevModule,
    FeedModule,
    ProfileModule,
    AuthModule,
    UsersModule,
    CustomListsModule,
    AnimeModule,
    MediaModule,
    MangaModule,
    CharactersModule,
    AnimeImportModule,
    MediaImportModule,
    OnboardingModule,
    ActivityModule,
    PostsModule,
  ],
})
export class AppModule {}
