import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { InterviewsModule } from './interviews/interviews.module';
import { ChallengesModule } from './challenges/challenges.module';
import { ExecutionModule } from './execution/execution.module';
import { AdminModule } from './admin/admin.module';
import { CollabModule } from './collab/collab.module';
import { RedisModule } from './redis/redis.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, InterviewsModule, ChallengesModule, ExecutionModule, AdminModule, CollabModule, RedisModule],
  controllers: [],
  providers: [
    // Order matters: JWT first to populate req.user, then Roles checks it
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
