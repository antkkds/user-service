import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// POST /api/users/:id/kyc — Submit KYC
router.post('/:id/kyc', (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { full_name, id_type, id_number, address, dob } = req.body;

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

    if (!full_name || !id_type || !id_number || !address || !dob) {
      res.status(400).json({ error: 'Missing required KYC fields: full_name, id_type, id_number, address, dob' });
      return;
    }

    // Check for existing pending KYC submission
    const existing = db.prepare(
      "SELECT * FROM kyc_submissions WHERE user_id = ? AND status = 'pending'"
    ).get((profile as any).user_id);

    if (existing) {
      res.status(409).json({ error: 'A pending KYC submission already exists for this user' });
      return;
    }

    const stmt = db.prepare(`
      INSERT INTO kyc_submissions (user_id, full_name, id_type, id_number, address, dob, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `);

    const result = stmt.run(
      (profile as any).user_id,
      full_name,
      id_type,
      id_number,
      address,
      dob
    );

    const kyc = db.prepare('SELECT * FROM kyc_submissions WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(kyc);
  } catch (error) {
    console.error('Error submitting KYC:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/:id/kyc — Get KYC status
router.get('/:id/kyc', (req: Request, res: Response) => {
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

    const submissions = db.prepare(
      'SELECT * FROM kyc_submissions WHERE user_id = ? ORDER BY submitted_at DESC'
    ).all((profile as any).user_id);

    res.json({
      submissions,
      latest: submissions.length > 0 ? submissions[0] : null,
    });
  } catch (error) {
    console.error('Error getting KYC status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
