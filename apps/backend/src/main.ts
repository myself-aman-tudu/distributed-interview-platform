import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Enable CORS so your Next.js frontend can communicate with this API
  app.enableCors();

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();