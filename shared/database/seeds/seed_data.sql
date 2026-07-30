-- Datos de prueba para desarrollo y testing

-- Usuarios de prueba
INSERT INTO users (name, email) VALUES
    ('Juan Pérez', 'juan@example.com'),
    ('María García', 'maria@example.com'),
    ('Carlos López', 'carlos@example.com')
ON CONFLICT (email) DO NOTHING;

-- Productos de prueba
INSERT INTO products (name, price, description) VALUES
    ('Laptop Pro', 1299.99, 'Laptop de alto rendimiento'),
    ('Mouse Wireless', 29.99, 'Mouse inalámbrico ergonómico'),
    ('Teclado Mecánico', 89.99, 'Teclado mecánico RGB')
ON CONFLICT DO NOTHING;
