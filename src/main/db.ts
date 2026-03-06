import { app } from 'electron';
import path from 'path';
import Database from 'better-sqlite3';
import type { ProxyProfile } from '../shared/types';

let db: Database.Database;

export function initDb(): void {
  const dbPath = path.join(app.getPath('userData'), 'proxy-profiles.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'socks5',
      host TEXT NOT NULL,
      port INTEGER NOT NULL DEFAULT 1080,
      username TEXT,
      password TEXT,
      last_used_at INTEGER NOT NULL DEFAULT 0
    )
  `);
}

export function listProfiles(): ProxyProfile[] {
  const rows = db.prepare(
    'SELECT id, name, type, host, port, username, password, last_used_at FROM profiles ORDER BY last_used_at DESC',
  ).all() as Array<{
    id: number; name: string; type: string; host: string; port: number;
    username: string | null; password: string | null; last_used_at: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type as ProxyProfile['type'],
    host: r.host,
    port: r.port,
    username: r.username || undefined,
    password: r.password || undefined,
    lastUsedAt: r.last_used_at,
  }));
}

export function saveProfile(p: Omit<ProxyProfile, 'lastUsedAt'> & { id?: number }): ProxyProfile {
  if (p.id) {
    db.prepare(
      `UPDATE profiles SET name=?, type=?, host=?, port=?, username=?, password=? WHERE id=?`,
    ).run(p.name, p.type, p.host, p.port, p.username || null, p.password || null, p.id);
    return getProfileById(p.id)!;
  }

  const result = db.prepare(
    `INSERT INTO profiles (name, type, host, port, username, password, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(p.name, p.type, p.host, p.port, p.username || null, p.password || null, Date.now());

  return getProfileById(Number(result.lastInsertRowid))!;
}

export function deleteProfile(id: number): void {
  db.prepare('DELETE FROM profiles WHERE id = ?').run(id);
}

export function getLastUsedProfile(): ProxyProfile | null {
  const row = db.prepare(
    'SELECT id, name, type, host, port, username, password, last_used_at FROM profiles ORDER BY last_used_at DESC LIMIT 1',
  ).get() as {
    id: number; name: string; type: string; host: string; port: number;
    username: string | null; password: string | null; last_used_at: number;
  } | undefined;

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    type: row.type as ProxyProfile['type'],
    host: row.host,
    port: row.port,
    username: row.username || undefined,
    password: row.password || undefined,
    lastUsedAt: row.last_used_at,
  };
}

export function touchProfile(id: number): void {
  db.prepare('UPDATE profiles SET last_used_at = ? WHERE id = ?').run(Date.now(), id);
}

function getProfileById(id: number): ProxyProfile | null {
  const row = db.prepare(
    'SELECT id, name, type, host, port, username, password, last_used_at FROM profiles WHERE id = ?',
  ).get(id) as {
    id: number; name: string; type: string; host: string; port: number;
    username: string | null; password: string | null; last_used_at: number;
  } | undefined;

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    type: row.type as ProxyProfile['type'],
    host: row.host,
    port: row.port,
    username: row.username || undefined,
    password: row.password || undefined,
    lastUsedAt: row.last_used_at,
  };
}
