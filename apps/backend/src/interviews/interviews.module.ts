import { Module } from '@nestjs/common';
import { InterviewsService } from './interviews.service';
import { InterviewsController } from './interviews.controller';
import { InterviewsGateway } from './interviews.gateway';

@Module({
  providers: [InterviewsService, InterviewsGateway],
  controllers: [InterviewsController],
  exports: [InterviewsGateway]
})
export class InterviewsModule {}
