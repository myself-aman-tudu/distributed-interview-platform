import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { AdminService } from './admin.service';
import { Roles } from '../auth/roles.decorator';

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  @Get('announcement')
  getAnnouncement() {
    return this.adminService.getActiveAnnouncement();
  }

  @Post('announcement')
  upsertAnnouncement(@Body('message') message: string) {
    return this.adminService.upsertAnnouncement(message ?? '');
  }

  @Get('users')
  getUsers() {
    return this.adminService.getAllUsers();
  }

  @Patch('users/:id/role')
  updateRole(@Param('id') id: string, @Body('role') role: string) {
    return this.adminService.updateUserRole(id, role);
  }

  @Get('interviews')
  getInterviews() {
    return this.adminService.getAllInterviews();
  }
}
