import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {}

  async register(dto: any) {
    const { email, password, name, role } = dto;

    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new BadRequestException('Email already in use');

    const hashedPassword = await bcrypt.hash(password, 10);

    // Only allow CANDIDATE or INTERVIEWER on self-registration; ADMIN must be seeded manually
    const assignedRole = role === 'INTERVIEWER' ? 'INTERVIEWER' : 'CANDIDATE';

    const user = await this.prisma.user.create({
      data: { email, name, password: hashedPassword, role: assignedRole },
    });

    return { message: 'User registered successfully', userId: user.id };
  }

  async login(dto: any) {
    const { email, password } = dto;

    // 1. Find the user
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 2. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // 3. Generate JWT Token
    const payload = { sub: user.id, email: user.email, role: user.role };
    const access_token = await this.jwtService.signAsync(payload);

    return {
      message: 'Login successful',
      access_token,
      role: user.role,
      name: user.name,
      email: user.email,
    };
  }
}