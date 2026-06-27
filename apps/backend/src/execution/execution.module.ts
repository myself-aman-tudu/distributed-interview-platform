import { Module } from '@nestjs/common';
import { ExecutionService } from './execution.service';
import { ExecutionController } from './execution.controller';
import { InterviewsModule } from '../interviews/interviews.module';

@Module({
  imports: [InterviewsModule],
  providers: [ExecutionService],
  controllers: [ExecutionController]
})
export class ExecutionModule {}
