import { Controller, Post, Body, Get, UseGuards, Req} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register') 
  register(@Body() dto: any) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: any) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard) // This acts as the bouncer
  getProfile(@Req() req: any) {
    // Because of the JwtStrategy, req.user now contains the authenticated user's details
    return {
      message: 'You have accessed a protected route!',
      user: req.user,
    };
  }
}