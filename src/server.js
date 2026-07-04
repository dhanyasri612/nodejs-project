const app = require('./app');
const db = require('./config/database');

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        // Test database connection
        const result = await db.query('SELECT NOW() as now');
        console.log('Database connection established at:', result.rows[0].now);

        // Run migrations to ensure schema is up to date
        await runMigrations();
        console.log('Database schema initialized.');

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Unable to start server:', error.message);
        process.exit(1);
    }
}

async function runMigrations() {
    // Core tables
    await db.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(10) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS rooms (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) UNIQUE NOT NULL,
            capacity INT NOT NULL,
            priority_level INT DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            user_id INT REFERENCES users(id) ON DELETE CASCADE,
            room_id INT REFERENCES rooms(id) ON DELETE CASCADE,
            start_time TIMESTAMP NOT NULL,
            end_time TIMESTAMP NOT NULL,
            status VARCHAR(10) DEFAULT 'approved',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Add columns if they don't exist (safe to run multiple times)
    await db.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS amenities TEXT DEFAULT ''`);
    await db.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS title VARCHAR(255) DEFAULT ''`);

    // Fix status constraint to include all valid values
    await db.query(`ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check`);
    await db.query(`
        ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
        CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'completed'))
    `);

    // Indexes
    await db.query(`CREATE INDEX IF NOT EXISTS idx_bookings_time ON bookings (start_time, end_time)`);
    await db.query(`CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id)`);
    await db.query(`CREATE INDEX IF NOT EXISTS idx_bookings_room ON bookings (room_id)`);
}

startServer();
