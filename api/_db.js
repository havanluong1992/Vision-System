import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

let _sql = null;
let _schemaReady = false;

export function getDatabaseUrl() {
    return (
        process.env.DATABASE_URL ||
        process.env.POSTGRES_URL ||
        process.env.NEON_DATABASE_URL ||
        ''
    );
}

export function getSql() {
    const url = getDatabaseUrl();
    if (!url) {
        const err = new Error('DATABASE_URL_MISSING');
        err.code = 'DATABASE_URL_MISSING';
        throw err;
    }
    if (!_sql) {
        _sql = neon(url);
    }
    return _sql;
}

export function hashPassword(plain) {
    return crypto
        .createHash('sha256')
        .update('vs_rbac_salt_2026::' + String(plain))
        .digest('hex');
}

function getAuthSecret() {
    return process.env.AUTH_SECRET || getDatabaseUrl() || 'vs_fallback_secret_2026';
}

export function signToken(user) {
    const payload = Buffer.from(
        JSON.stringify({
            uid: user.id,
            role: user.role,
            exp: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
        })
    ).toString('base64url');
    const sig = crypto
        .createHmac('sha256', getAuthSecret())
        .update(payload)
        .digest('base64url');
    return `${payload}.${sig}`;
}

export function verifyTokenHeader(request) {
    const authHeader = request.headers.get('authorization') || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) return null;
    const token = match[1].trim();
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expected = crypto
        .createHmac('sha256', getAuthSecret())
        .update(payload)
        .digest('base64url');
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    try {
        const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        if (!data || !data.uid || (data.exp && Date.now() > data.exp)) return null;
        return data;
    } catch {
        return null;
    }
}

export function mapUserRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        username: row.username,
        email: row.email,
        name: row.name,
        role: row.role,
        status: row.status,
        permissions: row.permissions || {
            catalogRead: true,
            analytics: false,
            extCalc: false,
            visionLab: false,
            dataCrud: false
        },
        pendingApproval: !!row.pending_approval,
        requestedModules: Array.isArray(row.requested_modules) ? row.requested_modules : [],
        createdAt: row.created_at
    };
}

export async function ensureSchema(sql) {
    if (_schemaReady) return;
    await sql`
        CREATE TABLE IF NOT EXISTS vs_users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'free',
            status TEXT NOT NULL DEFAULT 'active',
            password_hash TEXT NOT NULL,
            permissions JSONB NOT NULL DEFAULT '{"catalogRead":true,"analytics":false,"extCalc":false,"visionLab":false,"dataCrud":false}'::jsonb,
            pending_approval BOOLEAN NOT NULL DEFAULT FALSE,
            requested_modules JSONB NOT NULL DEFAULT '[]'::jsonb,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;
    await sql`
        CREATE TABLE IF NOT EXISTS vs_access_logs (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            user_name TEXT,
            user_email TEXT,
            user_role TEXT,
            type TEXT,
            module TEXT,
            detail TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;
    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM vs_users`;
    if ((countRows[0]?.cnt || 0) === 0) {
        const adminPass = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@123';
        await sql`
            INSERT INTO vs_users (id, username, email, name, role, status, password_hash, permissions, pending_approval, requested_modules)
            VALUES (
                'usr_admin_default',
                'admin',
                'admin@vision.local',
                'Administrator',
                'admin',
                'active',
                ${hashPassword(adminPass)},
                ${JSON.stringify({ catalogRead: true, analytics: true, extCalc: true, visionLab: true, dataCrud: true })}::jsonb,
                FALSE,
                '[]'::jsonb
            )
            ON CONFLICT (id) DO NOTHING
        `;
        await sql`
            INSERT INTO vs_users (id, username, email, name, role, status, password_hash, permissions, pending_approval, requested_modules)
            VALUES (
                'usr_free_demo',
                'demo',
                'demo@vision.local',
                'Demo User',
                'free',
                'active',
                ${hashPassword('123456')},
                ${JSON.stringify({ catalogRead: true, analytics: false, extCalc: false, visionLab: false, dataCrud: false })}::jsonb,
                FALSE,
                '[]'::jsonb
            )
            ON CONFLICT (id) DO NOTHING
        `;
    }
    _schemaReady = true;
}

export async function getAuthenticatedUser(request, sql) {
    const tokenData = verifyTokenHeader(request);
    if (!tokenData) return null;
    const rows = await sql`SELECT * FROM vs_users WHERE id = ${tokenData.uid} LIMIT 1`;
    if (!rows.length || rows[0].status !== 'active') return null;
    return rows[0];
}

export function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
        }
    });
}
