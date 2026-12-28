/**
 * Runs against a real MariaDB (CI: TLS-only 10.11, 11.4 and 11.8 containers).
 * Needs VDB_HOST, VDB_USER, VDB_PASSWORD, VDB_DATABASE and normally VDB_SSL_CA.
 */
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as health } from "@/app/api/health/route";
import { GET as listRoute, POST as createRoute } from "@/app/api/notes/route";
import { closePools, getPools } from "@/lib/db";
import { createNote, listNotes } from "@/lib/notes";
import { migrate } from "../../scripts/migrate.mjs";

beforeAll(async () => {
  const conn = await getPools().primary.getConnection();
  try {
    await conn.query("DROP TABLE IF EXISTS notes, schema_migrations");
    expect(await migrate(conn)).toEqual(["001_create_notes.sql"]);
    expect(await migrate(conn)).toEqual([]); // idempotent
  } finally {
    await conn.release();
  }
});

beforeEach(async () => {
  await getPools().primary.query("DELETE FROM notes");
});

afterAll(async () => {
  await closePools();
});

const seed = async () => {
  for (const [title, body] of [
    ["Mua cà phê sữa đá", "Ghé quán đầu ngõ, mua hai ly mang về văn phòng."],
    ["Đặt vé tàu Hà Nội – Đà Nẵng", "Chọn giường nằm khoang bốn, khởi hành tối thứ Sáu."],
    ["Gọi điện cho bà Nguyễn Thị Hằng", "Hỏi lịch khám mắt."],
    ["Nấu phở bò cuối tuần", "Mua xương ống, quế, hồi và bánh phở tươi."],
  ] as const) {
    await createNote(getPools().primary, { title, body });
  }
};

describe("database", () => {
  it("is reached over TLS when a CA is configured", async () => {
    const response = await health();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { database: { tls: string; version: string } };
    expect(body.database.version).toMatch(/MariaDB/);
    if (process.env.VDB_SSL_CA) expect(body.database.tls).toMatch(/^TLSv1\.[23]$/);
  });

  it("creates the table with the Vietnamese collation", async () => {
    const rows: { TABLE_COLLATION: string }[] = await getPools().primary.query(
      "SELECT TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notes'",
    );
    expect(rows[0]?.TABLE_COLLATION).toBe("utf8mb4_uca1400_vietnamese_ai_ci");
  });

  it("round-trips Vietnamese text and emoji exactly", async () => {
    const text = "Đặt vé tàu Hà Nội – Đà Nẵng: ă â đ ê ô ơ ư 🍜";
    const note = await createNote(getPools().primary, { title: text, body: null });
    expect(note.title).toBe(text);
    expect(note.done).toBe(false);
    expect(note.createdAt).toBeInstanceOf(Date);
  });

  it("searches ignoring tone marks and case but not base letters", async () => {
    await seed();
    const pool = getPools().replica;
    expect((await listNotes(pool, "ha nôi"))[0]?.title).toBe("Đặt vé tàu Hà Nội – Đà Nẵng");
    expect((await listNotes(pool, "NGUYÊN THI HĂNG"))[0]?.title).toBe("Gọi điện cho bà Nguyễn Thị Hằng");
    expect((await listNotes(pool, "ca phê"))[0]?.title).toBe("Mua cà phê sữa đá"); // needs ft_min_token_size=2
    expect(await listNotes(pool, "pho")).toEqual([]); // ơ is a separate letter
    expect((await listNotes(pool, "phở"))[0]?.title).toBe("Nấu phở bò cuối tuần");
    expect(await listNotes(pool, "+++***")).toHaveLength(4); // only operators -> list all
  });

  it("sorts in Vietnamese alphabet order", async () => {
    for (const title of ["Đào", "Dũng", "An", "Ân", "Ăn", "Bình"]) {
      await createNote(getPools().primary, { title, body: null });
    }
    const rows: { title: string }[] = await getPools().primary.query("SELECT title FROM notes ORDER BY title");
    expect(rows.map((r) => r.title)).toEqual(["An", "Ăn", "Ân", "Bình", "Dũng", "Đào"]);
  });
});

describe("route handlers", () => {
  it("POST /api/notes validates and creates", async () => {
    const post = (body: string) =>
      createRoute(new NextRequest("http://localhost/api/notes", { method: "POST", body }));

    expect((await post("{")).status).toBe(400);
    expect((await post(JSON.stringify({ title: "" }))).status).toBe(422);

    const created = await post(JSON.stringify({ title: "Học bài", body: "Ôn chương nhà Trần" }));
    expect(created.status).toBe(201);
    const { data } = (await created.json()) as { data: { id: number; title: string } };
    expect(data.title).toBe("Học bài");

    // "trân" matches "Trần" (only the tone mark differs); "tran" would not, since â ≠ a.
    const listed = await listRoute(new NextRequest(`http://localhost/api/notes?q=${encodeURIComponent("trân")}`));
    expect(((await listed.json()) as { data: { id: number }[] }).data.map((n) => n.id)).toEqual([data.id]);
  });
});
