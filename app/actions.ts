"use server";

import { revalidatePath } from "next/cache";
import { getPools } from "@/lib/db";
import { createNote, parseNewNote, ValidationError } from "@/lib/notes";

export interface FormState {
  error: string | null;
}

export async function addNote(_previous: FormState, form: FormData): Promise<FormState> {
  try {
    await createNote(getPools().primary, parseNewNote({ title: form.get("title"), body: form.get("body") }));
  } catch (error) {
    if (error instanceof ValidationError) return { error: error.message };
    throw error;
  }
  revalidatePath("/");
  return { error: null };
}
