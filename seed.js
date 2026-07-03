const { Pool } = require('pg');
require('dotenv').config();
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function seed() {
    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });

    try {
        // Initialize schema
        const schema = fs.readFileSync(path.join(__dirname, 'src', 'models', 'schema.sql'), 'utf8');
        const statements = schema.split(';').filter(s => s.trim());
        for (const statement of statements) {
            await pool.query(statement);
        }
        console.log('Tables created/verified.');

        // Create Admin
        const adminPassword = await bcrypt.hash('admin123', 8);
        await pool.query(
            `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
             ON CONFLICT (email) DO NOTHING`,
            ['Admin User', 'admin@example.com', adminPassword, 'admin']
        );

        // Create User
        const userPassword = await bcrypt.hash('user123', 8);
        await pool.query(
            `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
             ON CONFLICT (email) DO NOTHING`,
            ['Normal User', 'user@example.com', userPassword, 'user']
        );

        // Create Rooms
        const rooms = [
            ['Conference Room A', 10, 5],
            ['Meeting Room B', 5, 3],
            ['Huddle Room C', 4, 1]
        ];

        for (const [name, capacity, priority] of rooms) {
            await pool.query(
                `INSERT INTO rooms (name, capacity, priority_level) VALUES ($1, $2, $3)
                 ON CONFLICT (name) DO NOTHING`,
                [name, capacity, priority]
            );
        }

        console.log('Seeding completed successfully.');
        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        await pool.end();
        process.exit(1);
    }
}

seed();
