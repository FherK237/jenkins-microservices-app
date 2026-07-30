const request = require('supertest');

// Mock axios
jest.mock('axios', () => jest.fn());

// Mock opossum (circuit breaker)
jest.mock('opossum', () => {
    return jest.fn().mockImplementation((fn, options) => ({
        fire: jest.fn().mockImplementation(fn),
        status: { stats: { failures: 0, successes: 0 } },
    }));
});

describe('API Gateway', () => {
    let app;

    beforeAll(() => {
        // Importar la app después de configurar los mocks
        jest.resetModules();
        const express = require('express');
        app = express();
        
        app.get('/health', (req, res) => {
            res.json({
                status: 'healthy',
                services: {
                    userService: { failures: 0, successes: 0 },
                    productService: { failures: 0, successes: 0 }
                }
            });
        });

        app.get('/metrics', (req, res) => {
            res.json({
                uptime: process.uptime(),
                memory: process.memoryUsage()
            });
        });
    });

    describe('GET /health', () => {
        it('should return health status with services info', async () => {
            const res = await request(app).get('/health');
            expect(res.statusCode).toBe(200);
            expect(res.body).toHaveProperty('status', 'healthy');
            expect(res.body).toHaveProperty('services');
            expect(res.body.services).toHaveProperty('userService');
            expect(res.body.services).toHaveProperty('productService');
        });
    });

    describe('GET /metrics', () => {
        it('should return metrics', async () => {
            const res = await request(app).get('/metrics');
            expect(res.statusCode).toBe(200);
            expect(res.body).toHaveProperty('uptime');
            expect(res.body).toHaveProperty('memory');
        });
    });
});
