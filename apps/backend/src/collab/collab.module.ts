import { Module } from '@nestjs/common';
import { CollabController } from './collab.controller';

@Module({
  controllers: [CollabController],
})
export class CollabModule {}
