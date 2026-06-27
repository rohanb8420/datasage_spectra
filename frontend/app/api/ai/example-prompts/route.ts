import { NextResponse } from "next/server";

const PROMPTS = [
  "Which vendors increased prices the most this quarter?",
  "Which tenders have low margins?",
  "Which customers have overdue balances and active opportunities?",
  "Forecast oxygen demand for the next three months.",
  "Which purchase orders are likely to be late?",
  "Why did gross margin decline last month?",
  "What should we recommend to Dhaka Central Medical College Hospital?",
  "Compare actual procurement spend against budget this month.",
];

export async function GET() {
  return NextResponse.json({ prompts: PROMPTS });
}
