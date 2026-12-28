"use client";

import { useActionState } from "react";
import { addNote, type FormState } from "./actions";

const initial: FormState = { error: null };

export function NoteForm() {
  const [state, action, pending] = useActionState(addNote, initial);
  return (
    <form action={action} className="card">
      <label htmlFor="title">Tiêu đề</label>
      <input id="title" name="title" required maxLength={200} />
      <label htmlFor="body">Nội dung</label>
      <textarea id="body" name="body" rows={3} />
      {state.error ? <p role="alert">{state.error}</p> : null}
      <button type="submit" disabled={pending}>
        {pending ? "Đang lưu…" : "Lưu"}
      </button>
    </form>
  );
}
