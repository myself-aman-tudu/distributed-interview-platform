import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChallengeDto } from './dto/create-challenge.dto';

@Injectable()
export class ChallengesService {
  constructor(private prisma: PrismaService) {}

  // 1. Interviewer Action: Insert a complete coding challenge problem statement
  async createChallenge(dto: CreateChallengeDto) {
    return this.prisma.codingChallenge.create({
      data: {
        title: dto.title,
        description: dto.description,
        difficulty: dto.difficulty,
        templates: {
          create: dto.templates,
        },
        drivers: {
          create: dto.drivers,
        },
        testCases: {
          create: dto.testCases,
        },
      },
      include: {
        templates: true,
        drivers: true,
        testCases: true,
      },
    });
  }

  // Full detail for interviewer editing
  async getChallengeFullDetail(id: string) {
    const challenge = await this.prisma.codingChallenge.findUnique({
      where: { id },
      include: { templates: true, drivers: true, testCases: true },
    });
    if (!challenge) throw new NotFoundException('Challenge not found');
    return challenge;
  }

  async deleteChallenge(id: string) {
    await this.prisma.codingChallenge.delete({ where: { id } });
    return { message: 'Challenge deleted' };
  }

  // List all challenges (id, title, difficulty only)
  async listChallenges() {
    return this.prisma.codingChallenge.findMany({
      select: { id: true, title: true, difficulty: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  // 2. Candidate Workspace Action: Fetch a clean challenge view filtered by language
  async getChallengeForWorkspace(id: string, language: string) {
    const challenge = await this.prisma.codingChallenge.findUnique({
      where: { id },
      include: {
        templates: {
          where: { language },
        },
        testCases: {
          where: { isSample: true }, // Candidate only gets sample test cases to check against locally
          select: { id: true, input: true, output: true, isSample: true },
        },
      },
    });

    if (!challenge) {
      throw new NotFoundException('Coding challenge not found');
    }

    return challenge;
  }
}