import { Controller, Post, Get, Body, Param, UseGuards, Req } from '@nestjs/common';
import { InterviewsService } from './interviews.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard) // Protects all routes in this controller
@Controller('interviews')
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Post('create')
  createRoom(@Req() req: any, @Body('candidateId') candidateId: string) {
    // req.user.id comes from the JWT token (the person creating the room)
    return this.interviewsService.createRoom(req.user.id, candidateId);
  }

  @Get(':id')
  getRoom(@Param('id') roomId: string) {
    return this.interviewsService.getRoom(roomId);
  }
}