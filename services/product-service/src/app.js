const express = require('express');
const { Pool } = require('pg');
const redis = require('redis');

const app = express();
const port = process.env.PORT || 3002;

// PostgreSQL
const pool = new Pool({
    host: process.env.DB_HOST || 'postgres',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'productdb',
    user: process.env.DB_USER || 'user',
    password: process.env.DB_PASSWORD || 'password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Redis para caché
const redisClient = redis.createClient({
    url: `redis://${process.env.REDIS_HOST || 'redis'}:${process.env.REDIS_PORT || 6379}`
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));
redisClient.connect();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CRUD de productos
app.post('/products', async (req, res) => {
    const { name, price, description } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO products (name, price, description, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *',
            [name, price, description]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/products', async (req, res) => {
    try {
        // Intentar caché
        const cached = await redisClient.get('products:all');
        if (cached) {
            return res.json({ source: 'cache', data: JSON.parse(cached) });
        }

        const result = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
        
        // Guardar en caché
        await redisClient.set('products:all', JSON.stringify(result.rows), { EX: 60 });
        
        res.json({ source: 'database', data: result.rows });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/products/:id', async (req, res) => {
    const productId = req.params.id;
    try {
        const cached = await redisClient.get(`product:${productId}`);
        if (cached) {
            return res.json({ source: 'cache', data: JSON.parse(cached) });
        }

        const result = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        await redisClient.set(`product:${productId}`, JSON.stringify(result.rows[0]), { EX: 300 });
        res.json({ source: 'database', data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/products/:id', async (req, res) => {
    const productId = req.params.id;
    const { name, price, description } = req.body;
    try {
        const result = await pool.query(
            'UPDATE products SET name = $1, price = $2, description = $3 WHERE id = $4 RETURNING *',
            [name, price, description, productId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        // Invalidar caché
        await redisClient.del(`product:${productId}`);
        await redisClient.del('products:all');

        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/products/:id', async (req, res) => {
    const productId = req.params.id;
    try {
        const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING *', [productId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        // Invalidar caché
        await redisClient.del(`product:${productId}`);
        await redisClient.del('products:all');

        res.json({ message: 'Product deleted', data: result.rows[0] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Health check
app.get('/health', async (req, res) => {
    const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
            database: 'unknown',
            redis: 'unknown'
        }
    };

    try {
        await pool.query('SELECT 1');
        health.services.database = 'connected';
    } catch (error) {
        health.services.database = 'disconnected';
        health.status = 'degraded';
    }

    try {
        await redisClient.ping();
        health.services.redis = 'connected';
    } catch (error) {
        health.services.redis = 'disconnected';
        health.status = 'degraded';
    }

    res.json(health);
});

app.listen(port, () => {
    console.log(`📦 Product Service running on port ${port}`);
});

module.exports = { app, pool, redisClient };
