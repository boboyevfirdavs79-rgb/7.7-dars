import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  await NestFactory.createApplicationContext(AppModule);
  console.log("🤖 Fast-food bot ishga tushdi va so'rovlarni kutmoqda...");
}

bootstrap();
