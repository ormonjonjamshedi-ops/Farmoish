import { Body, Controller, Inject, Post } from '@nestjs/common';
import { PasswordReset } from '../auth/reset.js';
import { Public } from '../access/decorators.js';
import { ApiError } from '../errors.js';
import { field, langFrom, phoneFrom } from '../input.js';
import { CodesService } from './codes.service.js';

@Controller('codes')
export class CodesController {
  constructor(
    @Inject(CodesService) private readonly codes: CodesService,
    @Inject(PasswordReset) private readonly reset: PasswordReset,
  ) {}

  @Post()
  @Public()
  async request(@Body() body: unknown) {
    const purpose = field(body, 'purpose');
    // The admin's code is only sent after the right password, never on request.
    if (purpose !== 'register' && purpose !== 'reset') throw new ApiError(400, 'P28', { field: 'purpose' });
    const phone = phoneFrom(body);
    return purpose === 'reset' ? this.reset.sendCode(phone) : this.codes.request(phone, purpose, langFrom(body));
  }
}
