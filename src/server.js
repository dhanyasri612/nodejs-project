const app = require('./app');
const db = require('./config/database');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        // Test database connection
        const [rows] = await db.pool.query('SELECT NOW() as now');
        console.log('Database connection has been established successfully at:', rows[0].now);

        // Initialize schema
        const schemaPath = path.join(__dirname, 'models', 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        // Split schema by semicolon to execute one by one (MySQL doesn't like multi-statements by default)
        const statements = schema.split(';').filter(s => s.trim());
        for (let statement of statements) {
            await db.pool.query(statement);
        }
        console.log('Database schema initialized.');

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
}

startServer();
