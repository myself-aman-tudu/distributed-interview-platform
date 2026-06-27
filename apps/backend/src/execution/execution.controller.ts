import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ExecutionService, TestResult } from './execution.service'; // Import TestResult here
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('execution')
export class ExecutionController {
  constructor(private readonly executionService: ExecutionService) {}

  @Post('submit')
  async submitCode(
    @Body('challengeId') challengeId: string,
    @Body('code') code: string,
    @Body('language') language: string,
    @Body('roomId') roomId?: string,
  ): Promise<{ success: boolean; summary: string; testResults: TestResult[] }> { // Explicit return type
    return this.executionService.executeSubmission(challengeId, code, language);
  }
}