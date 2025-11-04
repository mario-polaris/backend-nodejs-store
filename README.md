# Storefront API

A NestJS backend API for a digital storefront with products, cart, checkout, orders, payments, and admin functionality.

## Tech Stack

- **Framework:** NestJS with TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Cache:** Redis for cart storage
- **Queue:** BullMQ for background jobs
- **Payments:** Stripe (test mode)
- **Auth:** JWT with refresh token rotation

## Features

- **Auth:** Registration, login, JWT access/refresh tokens, role-based access (customer/admin)
- **Products:** CRUD operations, search, category filtering, cursor-based pagination
- **Cart:** Redis-backed cart with TTL, stock validation
- **Orders:** Checkout from cart, order state machine (pending → paid → shipped → delivered)
- **Payments:** Stripe payment intents, webhook handling
- **Admin:** Dashboard stats, order management

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL
- Redis
- Stripe account (test mode)

### Setup

1. Clone the repository

2. Install dependencies:
```bash
npm install
```

3. Copy environment file:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration

5. Generate Prisma client:
```bash
npx prisma generate
```

6. Run migrations:
```bash
npx prisma migrate dev
```

7. Start the server:
```bash
npm run start:dev
```

### Docker

Run with Docker Compose:

```bash
docker-compose up -d
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh tokens
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - List products (with search, filter, pagination)
- `GET /api/products/:id` - Get product
- `POST /api/products` - Create product (admin)
- `PATCH /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

### Categories
- `GET /api/categories` - List categories
- `GET /api/categories/:id` - Get category
- `POST /api/categories` - Create category (admin)
- `PATCH /api/categories/:id` - Update category (admin)
- `DELETE /api/categories/:id` - Delete category (admin)

### Cart
- `GET /api/cart` - Get cart
- `POST /api/cart/items` - Add item to cart
- `PATCH /api/cart/items/:productId` - Update item quantity
- `DELETE /api/cart/items/:productId` - Remove item
- `DELETE /api/cart` - Clear cart

### Orders
- `POST /api/orders` - Create order from cart
- `GET /api/orders` - List user orders
- `GET /api/orders/:id` - Get order
- `POST /api/orders/:id/cancel` - Cancel order

### Payments
- `POST /api/payments/create-intent/:orderId` - Create payment intent
- `POST /api/payments/webhook` - Stripe webhook handler

### Admin
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/orders` - List all orders
- `GET /api/admin/orders/:id` - Get order
- `PATCH /api/admin/orders/:id/status` - Update order status

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Project Structure

```
src/
├── admin/          # Admin module
├── auth/           # Authentication module
├── cart/           # Shopping cart module
├── categories/     # Product categories module
├── common/         # Shared guards, decorators, etc.
├── inventory/      # Inventory and job queue module
├── orders/         # Orders module
├── payments/       # Stripe payments module
├── prisma/         # Prisma service
├── products/       # Products module
└── redis/          # Redis module
```

## License

MIT
