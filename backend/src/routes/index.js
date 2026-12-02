import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, pool } from '../database/db.js';
import { authenticate, requireAdmin, requireOwnership } from '../middleware/auth.js';

const router = Router();
const catalogColumns = `g.game_id, g.title, g.description, g.release_date, g.price::text, g.discount_percentage,
    g.cover_image, g.banner_image, g.system_requirements, g.is_featured, g.created_at,
    d.developer_name, p.publisher_name,
    COALESCE(ARRAY_AGG(DISTINCT ge.genre_name) FILTER (WHERE ge.genre_name IS NOT NULL), '{}') AS genres,
    COALESCE(AVG(r.rating), 0)::numeric(3,1) AS average_rating,
    COUNT(DISTINCT r.review_id)::int AS review_count,
    CASE WHEN g.discount_percentage > 0 THEN ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) ELSE g.price END::numeric(8,2)::text AS final_price`;
const catalogSelect = `
  SELECT ${catalogColumns}
  FROM games g
  JOIN developers d ON d.developer_id = g.developer_id
  JOIN publishers p ON p.publisher_id = g.publisher_id
  LEFT JOIN game_genres gg ON gg.game_id = g.game_id
  LEFT JOIN genres ge ON ge.genre_id = gg.genre_id
  LEFT JOIN reviews r ON r.game_id = g.game_id`;

function asId(value) { const id = Number(value); return Number.isSafeInteger(id) && id > 0 ? id : null; }
function signToken(user) { return jwt.sign({ userId: user.user_id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }); }
function formatUser(user) { return { user_id: user.user_id, username: user.username, email: user.email, role: user.role, display_name: user.display_name, profile_bio: user.profile_bio, created_at: user.created_at }; }

router.post('/auth/register', async (req, res, next) => {
  try {
    const { username, email, password, display_name } = req.body;
    if (!/^[a-zA-Z0-9_]{3,32}$/.test(username || '')) return res.status(400).json({ error: 'Username must be 3–32 letters, numbers, or underscores.' });
    if (!/^\S+@\S+\.\S+$/.test(email || '')) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    const name = String(display_name || username).trim().slice(0, 60);
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await query('INSERT INTO users (username, email, password_hash, display_name) VALUES ($1, $2, $3, $4) RETURNING user_id, username, email, role, display_name, profile_bio, created_at', [username.trim(), email.trim().toLowerCase(), hash, name]);
    const user = rows[0]; res.status(201).json({ user: formatUser(user), token: signToken(user) });
  } catch (error) { next(error); }
});

async function authenticateLogin(req, res, next, adminOnly = false) {
  try {
    const login = String(req.body.username || req.body.email || '').trim();
    const { rows } = await query('SELECT * FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)', [login]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password_hash))) return res.status(401).json({ error: 'Username/email or password is incorrect.' });
    if (adminOnly && user.role !== 'admin') return res.status(403).json({ error: 'This account does not have administrator access.' });
    res.json({ user: formatUser(user), token: signToken(user) });
  } catch (error) { next(error); }
}
router.post('/auth/login', (req, res, next) => authenticateLogin(req, res, next));
router.post('/auth/admin/login', (req, res, next) => authenticateLogin(req, res, next, true));

router.get('/auth/me', authenticate, async (req, res, next) => {
  try { const { rows } = await query('SELECT user_id, username, email, role, display_name, profile_bio, created_at FROM users WHERE user_id = $1', [req.auth.userId]); res.json(rows[0] || null); }
  catch (error) { next(error); }
});

router.get('/games', async (req, res, next) => {
  try {
    const values = []; const where = [];
    if (req.query.search) { values.push(`%${String(req.query.search).slice(0, 100)}%`); where.push(`(g.title ILIKE $${values.length} OR d.developer_name ILIKE $${values.length})`); }
    if (req.query.genre) { values.push(String(req.query.genre)); where.push(`EXISTS (SELECT 1 FROM game_genres filter_gg JOIN genres filter_ge USING (genre_id) WHERE filter_gg.game_id = g.game_id AND filter_ge.genre_name = $${values.length})`); }
    if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) { values.push(Number(req.query.maxPrice)); where.push(`(CASE WHEN g.discount_percentage > 0 THEN g.price * (100-g.discount_percentage) / 100.0 ELSE g.price END) <= $${values.length}`); }
    if (req.query.sale === 'true') where.push('g.discount_percentage > 0');
    const sort = req.query.sort === 'price-asc' ? 'final_price ASC' : req.query.sort === 'rating' ? 'average_rating DESC, review_count DESC' : req.query.sort === 'newest' ? 'g.release_date DESC NULLS LAST' : 'g.is_featured DESC, average_rating DESC, g.title';
    const sql = `${catalogSelect} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} GROUP BY g.game_id, d.developer_id, p.publisher_id ORDER BY ${sort} LIMIT 60`;
    res.json((await query(sql, values)).rows);
  } catch (error) { next(error); }
});

router.get('/games/:id', async (req, res, next) => {
  try {
    const id = asId(req.params.id); if (!id) return res.status(400).json({ error: 'Invalid game id.' });
    const game = await query(`${catalogSelect} WHERE g.game_id = $1 GROUP BY g.game_id, d.developer_id, p.publisher_id`, [id]);
    if (!game.rowCount) return res.status(404).json({ error: 'Game not found.' });
    const media = await query('SELECT media_id, image_url, caption FROM game_media WHERE game_id = $1 ORDER BY sort_order, media_id', [id]);
    res.json({ ...game.rows[0], media: media.rows });
  } catch (error) { next(error); }
});

router.post('/games', authenticate, requireAdmin, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const body = validateGame(req.body); await client.query('BEGIN');
    const developer = await client.query('INSERT INTO developers(developer_name) VALUES($1) ON CONFLICT(developer_name) DO UPDATE SET developer_name=EXCLUDED.developer_name RETURNING developer_id', [body.developer]);
    const publisher = await client.query('INSERT INTO publishers(publisher_name) VALUES($1) ON CONFLICT(publisher_name) DO UPDATE SET publisher_name=EXCLUDED.publisher_name RETURNING publisher_id', [body.publisher]);
    const game = await client.query('INSERT INTO games(title, description, developer_id, publisher_id, release_date, price, discount_percentage, cover_image, banner_image, is_featured, system_requirements) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb) RETURNING game_id', [body.title, body.description, developer.rows[0].developer_id, publisher.rows[0].publisher_id, body.release_date || null, body.price, body.discount_percentage, body.cover_image, body.banner_image, body.is_featured, JSON.stringify(body.system_requirements)]);
    await saveGameGenres(client, game.rows[0].game_id, body.genres);
    await client.query('COMMIT'); res.status(201).json({ game_id: game.rows[0].game_id });
  } catch (error) { await client.query('ROLLBACK'); next(error); } finally { client.release(); }
});

router.put('/games/:id', authenticate, requireAdmin, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const id = asId(req.params.id); const body = validateGame(req.body); if (!id) return res.status(400).json({ error: 'Invalid game id.' });
    await client.query('BEGIN');
    const developer = await client.query('INSERT INTO developers(developer_name) VALUES($1) ON CONFLICT(developer_name) DO UPDATE SET developer_name=EXCLUDED.developer_name RETURNING developer_id', [body.developer]);
    const publisher = await client.query('INSERT INTO publishers(publisher_name) VALUES($1) ON CONFLICT(publisher_name) DO UPDATE SET publisher_name=EXCLUDED.publisher_name RETURNING publisher_id', [body.publisher]);
    const updated = await client.query('UPDATE games SET title=$1, description=$2, developer_id=$3, publisher_id=$4, release_date=$5, price=$6, discount_percentage=$7, cover_image=$8, banner_image=$9, is_featured=$10, system_requirements=$11::jsonb WHERE game_id=$12 RETURNING game_id', [body.title, body.description, developer.rows[0].developer_id, publisher.rows[0].publisher_id, body.release_date || null, body.price, body.discount_percentage, body.cover_image, body.banner_image, body.is_featured, JSON.stringify(body.system_requirements), id]);
    if (!updated.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Game not found.' }); }
    await saveGameGenres(client, id, body.genres); await client.query('COMMIT'); res.json(updated.rows[0]);
  } catch (error) { await client.query('ROLLBACK'); next(error); } finally { client.release(); }
});

router.delete('/games/:id', authenticate, requireAdmin, async (req, res, next) => {
  try { const id = asId(req.params.id); if (!id) return res.status(400).json({ error: 'Invalid game id.' }); await query('DELETE FROM games WHERE game_id=$1', [id]); res.json({ ok: true }); }
  catch (error) { next(error); }
});

router.get('/genres', async (_req, res, next) => {
  try { res.json((await query('SELECT genre_id, genre_name FROM genres ORDER BY genre_name')).rows); } catch (error) { next(error); }
});
router.post('/genres', authenticate, requireAdmin, async (req, res, next) => {
  try { const name = String(req.body.genre_name || '').trim(); if (!name) return res.status(400).json({ error: 'Genre name is required.' }); const result = await query('INSERT INTO genres(genre_name) VALUES($1) RETURNING *', [name]); res.status(201).json(result.rows[0]); } catch (error) { next(error); }
});
router.put('/genres/:id', authenticate, requireAdmin, async (req, res, next) => {
  try { const result = await query('UPDATE genres SET genre_name=$1 WHERE genre_id=$2 RETURNING *', [String(req.body.genre_name || '').trim(), asId(req.params.id)]); res.json(result.rows[0] || null); } catch (error) { next(error); }
});
router.delete('/genres/:id', authenticate, requireAdmin, async (req, res, next) => {
  try { await query('DELETE FROM genres WHERE genre_id=$1', [asId(req.params.id)]); res.json({ ok: true }); } catch (error) { next(error); }
});

router.get('/cart', authenticate, async (req, res, next) => {
  try { const result = await query(`SELECT ${cartGameColumns} FROM cart_items ci JOIN games g USING(game_id) JOIN developers d USING(developer_id) LEFT JOIN game_genres gg USING(game_id) LEFT JOIN genres ge USING(genre_id) WHERE ci.user_id=$1 GROUP BY ci.game_id,g.game_id,d.developer_id,ci.added_at ORDER BY ci.added_at DESC`, [req.auth.userId]); res.json(result.rows); }
  catch (error) { next(error); }
});
router.post('/cart', authenticate, async (req, res, next) => {
  try {
    const gameId = asId(req.body.game_id); if (!gameId) return res.status(400).json({ error: 'Game id is required.' });
    if (await requireOwnership(req.auth.userId, gameId)) return res.status(409).json({ error: 'You already own this game.' });
    await query('INSERT INTO cart_items(user_id,game_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.auth.userId, gameId]); res.status(201).json({ ok: true });
  } catch (error) { next(error); }
});
router.delete('/cart/:gameId', authenticate, async (req, res, next) => {
  try { await query('DELETE FROM cart_items WHERE user_id=$1 AND game_id=$2', [req.auth.userId, asId(req.params.gameId)]); res.json({ ok: true }); } catch (error) { next(error); }
});

router.post('/orders/checkout', authenticate, async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cart = await client.query(`SELECT g.game_id,g.title,g.price,g.discount_percentage, ROUND(g.price * (100-g.discount_percentage) / 100.0,2)::numeric(8,2) AS final_price FROM cart_items ci JOIN games g USING(game_id) WHERE ci.user_id=$1 FOR UPDATE OF ci`, [req.auth.userId]);
    if (!cart.rowCount) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Your cart is empty.' }); }
    const owned = await client.query('SELECT game_id FROM user_library WHERE user_id=$1', [req.auth.userId]);
    const ownedIds = new Set(owned.rows.map((row) => String(row.game_id)));
    if (cart.rows.some((item) => ownedIds.has(String(item.game_id)))) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Remove games you already own from your cart before checkout.' }); }
    const total = cart.rows.reduce((sum, item) => sum + Number(item.final_price), 0).toFixed(2);
    const order = await client.query('INSERT INTO orders(user_id,total_amount) VALUES($1,$2) RETURNING order_id,created_at,total_amount', [req.auth.userId, total]);
    for (const item of cart.rows) {
      const orderItem = await client.query('INSERT INTO order_items(order_id,game_id,purchase_price) VALUES($1,$2,$3) RETURNING order_item_id', [order.rows[0].order_id, item.game_id, item.final_price]);
      await client.query('INSERT INTO user_library(user_id,game_id,order_item_id) VALUES($1,$2,$3)', [req.auth.userId, item.game_id, orderItem.rows[0].order_item_id]);
      await client.query('DELETE FROM wishlist WHERE user_id=$1 AND game_id=$2', [req.auth.userId, item.game_id]);
    }
    await client.query('DELETE FROM cart_items WHERE user_id=$1', [req.auth.userId]);
    await client.query('COMMIT'); res.status(201).json({ ...order.rows[0], items: cart.rows });
  } catch (error) { await client.query('ROLLBACK'); next(error); } finally { client.release(); }
});
router.get('/orders', authenticate, async (req, res, next) => {
  try { const result = await query('SELECT o.order_id,o.total_amount::text,o.order_status,o.created_at,COUNT(oi.order_item_id)::int AS item_count FROM orders o LEFT JOIN order_items oi USING(order_id) WHERE o.user_id=$1 GROUP BY o.order_id ORDER BY o.created_at DESC', [req.auth.userId]); res.json(result.rows); } catch (error) { next(error); }
});
router.get('/orders/:id', authenticate, async (req, res, next) => {
  try { const result = await query('SELECT o.order_id,o.total_amount::text,o.order_status,o.created_at,COALESCE(json_agg(json_build_object(\'game_id\',g.game_id,\'title\',g.title,\'purchase_price\',oi.purchase_price::text)) FILTER (WHERE oi.order_item_id IS NOT NULL),\'[]\') AS items FROM orders o LEFT JOIN order_items oi USING(order_id) LEFT JOIN games g USING(game_id) WHERE o.user_id=$1 AND o.order_id=$2 GROUP BY o.order_id', [req.auth.userId, asId(req.params.id)]); res.json(result.rows[0] || null); } catch (error) { next(error); }
});

router.get('/library', authenticate, async (req, res, next) => {
  try { const result = await query(`SELECT ${catalogColumns}, ul.purchase_date FROM user_library ul JOIN games g USING(game_id) JOIN developers d USING(developer_id) JOIN publishers p USING(publisher_id) LEFT JOIN game_genres gg USING(game_id) LEFT JOIN genres ge USING(genre_id) LEFT JOIN reviews r USING(game_id) WHERE ul.user_id=$1 ${req.query.search ? 'AND g.title ILIKE $2' : ''} GROUP BY g.game_id,d.developer_id,p.publisher_id,ul.purchase_date ORDER BY ul.purchase_date DESC`, req.query.search ? [req.auth.userId, `%${String(req.query.search).slice(0,80)}%`] : [req.auth.userId]); res.json(result.rows); }
  catch (error) { next(error); }
});

router.get('/wishlist', authenticate, async (req, res, next) => {
  try { const result = await query(`SELECT ${catalogColumns}, w.added_at FROM wishlist w JOIN games g USING(game_id) JOIN developers d USING(developer_id) JOIN publishers p USING(publisher_id) LEFT JOIN game_genres gg USING(game_id) LEFT JOIN genres ge USING(genre_id) LEFT JOIN reviews r USING(game_id) WHERE w.user_id=$1 GROUP BY g.game_id,d.developer_id,p.publisher_id,w.added_at ORDER BY w.added_at DESC`, [req.auth.userId]); res.json(result.rows); } catch (error) { next(error); }
});
router.post('/wishlist', authenticate, async (req, res, next) => {
  try { const gameId = asId(req.body.game_id); if (!gameId) return res.status(400).json({ error: 'Game id is required.' }); await query('INSERT INTO wishlist(user_id,game_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.auth.userId, gameId]); res.status(201).json({ ok: true }); } catch (error) { next(error); }
});
router.delete('/wishlist/:gameId', authenticate, async (req, res, next) => {
  try { await query('DELETE FROM wishlist WHERE user_id=$1 AND game_id=$2', [req.auth.userId, asId(req.params.gameId)]); res.json({ ok: true }); } catch (error) { next(error); }
});

router.get('/games/:id/reviews', async (req, res, next) => {
  try { const result = await query('SELECT r.review_id,r.user_id,u.username,u.display_name,r.rating,r.review_text,r.created_at,r.updated_at FROM reviews r JOIN users u USING(user_id) WHERE r.game_id=$1 ORDER BY r.created_at DESC', [asId(req.params.id)]); res.json(result.rows); } catch (error) { next(error); }
});
router.post('/games/:id/reviews', authenticate, async (req, res, next) => {
  try {
    const gameId = asId(req.params.id), rating = Number(req.body.rating);
    if (!await requireOwnership(req.auth.userId, gameId)) return res.status(403).json({ error: 'Purchase this game before reviewing it.' });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    const result = await query('INSERT INTO reviews(user_id,game_id,rating,review_text) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,game_id) DO UPDATE SET rating=EXCLUDED.rating,review_text=EXCLUDED.review_text,updated_at=NOW() RETURNING *', [req.auth.userId, gameId, rating, String(req.body.review_text || '').slice(0,2000)]); res.status(201).json(result.rows[0]);
  } catch (error) { next(error); }
});
router.put('/reviews/:id', authenticate, async (req, res, next) => {
  try { const rating = Number(req.body.rating); if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be between 1 and 5.' }); const result = await query('UPDATE reviews SET rating=$1,review_text=$2,updated_at=NOW() WHERE review_id=$3 AND user_id=$4 RETURNING *', [rating, String(req.body.review_text || '').slice(0,2000), asId(req.params.id), req.auth.userId]); if (!result.rowCount) return res.status(404).json({ error: 'Review not found.' }); res.json(result.rows[0]); } catch (error) { next(error); }
});
router.delete('/reviews/:id', authenticate, async (req, res, next) => {
  try { await query('DELETE FROM reviews WHERE review_id=$1 AND user_id=$2', [asId(req.params.id), req.auth.userId]); res.json({ ok: true }); } catch (error) { next(error); }
});

router.put('/users/me', authenticate, async (req, res, next) => {
  try { const displayName = String(req.body.display_name || '').trim().slice(0,60); const bio = String(req.body.profile_bio || '').slice(0,500); if (!displayName) return res.status(400).json({ error: 'Display name is required.' }); const result = await query('UPDATE users SET display_name=$1, profile_bio=$2 WHERE user_id=$3 RETURNING user_id,username,email,role,display_name,profile_bio,created_at', [displayName,bio,req.auth.userId]); res.json(result.rows[0]); } catch (error) { next(error); }
});

router.get('/admin/dashboard', authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const [totals, topGames, latestOrders] = await Promise.all([
      query(`SELECT (SELECT COUNT(*) FROM users WHERE role='user')::int AS user_count,(SELECT COUNT(*) FROM games)::int AS game_count,(SELECT COUNT(*) FROM orders WHERE order_status='completed')::int AS order_count,COALESCE((SELECT SUM(total_amount) FROM orders WHERE order_status='completed'),0)::numeric(12,2)::text AS revenue`),
      query('SELECT g.game_id,g.title,COUNT(oi.order_item_id)::int AS sold FROM games g LEFT JOIN order_items oi USING(game_id) GROUP BY g.game_id ORDER BY sold DESC,g.title LIMIT 5'),
      query('SELECT o.order_id,o.total_amount::text,o.created_at,u.username FROM orders o JOIN users u USING(user_id) ORDER BY o.created_at DESC LIMIT 8'),
    ]);
    res.json({ totals: totals.rows[0], top_games: topGames.rows, recent_orders: latestOrders.rows });
  } catch (error) { next(error); }
});
router.get('/admin/users', authenticate, requireAdmin, async (_req,res,next) => { try { res.json((await query('SELECT user_id,username,email,role,created_at FROM users ORDER BY created_at DESC LIMIT 100')).rows); } catch(error){next(error);} });
router.get('/admin/orders', authenticate, requireAdmin, async (_req,res,next) => { try { res.json((await query('SELECT o.order_id,o.total_amount::text,o.order_status,o.created_at,u.username FROM orders o JOIN users u USING(user_id) ORDER BY o.created_at DESC LIMIT 100')).rows); } catch(error){next(error);} });

function validateGame(body) {
  const title = String(body.title || '').trim(); const developer = String(body.developer || '').trim(); const publisher = String(body.publisher || '').trim();
  const price = Number(body.price), discount = Number(body.discount_percentage || 0);
  if (!title || !developer || !publisher) throw Object.assign(new Error('Title, developer, and publisher are required.'), { status: 400 });
  if (!Number.isFinite(price) || price < 0 || !Number.isInteger(discount) || discount < 0 || discount > 90) throw Object.assign(new Error('Price or discount is invalid.'), { status: 400 });
  const requirements = body.system_requirements && typeof body.system_requirements === 'object' ? body.system_requirements : {};
  return { title, developer, publisher, price: price.toFixed(2), discount_percentage: discount, description: String(body.description || ''), release_date: body.release_date || null, cover_image: String(body.cover_image || ''), banner_image: String(body.banner_image || ''), genres: Array.isArray(body.genres) ? body.genres.map(String) : [], is_featured: Boolean(body.is_featured), system_requirements: { minimum: String(requirements.minimum || '').slice(0, 1500), recommended: String(requirements.recommended || '').slice(0, 1500) } };
}
async function saveGameGenres(client, gameId, names) {
  await client.query('DELETE FROM game_genres WHERE game_id=$1', [gameId]);
  for (const rawName of names) {
    const name = rawName.trim(); if (!name) continue;
    const genre = await client.query('INSERT INTO genres(genre_name) VALUES($1) ON CONFLICT(genre_name) DO UPDATE SET genre_name=EXCLUDED.genre_name RETURNING genre_id', [name]);
    await client.query('INSERT INTO game_genres(game_id,genre_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [gameId,genre.rows[0].genre_id]);
  }
}
const cartGameColumns = `g.game_id,g.title,g.price::text,g.discount_percentage,g.cover_image,g.developer_id,d.developer_name,COALESCE(ARRAY_AGG(DISTINCT ge.genre_name) FILTER(WHERE ge.genre_name IS NOT NULL),'{}') AS genres,ROUND(g.price*(100-g.discount_percentage)/100.0,2)::numeric(8,2)::text AS final_price`;

export default router;
