import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { Job } from 'bullmq';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';
import { REDIS_CLIENT } from '../../redis/redis.module';

interface CartExpiryJob {
  userId: string;
}

interface OrderNotificationJob {
  orderId: string;
  type: 'confirmation' | 'shipped' | 'delivered';
}

@Processor('inventory')
export class InventoryProcessor extends WorkerHost {
  constructor(
    private prisma: PrismaService,
    @Inject(REDIS_CLIENT) private redis: Redis,
  ) {
    super();
  }

  async process(job: Job<CartExpiryJob | OrderNotificationJob>) {
    switch (job.name) {
      case 'cart-expiry':
        return this.handleCartExpiry(job.data as CartExpiryJob);
      case 'order-notification':
        return this.handleOrderNotification(job.data as OrderNotificationJob);
      default:
        console.log(`Unknown job type: ${job.name}`);
    }
  }

  private async handleCartExpiry(data: CartExpiryJob) {
    const cartKey = `cart:${data.userId}`;
    const cartData = await this.redis.get(cartKey);

    if (!cartData) {
      return; // Cart already cleared
    }

    // Cart expired - just delete it
    // Stock was already checked at add time, no reservation to release
    await this.redis.del(cartKey);

    console.log(`Cart expired for user ${data.userId}`);
  }

  private async handleOrderNotification(data: OrderNotificationJob) {
    const order = await this.prisma.order.findUnique({
      where: { id: data.orderId },
      include: { user: true },
    });

    if (!order) {
      return;
    }

    // In a real app, this would send an email
    // For now, just log it
    const messages = {
      confirmation: `Order ${order.id} confirmed for ${order.user.email}`,
      shipped: `Order ${order.id} shipped for ${order.user.email}`,
      delivered: `Order ${order.id} delivered for ${order.user.email}`,
    };

    console.log(`[EMAIL] ${messages[data.type]}`);
  }
}
