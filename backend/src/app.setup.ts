import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Общие настройки приложения: используются и в main.ts, и в e2e-тестах */
export function setupApp(app: INestApplication) {
  // Проверка входных данных по DTO для каждого запроса:
  // whitelist — выкинуть поля, которых нет в DTO;
  // forbidNonWhitelisted — и вернуть 400, если такие поля прислали;
  // transform — превратить тело запроса в экземпляр DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  return app;
}
