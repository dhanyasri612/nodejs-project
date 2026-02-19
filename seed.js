const mysql = require('mysql2/promise');
require('dotenv').config();
const bcrypt = require('bcryptjs');

async function seed() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        port: process.env.DB_PORT || 3306
    });

    try {
        // 1. Create database if it doesn't exist
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
        await connection.query(`USE \`${process.env.DB_NAME}\``);
        console.log(`Database "${process.env.DB_NAME}" ensured.`);

        // 2. Create Tables (Copying from schema.sql logic for safety)
        const fs = require('fs');
        const path = require('path');
        const schema = fs.readFileSync(path.join(__dirname, 'src', 'models', 'schema.sql'), 'utf8');
        const statements = schema.split(';').filter(s => s.trim());
        for (let statement of statements) {
            await connection.query(statement);
        }
        console.log('Tables created/verified.');

        // 3. Create Admin
        const adminPassword = await bcrypt.hash('admin123', 8);
        await connection.execute(`
            INSERT IGNORE INTO users (name, email, password, role) 
            VALUES (?, ?, ?, ?)`,
            ['Admin User', 'admin@example.com', adminPassword, 'admin']
        );

        // Create User
        const userPassword = await bcrypt.hash('user123', 8);
        await connection.execute(`
            INSERT IGNORE INTO users (name, email, password, role) 
            VALUES (?, ?, ?, ?)`,
            ['Normal User', 'user@example.com', userPassword, 'user']
        );

        // Create Rooms
        const rooms = [
            ['Conference Room A', 10, 5],
            ['Meeting Room B', 5, 3],
            ['Huddle Room C', 4, 1]
        ];

        for (const [name, capacity, priority] of rooms) {
            await connection.execute(`
                INSERT IGNORE INTO rooms (name, capacity, priority_level) 
                VALUES (?, ?, ?)`,
                [name, capacity, priority]
            );
        }

        console.log('MySQL Seeding completed successfully.');
        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        if (connection) await connection.end();
        process.exit(1);
    }
}

seed();
