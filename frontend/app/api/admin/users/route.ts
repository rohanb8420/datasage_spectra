import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<any>(`
      SELECT id, name, email, role::text, department, avatar_initials, is_active, created_at
      FROM users WHERE is_active = true ORDER BY name`);

    return NextResponse.json(rows.map((u: any) => ({
      id: u.id, name: u.name, email: u.email, role: u.role,
      department: u.department, avatar_initials: u.avatar_initials,
      is_active: u.is_active,
      last_login: u.created_at,
    })));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
