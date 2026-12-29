import { Body, Controller, Inject, Post } from '@nestjs/common';
import { Public } from '../access/decorators.js';
import { ApiError } from '../errors.js';
import { field, langFrom, phoneFrom } from '../input.js';
import { CodesService } from './codes.service.js';

@Controller('codes')
export class CodesController {
  constructor(@Inject(CodesService) private readonly codes: CodesService) {}

  @Post()
  @Public()
  async request(@Body() body: unknown) {
    const purpose = field(body, 'purpose');
    // The admin's code is only sent after the right password, never on request.
    if (purpose !== 'register' && purpose !== 'reset') throw new ApiError(400, 'P28', { field: 'purpose' });
    // Who gets a reset SMS is decided with the forgotten-password flow; until then nobody does.
    return this.codes.request(phoneFrom(body), purpose, langFrom(body), { deliver: purpose === 'register' });
  }
}
