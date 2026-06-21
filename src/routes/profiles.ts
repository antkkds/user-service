import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// POST /api/users — Create user profile
router.post('/', (req: Request, res: Response) => {
  try {
    const { user_id, name, email, phone, avatar_url, role } = req.body;

    if (!user_id || !name || !email || !phone) {
      res.status(400).json({ error: 'Missing required fields: user_id, name, email, phone' });
      return;
    }

    const stmt = db.prepare(`
      INSERT INTO profiles (user_id, name, email, phone, avatar_url, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      user_id,
      name,
      email,
      phone,
      avatar_url || null,
      role || 'user'
    );

    const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json(profile);
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({ error: 'User with this user_id already exists' });
      return;
    }
    console.error('Error creating user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/:id — Get user profile
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    // Try by user_id first, then by numeric id
    let profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(id);

    if (!profile) {
      const numericId = parseInt(id, 10);
      if (!isNaN(numericId)) {
        profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(numericId);
      }
    }

    if (!profile) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    res.json(profile);
  } catch (error) {
    console.error('Error getting user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/users/:id — Update user profile
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    // Find user
    let profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(id);
    if (!profile) {
      const numericId = parseInt(id, 10);
      if (!isNaN(numericId)) {
        profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(numericId);
      }
    }

    if (!profile) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    const allowedFields = ['name', 'email', 'phone', 'avatar_url'];
    const updates: string[] = [];
    const values: any[] = [];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      res.status(400).json({ error: 'No valid fields to update' });
      return;
    }

    updates.push("updated_at = datetime('now')");
    values.push((profile as any).user_id);

    const stmt = db.prepare(`UPDATE profiles SET ${updates.join(', ')} WHERE user_id = ?`);
    stmt.run(...values);

    const updated = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get((profile as any).user_id);
    res.json(updated);
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users — List users (with ?role= filter, ?page=1&limit=20 pagination)
router.get('/', (req: Request, res: Response) => {
  try {
    const role = req.query.role as string | undefined;
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params: any[] = [];

    if (role) {
      whereClause = 'WHERE role = ?';
      params.push(role);
    }

    const countResult = db.prepare(`SELECT COUNT(*) as count FROM profiles ${whereClause}`).get(...params) as any;
    const total = countResult.count;

    const profiles = db.prepare(
      `SELECT * FROM profiles ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, limit, offset);

    res.json({
      data: profiles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error listing user profiles:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/users/:id/role — Update role
router.put('/:id/role', (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { role } = req.body;

    const validRoles = ['user', 'admin', 'driver', 'analyst'];
    if (!role || !validRoles.includes(role)) {
      res.status(400).json({ error: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
      return;
    }

    // Find user
    let profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(id);
    if (!profile) {
      const numericId = parseInt(id, 10);
      if (!isNaN(numericId)) {
        profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(numericId);
      }
    }

    if (!profile) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    db.prepare("UPDATE profiles SET role = ?, updated_at = datetime('now') WHERE user_id = ?")
      .run(role, (profile as any).user_id);

    const updated = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get((profile as any).user_id);
    res.json(updated);
  } catch (error) {
    console.error('Error updating role:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
