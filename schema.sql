-- Glow Salon Studio — PostgreSQL schema (run automatically on publish, or manually for local dev)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'admin'
);

CREATE TABLE IF NOT EXISTS customers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS staff (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    role VARCHAR(80) NOT NULL,
    phone VARCHAR(30),
    salary NUMERIC(10, 2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(40) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    minutes INTEGER DEFAULT 30
);

CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    customer VARCHAR(120) NOT NULL,
    service VARCHAR(120) NOT NULL,
    staff VARCHAR(120) NOT NULL,
    date DATE NOT NULL,
    time VARCHAR(10) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Pending'
);
CREATE INDEX IF NOT EXISTS idx_appointments_customer ON appointments (customer);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments (date);

CREATE TABLE IF NOT EXISTS bills (
    id SERIAL PRIMARY KEY,
    customer VARCHAR(120) NOT NULL,
    service VARCHAR(120) NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    method VARCHAR(30) DEFAULT 'Cash',
    status VARCHAR(20) DEFAULT 'Unpaid'
);

CREATE TABLE IF NOT EXISTS inventory (
    id SERIAL PRIMARY KEY,
    item VARCHAR(120) NOT NULL,
    qty INTEGER NOT NULL DEFAULT 0,
    unit VARCHAR(30),
    min_qty INTEGER DEFAULT 0,
    price NUMERIC(10, 2) DEFAULT 0
);