import { Module, type DynamicModule, type Type } from '@nestjs/common';
import { APP_GUARD, DiscoveryModule } from '@nestjs/core';
import { AccessGuard } from './access/access.guard.js';
import { AdminController } from './admin/admin.controller.js';
import { Blocking } from './admin/blocking.js';
import { Months } from './admin/months.js';
import { Decisions } from './admin/decisions.js';
import { AdminQueries } from './admin/queries.js';
import { Resend } from './admin/resend.js';
import { DecisionSms } from './admin/sms.js';
import { LoginAttempts } from './auth/attempts.js';
import { AuthController } from './auth/auth.controller.js';
import { PasswordReset } from './auth/reset.js';
import { ResetController } from './auth/reset.controller.js';
import { Sessions } from './auth/sessions.js';
import { Logos } from './me/logo.js';
import { NoticesController } from './notices/notices.controller.js';
import { Notices } from './notices/notices.js';
import { Answers } from './orders/answers.js';
import { Changing } from './orders/change.js';
import { Claims } from './orders/claims.js';
import { FirmOrdersController } from './orders/firm-orders.controller.js';
import { Orders } from './orders/read.js';
import { Sending } from './orders/send.js';
import { ShopOrdersController } from './orders/shop-orders.controller.js';
import { MeController } from './me/me.controller.js';
import { CodesController } from './codes/codes.controller.js';
import { CodesService } from './codes/codes.service.js';
import { ProductsController } from './products/products.controller.js';
import { ProductsService } from './products/products.service.js';
import { RegisterController } from './register/register.controller.js';
import { RegisterService } from './register/register.service.js';
import { Tickets } from './register/tickets.js';
import { ShopController } from './shop/shop.controller.js';
import { ShopFirms } from './shop/firms.js';
import { Baskets } from './shop/basket.js';
import type { Config } from './config.js';
import type { Db } from './db/database.js';
import { FilesController } from './files/files.controller.js';
import { FILES, type FileStore } from './files/store.js';
import { CLOCK, type Clock } from './ports/clock.js';
import { SMS, type SmsSender } from './ports/sms.js';
import { CONFIG, DB } from './tokens.js';

export interface Ports { config: Config; db: Db; clock: Clock; sms: SmsSender; files: FileStore }

@Module({})
export class AppModule {
  static register(ports: Ports, controllers: Type[] = []): DynamicModule {
    return {
      module: AppModule,
      imports: [DiscoveryModule],
      controllers: [CodesController, RegisterController, AuthController, MeController, AdminController, ResetController, FilesController, ProductsController, ShopController, ShopOrdersController, FirmOrdersController, NoticesController, ...controllers],
      providers: [
        { provide: CONFIG, useValue: ports.config },
        { provide: DB, useValue: ports.db },
        { provide: CLOCK, useValue: ports.clock },
        { provide: SMS, useValue: ports.sms },
        { provide: FILES, useValue: ports.files },
        { provide: APP_GUARD, useClass: AccessGuard },
        CodesService,
        Tickets,
        Sessions,
        LoginAttempts,
        PasswordReset,
        AdminQueries,
        Decisions,
        DecisionSms,
        Resend,
        RegisterService,
        Logos,
        ProductsService,
        ShopFirms,
        Baskets,
        Sending,
        Orders,
        Changing,
        Answers,
        Claims,
        Blocking,
        Months,
        Notices,
      ],
    };
  }
}
