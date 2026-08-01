import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ── Announcements ──────────────────────────────────────────────────────────

  async getActiveAnnouncement() {
    return this.prisma.announcement.findFirst({
      where: { active: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async upsertAnnouncement(message: string) {
    // Deactivate all existing, then create a new one
    await this.prisma.announcement.updateMany({
      where: { active: true },
      data: { active: false },
    });
    if (!message.trim()) return { message: 'Announcement cleared' };
    return this.prisma.announcement.create({
      data: { message: message.trim(), active: true },
    });
  }

  // ── Users ──────────────────────────────────────────────────────────────────

  async getAllUsers() {
    return this.prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateUserRole(userId: string, role: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
      select: { id: true, name: true, email: true, role: true },
    });
  }

  // ── Interviews ─────────────────────────────────────────────────────────────

  async getAllInterviews() {
    return this.prisma.interview.findMany({
      include: {
        interviewer: { select: { name: true, email: true } },
        candidate:   { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Stats ──────────────────────────────────────────────────────────────────

  async getStats() {
    const [users, interviews, questions] = await Promise.all([
      this.prisma.user.groupBy({ by: ['role'], _count: true }),
      this.prisma.interview.count(),
      this.prisma.codingChallenge.count(),
    ]);
    return { users, interviews, questions };
  }
}
