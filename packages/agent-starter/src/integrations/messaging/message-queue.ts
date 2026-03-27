import { logger } from "../../monitoring/logger";
import { metrics } from "../../monitoring/metrics";

export interface Message<T = unknown> {
  id: string;
  type: string;
  payload: T;
  timestamp: string;
  retries?: number;
}

export type MessageHandler<T = unknown> = (message: Message<T>) => Promise<void>;

/**
 * In-process message queue.
 *
 * For production, replace this with a real queue adapter
 * (SQS, Redis Streams, RabbitMQ, etc.) by implementing the same interface.
 */
export class MessageQueue {
  private handlers = new Map<string, MessageHandler[]>();
  private queue: Message[] = [];
  private processing = false;

  subscribe<T = unknown>(type: string, handler: MessageHandler<T>): void {
    const existing = this.handlers.get(type) ?? [];
    this.handlers.set(type, [...existing, handler as MessageHandler]);
    logger.debug({ type }, "Message handler registered");
  }

  async publish<T = unknown>(type: string, payload: T): Promise<void> {
    const message: Message<T> = {
      id: crypto.randomUUID(),
      type,
      payload,
      timestamp: new Date().toISOString(),
      retries: 0,
    };

    this.queue.push(message as Message);
    metrics.increment("messages_published", { type });
    logger.debug({ messageId: message.id, type }, "Message published");

    if (!this.processing) {
      await this.drain();
    }
  }

  private async drain(): Promise<void> {
    this.processing = true;
    while (this.queue.length > 0) {
      const message = this.queue.shift()!;
      await this.dispatch(message);
    }
    this.processing = false;
  }

  private async dispatch(message: Message): Promise<void> {
    const handlers = this.handlers.get(message.type) ?? [];
    if (handlers.length === 0) {
      logger.warn({ type: message.type }, "No handlers for message type");
      return;
    }

    for (const handler of handlers) {
      try {
        await handler(message);
        metrics.increment("messages_processed", { type: message.type });
      } catch (err) {
        metrics.increment("messages_failed", { type: message.type });
        logger.error({ messageId: message.id, type: message.type, err }, "Message handler failed");
      }
    }
  }
}

export const queue = new MessageQueue();
