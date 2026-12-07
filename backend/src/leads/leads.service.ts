import { Injectable } from '@nestjs/common';
import { ClientSource, type ServiceType } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';

const SERVICE_TITLE: Record<ServiceType, string> = {
  SITE: 'сайт',
  APP: 'приложение',
  BOT: 'Telegram-бот',
  AUTOMATION: 'автоматизация',
  SUPPORT: 'поддержка',
  OTHER: 'другое',
};

type ContactFields = { email?: string; phone?: string; telegram?: string };

/** Клиент пишет контакт одной строкой: понимаем, что это — почта, телефон или ник */
export function parseContact(contact: string): ContactFields {
  const value = contact.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { email: value };
  if (/^@[A-Za-z0-9_]{3,32}$/.test(value)) return { telegram: value };
  if (/^\+?[\d\s()-]{7,20}$/.test(value)) return { phone: value };
  return {}; // непонятный формат останется в описании заказа
}

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Заявка = клиент + новый заказ в статусе NEW.
   * Повторная заявка того же человека добавляет заказ к уже существующему клиенту
   */
  async create(dto: CreateLeadDto) {
    const contact = parseContact(dto.contact);
    const fields = {
      ...contact,
      ...(dto.username && { telegram: `@${dto.username}` }),
    };
    const telegramUserId = BigInt(dto.telegramUserId);

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.client.findUnique({
        where: { telegramUserId },
        select: { id: true },
      });
      const client = await tx.client.upsert({
        where: { telegramUserId },
        // Имя не трогаем: менеджер мог его уточнить. Контакты обновляем на свежие
        update: fields,
        create: {
          ...fields,
          telegramUserId,
          name: dto.name,
          source: ClientSource.TELEGRAM,
        },
      });

      const details = [
        dto.description,
        dto.budget && `Бюджет: ${dto.budget}`,
        `Контакт из заявки: ${dto.contact}`,
      ];
      const order = await tx.order.create({
        data: {
          title: `Заявка из бота: ${SERVICE_TITLE[dto.service]}`,
          description: details.filter(Boolean).join('\n\n'),
          service: dto.service,
          clientId: client.id,
          // Постоянного клиента ведёт его менеджер, нового — распределит админ
          managerId: client.managerId,
        },
      });

      return {
        clientId: client.id,
        orderId: order.id,
        newClient: existing === null,
      };
    });
  }
}
