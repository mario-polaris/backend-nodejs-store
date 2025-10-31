import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';
import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto } from './dto/add-to-cart.dto';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Cart {
  userId: string;
  items: CartItem[];
  total: number;
}

const CART_TTL = 60 * 60 * 24 * 7; // 7 days

@Injectable()
export class CartService {
  constructor(
    @Inject(REDIS_CLIENT) private redis: Redis,
    private prisma: PrismaService,
  ) {}

  private getCartKey(userId: string): string {
    return `cart:${userId}`;
  }

  async getCart(userId: string): Promise<Cart> {
    const key = this.getCartKey(userId);
    const data = await this.redis.get(key);

    if (!data) {
      return { userId, items: [], total: 0 };
    }

    // Refresh TTL on access to prevent expiry during active session
    await this.redis.expire(key, CART_TTL);

    const items: CartItem[] = JSON.parse(data);
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return { userId, items, total };
  }

  async addToCart(userId: string, dto: AddToCartDto): Promise<Cart> {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }

    if (product.stock < dto.quantity) {
      throw new BadRequestException('Insufficient stock');
    }

    const cart = await this.getCart(userId);
    const existingItem = cart.items.find((i) => i.productId === dto.productId);

    if (existingItem) {
      const newQty = existingItem.quantity + dto.quantity;
      if (product.stock < newQty) {
        throw new BadRequestException('Insufficient stock');
      }
      existingItem.quantity = newQty;
    } else {
      cart.items.push({
        productId: product.id,
        name: product.name,
        price: Number(product.price),
        quantity: dto.quantity,
      });
    }

    await this.saveCart(userId, cart.items);
    return this.getCart(userId);
  }

  async updateCartItem(
    userId: string,
    productId: string,
    quantity: number,
  ): Promise<Cart> {
    const cart = await this.getCart(userId);
    const item = cart.items.find((i) => i.productId === productId);

    if (!item) {
      throw new NotFoundException('Item not in cart');
    }

    if (quantity === 0) {
      return this.removeFromCart(userId, productId);
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || product.stock < quantity) {
      throw new BadRequestException('Insufficient stock');
    }

    item.quantity = quantity;
    await this.saveCart(userId, cart.items);
    return this.getCart(userId);
  }

  async removeFromCart(userId: string, productId: string): Promise<Cart> {
    const cart = await this.getCart(userId);
    cart.items = cart.items.filter((i) => i.productId !== productId);
    await this.saveCart(userId, cart.items);
    return this.getCart(userId);
  }

  async clearCart(userId: string): Promise<void> {
    await this.redis.del(this.getCartKey(userId));
  }

  private async saveCart(userId: string, items: CartItem[]): Promise<void> {
    const key = this.getCartKey(userId);
    if (items.length === 0) {
      await this.redis.del(key);
    } else {
      await this.redis.setex(key, CART_TTL, JSON.stringify(items));
    }
  }
}
