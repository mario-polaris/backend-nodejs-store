import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health', () => {
    it('/api/health (GET)', () => {
      return request(app.getHttpServer())
        .get('/api/health')
        .expect(200)
        .expect((res) => {
          expect(res.body.status).toBe('ok');
          expect(res.body.timestamp).toBeDefined();
        });
    });
  });

  describe('Auth', () => {
    it('/api/auth/register (POST) - should validate dto', () => {
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'invalid' })
        .expect(400);
    });

    it('/api/auth/login (POST) - should validate dto', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({})
        .expect(400);
    });

    it('/api/auth/me (GET) - should require auth', () => {
      return request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });
  });

  describe('Products', () => {
    it('/api/products (GET) - should return products list', () => {
      return request(app.getHttpServer())
        .get('/api/products')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('items');
          expect(res.body).toHaveProperty('nextCursor');
        });
    });

    it('/api/products (POST) - should require admin auth', () => {
      return request(app.getHttpServer())
        .post('/api/products')
        .send({ name: 'Test', price: 10, sku: 'TEST', categoryId: '1' })
        .expect(401);
    });
  });

  describe('Categories', () => {
    it('/api/categories (GET) - should return categories list', () => {
      return request(app.getHttpServer())
        .get('/api/categories')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });
  });

  describe('Cart', () => {
    it('/api/cart (GET) - should require auth', () => {
      return request(app.getHttpServer()).get('/api/cart').expect(401);
    });
  });

  describe('Orders', () => {
    it('/api/orders (GET) - should require auth', () => {
      return request(app.getHttpServer()).get('/api/orders').expect(401);
    });
  });

  describe('Admin', () => {
    it('/api/admin/dashboard (GET) - should require admin auth', () => {
      return request(app.getHttpServer())
        .get('/api/admin/dashboard')
        .expect(401);
    });
  });
});
