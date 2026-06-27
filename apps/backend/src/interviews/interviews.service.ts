import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InterviewsService {
  constructor(private prisma: PrismaService) {}

  // Create a new interview room
  async createRoom(interviewerId: string, candidateId: string) {
    const room = await this.prisma.interview.create({
      data: {
        interviewerId,
        candidateId,
        status: 'SCHEDULED', // Default status from our schema
      },
    });
    
    return {
      message: 'Interview room created successfully',
      roomId: room.id,
      link: `/interview/${room.id}` // The frontend will use this link
    };
  }

  // Fetch room details
  async getRoom(roomId: string) {
    const room = await this.prisma.interview.findUnique({
      where: { id: roomId },
      include: {
        interviewer: { select: { name: true, email: true } },
        candidate: { select: { name: true, email: true } },
      }
    });

    if (!room) throw new NotFoundException('Interview room not found');
    return room;
  }
}