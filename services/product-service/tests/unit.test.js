const request = require('supertest');

// Mock de las dependencias externas
jest.mock('pg', () => {
    const mockPool = {
        query: jest.fn(),
        connect: jest.fn(),
    };
    return { Pool: jest.fn(() => mockPool) };
});

jest.mock('redis', () => ({
    createClient: jest.fn(() => ({
        connect: jest.fn(),
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue('OK'),
        del: jest.fn().mockResolvedValue(1),
        ping: jest.fn().mockResolvedValue('PONG'),
        on: jest.fn(),
    })),
}));

describe('Product Service', () => {
    let app;

    beforeAll(() => {
        const { app: expressApp } = require('../src/app');
        app = expressApp;
    });

    describe('GET /health', () => {
        it('should return health status', async () => {
            const res = await request(app).get('/health');
            expect(res.statusCode).toBe(200);
            expect(res.body).toHaveProperty('status');
            expect(res.body).toHaveProperty('timestamp');
            expect(res.body).toHaveProperty('services');
        });
    });

    describe('POST /products', () => {
        it('should create a new product', async () => {
            const { Pool } = require('pg');
            const mockPool = new Pool();
            mockPool.query.mockResolvedValueOnce({
                rows: [{ id: 1, name: 'Test Product', price: 9.99, description: 'A test product', created_at: new Date().toISOString() }],
            });

            const res = await request(app)
                .post('/products')
                .send({ name: 'Test Product', price: 9.99, description: 'A test product' });

            expect(res.statusCode).toBe(201);
            expect(res.body).toHaveProperty('id');
            expect(res.body.name).toBe('Test Product');
        });
    });

    describe('GET /products/:id', () => {
        it('should return 404 for non-existent product', async () => {
            const { Pool } = require('pg');
            const mockPool = new Pool();
            mockPool.query.mockResolvedValueOnce({ rows: [] });

            const res = await request(app).get('/products/999');
            expect(res.statusCode).toBe(404);
        });
    });

    describe('GET /products', () => {
        it('should return list of products', async () => {
            const { Pool } = require('pg');
            const mockPool = new Pool();
            mockPool.query.mockResolvedValueOnce({
                rows: [
                    { id: 1, name: 'Product 1', price: 10.00, created_at: new Date().toISOString() },
                    { id: 2, name: 'Product 2', price: 20.00, created_at: new Date().toISOString() }
                ],
            });

            const res = await request(app).get('/products');
            expect(res.statusCode).toBe(200);
            expect(res.body).toHaveProperty('data');
        });
    });
});
