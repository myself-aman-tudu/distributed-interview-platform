import { Controller, Post, Get, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ChallengesService } from './challenges.service';
import { CreateChallengeDto } from './dto/create-challenge.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('challenges')
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Post()
  createChallenge(@Body() dto: CreateChallengeDto) {
    return this.challengesService.createChallenge(dto);
  }

  @Get(':id')
  getWorkspace(
    @Param('id') id: string,
    @Query('language') language: string,
  ) {
    return this.challengesService.getChallengeForWorkspace(id, language);
  }
}