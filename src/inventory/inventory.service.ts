import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InventoryService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('inventory') private inventoryQueue: Queue,
  ) {}

  async checkStock(productId: string, quantity: number): Promise<boolean> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new BadRequestException('Product not found');
    }

    return product.stock >= quantity;
  }

  async reserveStock(productId: string, quantity: number): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || product.stock < quantity) {
      throw new BadRequestException('Insufficient stock');
    }

    await this.prisma.product.update({
      where: { id: productId },
      data: { stock: { decrement: quantity } },
    });
  }

  async releaseStock(productId: string, quantity: number): Promise<void> {
    await this.prisma.product.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });
  }

  async scheduleCartExpiry(userId: string, delayMs: number): Promise<void> {
    await this.inventoryQueue.add(
      'cart-expiry',
      { userId },
      {
        delay: delayMs,
        jobId: `cart-expiry-${userId}`,
        removeOnComplete: true,
      },
    );
  }

  async cancelCartExpiry(userId: string): Promise<void> {
    const job = await this.inventoryQueue.getJob(`cart-expiry-${userId}`);
    if (job) {
      await job.remove();
    }
  }

  async scheduleOrderNotification(
    orderId: string,
    type: 'confirmation' | 'shipped' | 'delivered',
  ): Promise<void> {
    await this.inventoryQueue.add(
      'order-notification',
      { orderId, type },
      { removeOnComplete: true },
    );
  }
}
