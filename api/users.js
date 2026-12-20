import {
    getSql,
    ensureSchema,
    hashPassword,
    mapUserRow,
    getAuthenticatedUser,
    jsonResponse
} from './_db.js';

async function requireAdmin(request, sql) {
    const userRow = await getAuthenticatedUser(request, sql);
    if (!userRow || userRow.role !== 'admin') return null;
    return userRow;
}

export async function GET(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const admin = await requireAdmin(request, sql);
        if (!admin) return jsonResponse({ error: 'Forbidden' }, 403);

        const rows = await sql`SELECT * FROM vs_users ORDER BY created_at ASC`;
        return jsonResponse({ users: rows.map(mapUserRow) });
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured' }, 503);
        }
        console.error('[api/users GET]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}

export async function PATCH(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const admin = await requireAdmin(request, sql);
        if (!admin) return jsonResponse({ error: 'Forbidden' }, 403);

        const body = await request.json().catch(() => ({}));
        const id = String(body.id || '').trim();
        if (!id) return jsonResponse({ error: 'Missing user id' }, 400);

        const existingRows = await sql`SELECT * FROM vs_users WHERE id = ${id} LIMIT 1`;
        if (!existingRows.length) return jsonResponse({ error: 'User not found' }, 404);
        const target = existingRows[0];

        const name = body.name !== undefined ? String(body.name).trim() : target.name;
        const username = body.username !== undefined ? String(body.username).trim() : target.username;
        const email = body.email !== undefined ? String(body.email).trim() : target.email;
        const role = body.role !== undefined ? String(body.role).trim() : target.role;
        const status = body.status !== undefined ? String(body.status).trim() : target.status;
        const permissions = body.permissions !== undefined ? body.permissions : target.permissions;
        const pendingApproval = body.pendingApproval !== undefined ? !!body.pendingApproval : target.pending_approval;
        const requestedModules = body.requestedModules !== undefined ? body.requestedModules : target.requested_modules;
        const newPass = body.newPassword ? String(body.newPassword) : '';

        if (!name || !username || !email) {
            return jsonResponse({ error: 'errFillNameUserEmail' }, 400);
        }
        if (newPass && newPass.length < 6) {
            return jsonResponse({ error: 'errNewPassMin6' }, 400);
        }

        const dup = await sql`
            SELECT id FROM vs_users
            WHERE id <> ${id}
              AND (LOWER(username) = ${username.toLowerCase()} OR LOWER(email) = ${email.toLowerCase()})
            LIMIT 1
        `;
        if (dup.length > 0) {
            return jsonResponse({ error: 'errUserEmailTaken' }, 409);
        }

        const passwordHash = newPass ? hashPassword(newPass) : target.password_hash;

        const updated = await sql`
            UPDATE vs_users
            SET name = ${name},
                username = ${username},
                email = ${email},
                role = ${role},
                status = ${status},
                password_hash = ${passwordHash},
                permissions = ${JSON.stringify(permissions)}::jsonb,
                pending_approval = ${pendingApproval},
                requested_modules = ${JSON.stringify(requestedModules)}::jsonb
            WHERE id = ${id}
            RETURNING *
        `;
        return jsonResponse({ user: mapUserRow(updated[0]) });
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured' }, 503);
        }
        console.error('[api/users PATCH]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}

export async function DELETE(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const admin = await requireAdmin(request, sql);
        if (!admin) return jsonResponse({ error: 'Forbidden' }, 403);

        const body = await request.json().catch(() => ({}));
        const id = String(body.id || '').trim();
        if (!id || id === 'usr_admin_default' || id === admin.id) {
            return jsonResponse({ error: 'Cannot delete this account' }, 400);
        }
        await sql`DELETE FROM vs_users WHERE id = ${id}`;
        return jsonResponse({ ok: true });
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured' }, 503);
        }
        console.error('[api/users DELETE]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}
