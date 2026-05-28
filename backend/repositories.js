import db from "./db.js";

export const insertUser = db.prepare(`
  INSERT INTO users (email, password_hash)
  VALUES (@email, @password_hash)
`);

export const selectUserByEmail = db.prepare(`
  SELECT id, email, password_hash, created_at
  FROM users
  WHERE email = ?
`);

export const insertMessage = db.prepare(`
  INSERT INTO messages (user_email, role, content)
  VALUES (@user_email, @role, @content)
`);

export const selectRecentMessages = db.prepare(`
  SELECT id, user_email, role, content, created_at
  FROM messages
  WHERE user_email = ?
  ORDER BY id DESC
  LIMIT 12
`);
