import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const { stage } = await req.json();
    await pool.query(`UPDATE opportunities SET stage = $1 WHERE id = $2`, [stage, id]);
    return NextResponse.json({ id, stage });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
