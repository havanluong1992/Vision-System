import {
    getSql,
    ensureSchema,
    hashPassword,
    signToken,
    mapUserRow,
    getAuthenticatedUser,
    jsonResponse
} from './_db.js';

export async function GET(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const userRow = await getAuthenticatedUser(request, sql);
        if (!userRow) {
            return jsonResponse({ authenticated: false, user: null, dbConnected: true }, 200);
        }
        return jsonResponse({
            authenticated: true,
            user: mapUserRow(userRow),
            dbConnected: true
        });
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured', dbConnected: false }, 503);
        }
        console.error('[api/auth GET]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}

export async function POST(request) {
    try {
        const sql = getSql();
        await ensureSchema(sql);
        const body = await request.json().catch(() => ({}));
        const action = body.action;

        if (action === 'login') {
            const identifier = String(body.identifier || '').trim().toLowerCase();
            const password = String(body.password || '').trim();
            if (!identifier || !password) {
                return jsonResponse({ error: 'errFillUserPass' }, 400);
            }
            const rows = await sql`
                SELECT * FROM vs_users
                WHERE LOWER(username) = ${identifier} OR LOWER(email) = ${identifier}
                LIMIT 1
            `;
            const found = rows[0];
            if (!found || found.password_hash !== hashPassword(password)) {
                return jsonResponse({ error: 'errWrongCredentials' }, 401);
            }
            if (found.status === 'locked') {
                return jsonResponse({ error: 'errAccountLocked' }, 403);
            }
            const user = mapUserRow(found);
            const token = signToken(user);
            return jsonResponse({ user, token, dbConnected: true });
        }

        if (action === 'register') {
            const identifier = String(body.identifier || '').trim();
            const password = String(body.password || '').trim();
            const name = String(body.name || '').trim() || identifier;
            if (!identifier || !password) {
                return jsonResponse({ error: 'errFillUserPass' }, 400);
            }
            if (password.length < 6) {
                return jsonResponse({ error: 'errPassMin6' }, 400);
            }
            const lowerId = identifier.toLowerCase();
            const email = identifier.includes('@') ? lowerId : `${lowerId}@vision.local`;
            const existing = await sql`
                SELECT id FROM vs_users
                WHERE LOWER(username) = ${lowerId} OR LOWER(email) = ${email}
                LIMIT 1
            `;
            if (existing.length > 0) {
                return jsonResponse({ error: 'errAccountExists' }, 409);
            }
            const id = 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            const perms = {
                catalogRead: true,
                analytics: false,
                extCalc: false,
                visionLab: false,
                dataCrud: false
            };
            const inserted = await sql`
                INSERT INTO vs_users (id, username, email, name, role, status, password_hash, permissions, pending_approval, requested_modules)
                VALUES (
                    ${id},
                    ${identifier},
                    ${email},
                    ${name},
                    'free',
                    'active',
                    ${hashPassword(password)},
                    ${JSON.stringify(perms)}::jsonb,
                    FALSE,
                    '[]'::jsonb
                )
                RETURNING *
            `;
            const user = mapUserRow(inserted[0]);
            const token = signToken(user);
            return jsonResponse({ user, token, dbConnected: true }, 201);
        }

        if (action === 'change-password') {
            const userRow = await getAuthenticatedUser(request, sql);
            if (!userRow) {
                return jsonResponse({ error: 'Unauthorized' }, 401);
            }
            const currentPassword = String(body.currentPassword || '');
            const newPassword = String(body.newPassword || '');
            if (userRow.password_hash !== hashPassword(currentPassword)) {
                return jsonResponse({ error: 'errCurrentPassWrong' }, 400);
            }
            if (newPassword.length < 6) {
                return jsonResponse({ error: 'errNewPassMin6' }, 400);
            }
            await sql`
                UPDATE vs_users
                SET password_hash = ${hashPassword(newPassword)}
                WHERE id = ${userRow.id}
            `;
            return jsonResponse({ ok: true });
        }

        if (action === 'request-access') {
            const userRow = await getAuthenticatedUser(request, sql);
            if (!userRow) {
                return jsonResponse({ error: 'Unauthorized' }, 401);
            }
            const mod = String(body.moduleId || '').trim();
            const prevMods = Array.isArray(userRow.requested_modules) ? userRow.requested_modules : [];
            const nextMods = mod ? Array.from(new Set([...prevMods, mod])) : prevMods;
            const updated = await sql`
                UPDATE vs_users
                SET pending_approval = TRUE,
                    requested_modules = ${JSON.stringify(nextMods)}::jsonb
                WHERE id = ${userRow.id}
                RETURNING *
            `;
            return jsonResponse({ user: mapUserRow(updated[0]) });
        }

        return jsonResponse({ error: 'Unknown action' }, 400);
    } catch (err) {
        if (err?.code === 'DATABASE_URL_MISSING') {
            return jsonResponse({ error: 'Database not configured', dbConnected: false }, 503);
        }
        console.error('[api/auth POST]', err);
        return jsonResponse({ error: 'Internal server error' }, 500);
    }
}
