import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

async function bootstrap() {
  const app = setupApp(await NestFactory.create(AppModule));

  // CORS: браузер пустит фронтенд с другого адреса к API только если сервер это разрешил.
  // Список адресов через запятую, по умолчанию — dev-сервер Vite
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
  });

  // Swagger: живая документация API на /docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('CRM веб-студии')
    .setDescription('API для клиентов, заказов и статистики')
    .setVersion('0.3.0')
    // Кнопка Authorize в Swagger: вставляешь токен, и запросы идут с ним
    .addBearerAuth()
    // Ключ Telegram-бота для POST /leads
    .addApiKey({ type: 'apiKey', in: 'header', name: 'X-Api-Key' }, 'leads-key')
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
