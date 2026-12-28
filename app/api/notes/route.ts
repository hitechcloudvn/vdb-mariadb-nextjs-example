import { type NextRequest, NextResponse } from "next/server";
import { getPools } from "@/lib/db";
import { createNote, listNotes, parseNewNote, ValidationError } from "@/lib/notes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/notes?q=… — reads go to the read replica. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const notes = await listNotes(getPools().replica, q);
  return NextResponse.json({ q, data: notes });
}

/** POST /api/notes {title, body} — writes go to the primary. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  try {
    const note = await createNote(getPools().primary, parseNewNote(input));
    return NextResponse.json({ data: note }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    throw error;
  }
}
