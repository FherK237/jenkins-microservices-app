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

jest.mock('amqplib', () => ({
    connect: jest.fn().mockResolvedValue({
        createChannel: jest.fn().mockResolvedValue({
            assertQueue: jest.fn(),
            sendToQueue: jest.fn(),
        }),
    }),
}));

describe('User Service', () => {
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

    describe('POST /users', () => {
        it('should create a new user', async () => {
            const { Pool } = require('pg');
            const mockPool = new Pool();
            mockPool.query.mockResolvedValueOnce({
                rows: [{ id: 1, name: 'Test User', email: 'test@test.com', created_at: new Date().toISOString() }],
            });

            const res = await request(app)
                .post('/users')
                .send({ name: 'Test User', email: 'test@test.com' });

            expect(res.statusCode).toBe(201);
            expect(res.body).toHaveProperty('id');
            expect(res.body.name).toBe('Test User');
        });
    });

    describe('GET /users/:id', () => {
        it('should return 404 for non-existent user', async () => {
            const { Pool } = require('pg');
            const mockPool = new Pool();
            mockPool.query.mockResolvedValueOnce({ rows: [] });

            const res = await request(app).get('/users/999');
            expect(res.statusCode).toBe(404);
        });
    });
});
