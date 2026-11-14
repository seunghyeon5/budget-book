require('dotenv').config();

const express = require('express');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const pool = require('./db');
const { createAccessToken, requireAuth } = require('./auth');

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));

// 서버와 MySQL 연결 상태를 확인하는 테스트용 API입니다.
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error(error);
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { email, password, name } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedName = String(name || '').trim();

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return res.status(400).json({ message: '올바른 이메일을 입력해주세요.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: '비밀번호는 8자 이상이어야 합니다.' });
    }
    if (!normalizedName || normalizedName.length > 100) {
      return res.status(400).json({ message: '이름을 입력해주세요.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ message: '이미 가입된 이메일입니다.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.query(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
      [normalizedEmail, passwordHash, normalizedName]
    );

    const user = { id: result.insertId, email: normalizedEmail, name: normalizedName };
    return res.status(201).json({ user, accessToken: createAccessToken(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    const [rows] = await pool.query(
      'SELECT id, email, name, password_hash FROM users WHERE email = ?',
      [normalizedEmail]
    );

    const user = rows[0];
    if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: '이메일 또는 비밀번호가 올바르지 않습니다.' });
    }

    const safeUser = { id: user.id, email: user.email, name: user.name };
    return res.json({ user: safeUser, accessToken: createAccessToken(safeUser) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, email, name, created_at AS createdAt FROM users WHERE id = ?',
      [req.user.sub]
    );
    if (!rows[0]) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    res.json({ user: rows[0] });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  res.json({ message: '로그아웃되었습니다. 클라이언트에서 토큰을 삭제해주세요.' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: '서버 오류가 발생했습니다.' });
});

app.listen(port, () => {
  console.log(`Budget Book API listening on http://localhost:${port}`);
});
