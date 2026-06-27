import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json([
    { key: "ceo", label: "CEO", description: "Full access, executive dashboards" },
    { key: "coo", label: "COO", description: "Operations, procurement overview" },
    { key: "head_of_procurement", label: "Head of Procurement", description: "Full procurement module" },
    { key: "buyer", label: "Buyer", description: "My requisitions and vendor contacts" },
    { key: "head_of_sales", label: "Head of Sales", description: "Full pipeline and team metrics" },
    { key: "sales_executive", label: "Sales Executive", description: "My opportunities" },
    { key: "finance_manager", label: "Finance Manager", description: "Receivables and cost modelling" },
    { key: "operations_manager", label: "Operations Manager", description: "Projects and fulfilment" },
  ]);
}
