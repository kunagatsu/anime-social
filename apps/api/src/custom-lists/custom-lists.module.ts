import { Module } from '@nestjs/common';
import { CustomListsController } from './custom-lists.controller';
import { CustomListsService } from './custom-lists.service';
import { DbModule } from '../db/db.module';
import { DevModule } from '../dev/dev.module';

@Module({
  imports: [DbModule, DevModule],
  controllers: [CustomListsController],
  providers: [CustomListsService],
})
export class CustomListsModule {}
