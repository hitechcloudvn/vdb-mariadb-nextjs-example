import { getPools } from "@/lib/db";
import { listNotes } from "@/lib/notes";
import { NoteForm } from "./note-form";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const notes = await listNotes(getPools().replica, q);

  return (
    <main>
      <h1>Sổ ghi chú</h1>
      <p className="muted">Next.js + vDB MariaDB · FULLTEXT · utf8mb4_uca1400_vietnamese_ai_ci</p>

      <form role="search" method="get">
        <label htmlFor="q">Tìm kiếm (không cần gõ dấu thanh; vẫn gõ ă â đ ê ô ơ ư)</label>
        <input id="q" name="q" defaultValue={q} placeholder="vd: ha nôi, phở bo" />
        <button type="submit">Tìm</button>
      </form>

      <h2>Thêm ghi chú</h2>
      <NoteForm />

      <h2>{q === "" ? "Tất cả ghi chú" : `Kết quả cho “${q}”`}</h2>
      <ul>
        {notes.length === 0 ? <li className="muted">Không có ghi chú nào.</li> : null}
        {notes.map((note) => (
          <li key={note.id} className={note.done ? "done" : undefined}>
            <h3>{note.title}</h3>
            {note.body ? <p>{note.body}</p> : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
