// src/bot/services/users.service.ts

import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database.service';

export interface AppUser {
  user_id: number;
  full_name: string;
  phone: string;
  latitude: number;
  longitude: number;
}

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService) {}

  save(user: AppUser): void {
    this.database.db
      .prepare(
        `INSERT INTO users (user_id, full_name, phone, latitude, longitude)
         VALUES (@user_id, @full_name, @phone, @latitude, @longitude)
         ON CONFLICT(user_id) DO UPDATE SET
           full_name = excluded.full_name,
           phone = excluded.phone,
           latitude = excluded.latitude,
           longitude = excluded.longitude`,
      )
      .run(user);
  }

  get(userId: number): AppUser | undefined {
    return this.database.db
      .prepare('SELECT * FROM users WHERE user_id = ?')
      .get(userId) as AppUser | undefined;
  }
}
