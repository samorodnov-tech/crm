import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

async function bootstrap() {
  const app = setupApp(await NestFactory.create(AppModule));

  // Swagger: живая документация API на /docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('CRM веб-студии')
    .setDescription('API для клиентов, заказов и статистики')
    .setVersion('0.3.0')
    // Кнопка Authorize в Swagger: вставляешь токен, и запросы идут с ним
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
