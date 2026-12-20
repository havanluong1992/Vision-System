import {
    getSql,
    ensureSchema,
    getAuthenticatedUser,
    jsonResponse
} from './_db.js';

export async function GET(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const userRow = await getAuthenticatedUser(request, sql);
        if (!userRow || userRow.role !== 'admin') {
            return jsonResponse({ error: 'Forbidden' }, 403);
        }
        const rows = await sql`
            SELECT id, user_id, user_name, user_email, user_role, type, module, detail, created_at
            FROM vs_access_logs
            ORDER BY created_at DESC
            LIMIT 500
        `;
        const logs = rows.map(r => ({
            id: r.id,
            timestamp: r.created_at,
            userId: r.user_id || 'guest',
            userName: r.user_name || '',
            userEmail: r.user_email || '—',
            userRole: r.user_role || 'guest',
            type: r.type || 'view',
            module: r.module || 'Hệ thống',
            detail: r.detail || ''
        }));
        return jsonResponse({ logs });
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured' }, 503);
        }
        console.error('[api/logs GET]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}

export async function POST(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const body = await request.json().catch(() => ({}));
        const id = String(body.id || ('log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)));
        await sql`
            INSERT INTO vs_access_logs (id, user_id, user_name, user_email, user_role, type, module, detail)
            VALUES (
                ${id},
                ${String(body.userId || 'guest')},
                ${String(body.userName || '')},
                ${String(body.userEmail || '—')},
                ${String(body.userRole || 'guest')},
                ${String(body.type || 'view')},
                ${String(body.module || 'Hệ thống')},
                ${String(body.detail || '')}
            )
            ON CONFLICT (id) DO NOTHING
        `;
        return jsonResponse({ ok: true }, 201);
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured' }, 503);
        }
        console.error('[api/logs POST]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}

export async function DELETE(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const userRow = await getAuthenticatedUser(request, sql);
        if (!userRow || userRow.role !== 'admin') {
            return jsonResponse({ error: 'Forbidden' }, 403);
        }
        await sql`DELETE FROM vs_access_logs`;
        return jsonResponse({ ok: true });
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured' }, 503);
        }
        console.error('[api/logs DELETE]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}
