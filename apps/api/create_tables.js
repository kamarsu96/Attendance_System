/**
 * Creates the database, or updates an existing one to match the code.
 * Safe to re-run: it only adds what is missing and never deletes data.
 * Usage: npm run db:setup
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const DB_NAME = process.env.DB_NAME || 'attendance_registration';

// Columns added after the first release. Keep in sync with setup_db.sql.
const COLUMNS = {
    companies: {
        workspace_code: 'VARCHAR(20) NULL UNIQUE'
    },
    users: {
        failed_login_attempts: 'INT NOT NULL DEFAULT 0',
        locked_until: 'DATETIME NULL'
    },
    employees: {
        contractor_id: 'INT NULL',
        qualification: 'VARCHAR(255) DEFAULT NULL',
        reporting_manager_id: 'INT NULL',
        work_location: "VARCHAR(100) DEFAULT 'Remote'"
    },
    employee_profiles: {
        nationality: 'VARCHAR(100)',
        city: 'VARCHAR(100)',
        state: 'VARCHAR(100)',
        zip_code: 'VARCHAR(20)',
        country: 'VARCHAR(100)',
        emergency_contact_name: 'VARCHAR(255)',
        emergency_contact_relation: 'VARCHAR(50)',
        emergency_contact_phone: 'VARCHAR(20)',
        emergency_contact_email: 'VARCHAR(100)',
        secondary_contact_name: 'VARCHAR(255)',
        secondary_contact_relation: 'VARCHAR(50)',
        secondary_contact_phone: 'VARCHAR(20)',
        secondary_contact_email: 'VARCHAR(100)'
    },
    employee_bank_details: {
        routing_number: 'VARCHAR(50)',
        pan_number: 'VARCHAR(20)',
        payment_method: "VARCHAR(50) DEFAULT 'Direct Deposit'",
        tax_status: "VARCHAR(50) DEFAULT 'Single'"
    },
    attendance: {
        check_out_lat: 'DECIMAL(10, 8)',
        check_out_lng: 'DECIMAL(11, 8)'
    },
    roles: {
        parent_role_id: 'INT NULL'
    }
};

// Values the code writes that older ENUM columns do not accept.
const ENUM_VALUES = [
    { table: 'employees', column: 'status', value: 'inactive', fallback: 'active' },
    { table: 'salary_structures', column: 'salary_type', value: 'hourly', fallback: 'monthly' }
];

async function getColumn(connection, table, column) {
    const [rows] = await connection.query(
        `SELECT COLUMN_TYPE AS type FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [DB_NAME, table, column]
    );
    return rows[0];
}

async function upgrade(connection) {
    for (const [table, columns] of Object.entries(COLUMNS)) {
        for (const [column, definition] of Object.entries(columns)) {
            if (await getColumn(connection, table, column)) continue;
            await connection.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
            console.log(`Added ${table}.${column}`);
        }
    }

    // Existing users keep their password; only users created later must change theirs.
    if (!(await getColumn(connection, 'users', 'must_change_password'))) {
        await connection.query('ALTER TABLE users ADD COLUMN must_change_password BOOLEAN DEFAULT FALSE');
        await connection.query('ALTER TABLE users ALTER COLUMN must_change_password SET DEFAULT 1');
        console.log('Added users.must_change_password');
    }

    for (const { table, column, value, fallback } of ENUM_VALUES) {
        const { type } = await getColumn(connection, table, column);
        if (!type.startsWith('enum(') || type.includes(`'${value}'`)) continue;
        const newType = type.replace(/\)$/, `,'${value}')`);
        await connection.query(`ALTER TABLE ${table} MODIFY COLUMN ${column} ${newType} DEFAULT '${fallback}'`);
        console.log(`Added '${value}' to ${table}.${column}`);
    }

    const logo = await getColumn(connection, 'companies', 'logo_url');
    if (logo.type !== 'longtext') {
        await connection.query('ALTER TABLE companies MODIFY COLUMN logo_url LONGTEXT');
        console.log('Changed companies.logo_url to LONGTEXT');
    }

    // Login accepts this code to pick the company, so give every company one
    await connection.query(
        `UPDATE companies SET workspace_code = CONCAT('ORG-', LPAD(id, GREATEST(3, LENGTH(id)), '0'))
         WHERE workspace_code IS NULL`
    );
    const [companies] = await connection.query('SELECT name, workspace_code FROM companies ORDER BY id');
    for (const company of companies) {
        console.log(`Organisation code for ${company.name}: ${company.workspace_code}`);
    }
}

async function init() {
    console.log(`Setting up database "${DB_NAME}"...`);
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || '',
        multipleStatements: true
    });

    try {
        // Use DB_NAME instead of the name written in setup_db.sql
        let sql = fs.readFileSync(path.join(__dirname, 'setup_db.sql'), 'utf8')
            .replace(/^CREATE DATABASE .*;\s*$/m, '')
            .replace(/^USE .*;\s*$/m, '');

        // MySQL before 5.6.5 allows only one automatic timestamp per table
        const [[{ version }]] = await connection.query('SELECT VERSION() AS version');
        const [major, minor, patch] = version.split(/[.-]/).map(Number);
        if (major < 5 || (major === 5 && (minor < 6 || (minor === 6 && patch < 5)))) {
            sql = sql.replace(/TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP/g, 'TIMESTAMP NULL');
        }

        const name = mysql.escapeId(DB_NAME);
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${name}`);
        await connection.query(`USE ${name}`);
        await connection.query(sql);
        await upgrade(connection);
        console.log('Database is ready.');
    } finally {
        await connection.end();
    }
}

init().catch(err => {
    console.error('Database setup failed:', err.message || err.code);
    process.exit(1);
});
