import type { Role } from '../generated/prisma/enums.js';

/** Что лежит внутри JWT-токена и что получает контроллер как текущего пользователя */
export interface AuthUser {
  sub: number; // id пользователя (sub = subject, стандартное поле JWT)
  email: string;
  name: string;
  role: Role;
}
