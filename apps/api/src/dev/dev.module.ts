import { Global, Module } from '@nestjs/common';
import { DevController } from './dev.controller';
import { DevSeedService } from './dev-seed.service';
import { DevUserService } from './dev-user.service';

@Global()
@Module({
  controllers: [DevController],
  providers: [DevSeedService, DevUserService],
  exports: [DevUserService],
})
export class DevModule {}
