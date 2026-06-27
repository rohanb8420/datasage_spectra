import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    source_erp: "SAP Business One (Mock)",
    connection_status: "connected",
    last_sync: "2025-06-26T09:15:00Z",
    next_sync: "2025-06-26T15:15:00Z",
    sync_interval_hours: 6,
    records: {
      customers: { synced: 60, failed: 0 },
      vendors: { synced: 45, failed: 0 },
      invoices: { synced: 295, failed: 5 },
      purchase_orders: { synced: 218, failed: 2 },
      products: { synced: 80, failed: 0 },
    },
    data_quality_alerts: [
      { field: "customer.tax_id", severity: "low", count: 8, description: "Missing tax IDs" },
      { field: "invoice.due_date", severity: "medium", count: 5, description: "Failed invoice imports — missing due date" },
      { field: "vendor.email", severity: "low", count: 12, description: "Vendor email addresses not populated" },
    ],
    sync_history: [
      { timestamp: "2025-06-26T09:15:00Z", status: "success", records: 580 },
      { timestamp: "2025-06-26T03:15:00Z", status: "success", records: 575 },
      { timestamp: "2025-06-25T21:15:00Z", status: "partial", records: 570 },
      { timestamp: "2025-06-25T15:15:00Z", status: "success", records: 572 },
    ],
  });
}
