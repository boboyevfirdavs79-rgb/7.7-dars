// src/bot/bot.module.ts

import { Module } from '@nestjs/common';
import { BotUpdate } from './bot.update';
import { DatabaseService } from './services/database.service';
import { UsersService } from './services/users.service';
import { OrdersService } from './services/orders.service';
import { CartService } from './services/cart.service';
import { RegistrationStateService } from './services/registration-state.service';

@Module({
  providers: [
    BotUpdate,
    DatabaseService,
    UsersService,
    OrdersService,
    CartService,
    RegistrationStateService,
  ],
})
export class BotModule {}
