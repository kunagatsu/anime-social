import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';
import { OnboardingService } from './onboarding.service';

@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @UseGuards(JwtAuthGuard)
  @Get('options')
  options(@CurrentUserId() userId: string) {
    return this.onboarding.options(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('complete')
  complete(@CurrentUserId() userId: string, @Body() dto: CompleteOnboardingDto) {
    return this.onboarding.complete(userId, dto);
  }
}
