import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { InterviewsModule } from './interviews/interviews.module';
import { ChallengesModule } from './challenges/challenges.module';
import { ExecutionModule } from './execution/execution.module';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, InterviewsModule, ChallengesModule, ExecutionModule], // Registering our global database module
  controllers: [],
  providers: [],
})
export class AppModule {}
