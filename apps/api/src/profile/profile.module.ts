import { Module } from '@nestjs/common';
import { ActivityModule } from '../activity/activity.module';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';

@Module({
  imports: [ActivityModule],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class ProfileModule {}
