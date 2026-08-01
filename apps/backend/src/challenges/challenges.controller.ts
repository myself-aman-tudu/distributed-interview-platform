import { Controller, Post, Get, Delete, Body, Param, Query } from '@nestjs/common';
import { ChallengesService } from './challenges.service';
import { CreateChallengeDto } from './dto/create-challenge.dto';
import { Roles } from '../auth/roles.decorator';

@Controller('challenges')
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Get()
  listChallenges() {
    return this.challengesService.listChallenges();
  }

  @Post()
  @Roles('INTERVIEWER')
  createChallenge(@Body() dto: CreateChallengeDto) {
    return this.challengesService.createChallenge(dto);
  }

  @Get(':id')
  getWorkspace(
    @Param('id') id: string,
    @Query('language') language: string,
  ) {
    // If no language query param, return full detail (for interviewer editing)
    if (!language) return this.challengesService.getChallengeFullDetail(id);
    return this.challengesService.getChallengeForWorkspace(id, language);
  }

  @Delete(':id')
  @Roles('INTERVIEWER')
  deleteChallenge(@Param('id') id: string) {
    return this.challengesService.deleteChallenge(id);
  }
}