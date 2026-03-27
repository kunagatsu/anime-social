import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@anime-social/db';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../db/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

function shapeUser(u: {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  accentColor: string | null;
  onboardingCompleted: boolean;
}) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bannerUrl: u.bannerUrl,
    accentColor: u.accentColor,
    onboardingCompleted: u.onboardingCompleted,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private signAccessToken(userId: string) {
    return this.jwt.sign({ sub: userId });
  }

  async register(dto: RegisterDto) {
    const username = dto.username.trim().toLowerCase();
    const email = dto.email.trim().toLowerCase();
    const displayName = dto.displayName?.trim() ?? null;

    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      const user = await this.prisma.user.create({
        data: {
          username,
          email,
          passwordHash,
          displayName,
          bio: null,
          avatarUrl: null,
          bannerUrl: null,
          accentColor: null,
          onboardingCompleted: false,
          onboardingCompletedAt: null,
        },
        select: {
          id: true,
          username: true,
          email: true,
          displayName: true,
          avatarUrl: true,
          bannerUrl: true,
          accentColor: true,
          onboardingCompleted: true,
        },
      });

      const accessToken = this.signAccessToken(user.id);
      return { accessToken, user: shapeUser(user) };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Username or email already exists');
      }
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        username: true,
        email: true,
        passwordHash: true,
        displayName: true,
        avatarUrl: true,
        bannerUrl: true,
        accentColor: true,
        onboardingCompleted: true,
      },
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const accessToken = this.signAccessToken(user.id);
    const { passwordHash: _ph, ...rest } = user;
    return { accessToken, user: shapeUser(rest) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        bannerUrl: true,
        accentColor: true,
        onboardingCompleted: true,
      },
    });
    if (!user) throw new UnauthorizedException('Invalid token');
    return { user: shapeUser(user) };
  }
}
