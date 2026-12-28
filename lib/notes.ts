import type { Pool } from "mariadb";

export interface Note {
  id: number;
  title: string;
  body: string | null;
  done: boolean;
  createdAt: Date;
}

export interface NewNote {
  title: string;
  body: string | null;
}

interface NoteRow {
  id: number;
  title: string;
  body: string | null;
  done: number;
  created_at: Date;
}

const toNote = (row: NoteRow): Note => ({
  id: row.id,
  title: row.title,
  body: row.body,
  done: row.done === 1,
  createdAt: row.created_at,
});

export class ValidationError extends Error {}

/** Validate untrusted input (form or JSON). */
export function parseNewNote(input: unknown): NewNote {
  if (typeof input !== "object" || input === null) throw new ValidationError("body must be an object");
  const { title, body } = input as Record<string, unknown>;
  if (typeof title !== "string" || title.trim() === "") throw new ValidationError("title is required");
  if ([...title.trim()].length > 200) throw new ValidationError("title is longer than 200 characters");
  if (body !== undefined && body !== null && typeof body !== "string") {
    throw new ValidationError("body must be a string");
  }
  const text = typeof body === "string" && body.trim() !== "" ? body.trim() : null;
  if (text !== null && text.length > 10_000) throw new ValidationError("body is too long");
  return { title: title.trim(), body: text };
}

/** Keep letters, digits and spaces so user input cannot inject full-text operators. */
export function searchTerms(q: string): string {
  return q.replace(/[^\p{L}\p{N}\s]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 200);
}

const COLUMNS = "id, title, body, done, created_at";

/**
 * List or search notes. Uses InnoDB FULLTEXT; the column collation
 * utf8mb4_uca1400_vietnamese_ai_ci ignores tone marks and case ("ha nôi" finds "Hà Nội").
 */
export async function listNotes(pool: Pool, q = "", limit = 50): Promise<Note[]> {
  const terms = searchTerms(q);
  const rows: NoteRow[] =
    terms === ""
      ? await pool.query(`SELECT ${COLUMNS} FROM notes ORDER BY done, id DESC LIMIT ?`, [limit])
      : await pool.query(
          `SELECT ${COLUMNS} FROM notes
           WHERE MATCH (title, body) AGAINST (? IN NATURAL LANGUAGE MODE)
           ORDER BY MATCH (title, body) AGAINST (? IN NATURAL LANGUAGE MODE) DESC, id DESC
           LIMIT ?`,
          [terms, terms, limit],
        );
  return rows.map(toNote);
}

export async function createNote(pool: Pool, note: NewNote): Promise<Note> {
  const conn = await pool.getConnection();
  try {
    const result: { insertId: number } = await conn.query(
      "INSERT INTO notes (title, body) VALUES (?, ?)",
      [note.title, note.body],
    );
    // Read back on the same (primary) connection: a replica might not have the row yet.
    const rows: NoteRow[] = await conn.query(`SELECT ${COLUMNS} FROM notes WHERE id = ?`, [result.insertId]);
    const row = rows[0];
    if (!row) throw new Error("inserted row not found");
    return toNote(row);
  } finally {
    await conn.release();
  }
}
