import { Controller, Get } from '@nestjs/common';
import { AdminService } from './admin.service';
import { Public } from '../auth/public.decorator';

@Controller('announcement')
export class PublicAnnouncementController {
  constructor(private readonly adminService: AdminService) {}

  @Public()
  @Get()
  get() {
    return this.adminService.getActiveAnnouncement();
  }
}
