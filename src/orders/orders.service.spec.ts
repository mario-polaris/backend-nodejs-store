import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { CartService } from '../cart/cart.service';
import { OrderStatus } from '@prisma/client';

describe('OrdersService', () => {
  let service: OrdersService;

  const mockOrder = {
    id: 'order-1',
    userId: 'user-1',
    status: OrderStatus.PENDING,
    total: 199.98,
    items: [
      { id: 'item-1', productId: 'prod-1', quantity: 2, price: 99.99 },
    ],
  };

  const mockCart = {
    userId: 'user-1',
    items: [
      { productId: 'prod-1', name: 'Product', price: 99.99, quantity: 2 },
    ],
    total: 199.98,
  };

  const mockPrismaService = {
    order: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn(mockPrismaService)),
  };

  const mockCartService = {
    getCart: jest.fn(),
    clearCart: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: CartService, useValue: mockCartService },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    jest.clearAllMocks();
  });

  describe('createFromCart', () => {
    it('should throw BadRequestException if cart is empty', async () => {
      mockCartService.getCart.mockResolvedValue({ items: [], total: 0 });

      await expect(service.createFromCart('user-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should create order from cart', async () => {
      mockCartService.getCart.mockResolvedValue(mockCart);
      mockPrismaService.product.findUnique.mockResolvedValue({ stock: 10 });
      mockPrismaService.order.create.mockResolvedValue(mockOrder);

      const result = await service.createFromCart('user-1');

      expect(result).toEqual(mockOrder);
      expect(mockCartService.clearCart).toHaveBeenCalledWith('user-1');
    });
  });

  describe('findOne', () => {
    it('should return order if found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      const result = await service.findOne('order-1');

      expect(result).toEqual(mockOrder);
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(service.findOne('999')).rejects.toThrow(NotFoundException);
    });

    it('should throw if user id does not match', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      await expect(service.findOne('order-1', 'other-user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.order.update.mockResolvedValue({
        ...mockOrder,
        status: OrderStatus.PAID,
      });

      const result = await service.updateStatus('order-1', OrderStatus.PAID);

      expect(result.status).toBe(OrderStatus.PAID);
    });

    it('should throw for invalid status transition', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue({
        ...mockOrder,
        status: OrderStatus.DELIVERED,
      });

      await expect(
        service.updateStatus('order-1', OrderStatus.PENDING),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cancel', () => {
    it('should cancel pending order', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.order.update.mockResolvedValue({
        ...mockOrder,
        status: OrderStatus.CANCELLED,
      });

      await service.cancel('order-1', 'user-1');

      expect(mockPrismaService.product.update).toHaveBeenCalled();
    });

    it('should throw if order is not pending', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue({
        ...mockOrder,
        status: OrderStatus.PAID,
      });

      await expect(service.cancel('order-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
