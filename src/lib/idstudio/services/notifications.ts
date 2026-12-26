export type NotificationChannel = 'email' | 'in_app' | 'sms' | 'whatsapp'

export interface NotificationMessage {
  organizationId: string
  userId?: string
  channel: NotificationChannel
  title: string
  body: string
  metadata?: Record<string, unknown>
}

export interface NotificationProvider {
  send(message: NotificationMessage): Promise<void>
}

export class InAppNotificationProvider implements NotificationProvider {
  constructor(private create: (msg: NotificationMessage) => Promise<void>) {}
  async send(message: NotificationMessage): Promise<void> {
    await this.create(message)
  }
}

export class ConsoleEmailProvider implements NotificationProvider {
  async send(message: NotificationMessage): Promise<void> {
    if (message.channel !== 'email') return
    console.info('[idstudio.email]', message.title, message.body)
  }
}

export async function dispatchNotification(
  providers: NotificationProvider[],
  message: NotificationMessage,
) {
  await Promise.all(providers.map((p) => p.send(message)))
}
