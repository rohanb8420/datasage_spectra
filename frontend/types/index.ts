export type RiskLevel = "low" | "medium" | "high" | "critical";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "not_required";

export interface DashboardMetrics {
  revenue_this_month: number;
  revenue_last_month: number;
  revenue_mom_pct: number;
  gross_margin_pct: number;
  gross_margin_bdt: number;
  active_pipeline_value: number;
  weighted_pipeline_value: number;
  open_procurement_value: number;
  outstanding_receivables: number;
  overdue_receivables: number;
  at_risk_tenders: number;
  at_risk_pos: number;
  demand_vs_supply_pct: number;
}

export interface RevenueChartPoint {
  month: string;
  revenue: number;
  gross_profit: number;
  forecast?: number;
}

export interface PipelineFunnelItem {
  stage: string;
  count: number;
  value: number;
}

export interface AIAlert {
  type: string;
  severity: string;
  title: string;
  description: string;
  action?: string;
}

export interface Requisition {
  id: number;
  reference: string;
  title: string;
  item_category?: string;
  customer_name?: string;
  project_name?: string;
  stage: string;
  required_by_date?: string;
  estimated_value_bdt: number;
  buyer_name?: string;
  buyer_id?: number;
  quotation_count: number;
  risk?: RiskLevel;
  urgency?: string;
  approval_status?: ApprovalStatus;
  created_at?: string;
  specifications?: string;
  ai_recommendation?: string;
  notes?: string;
  quotations?: Quotation[];
}

export interface Quotation {
  id: number;
  vendor_id: number;
  vendor_name?: string;
  quoted_price: number;
  freight: number;
  customs: number;
  installation: number;
  lead_time_days: number;
  payment_terms?: string;
  warranty_months: number;
  technical_compliance_pct: number;
  quality_score: number;
  on_time_delivery_pct: number;
  total_landed_cost: number;
  risk_adjusted_cost: number;
  is_recommended: boolean;
  recommendation_reason?: string;
}

export interface Opportunity {
  id: number;
  reference?: string;
  title: string;
  customer_id: number;
  customer_name?: string;
  product_name?: string;
  project_type?: string;
  stage: string;
  value_bdt: number;
  expected_margin_pct: number;
  win_probability: number;
  expected_close_date?: string;
  tender_deadline?: string;
  owner_id?: number;
  owner_name?: string;
  risk?: RiskLevel;
  days_in_stage: number;
  notes?: string;
  activities?: OpportunityActivity[];
}

export interface OpportunityActivity {
  id: number;
  activity_type?: string;
  description?: string;
  performed_by?: string;
  created_at?: string;
}

export interface Customer {
  id: number;
  name: string;
  short_name?: string;
  segment?: string;
  industry?: string;
  city?: string;
  district?: string;
  division?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  credit_limit: number;
  credit_status?: string;
  payment_terms_days: number;
  health_score: number;
  lifetime_revenue: number;
  outstanding_balance: number;
  overdue_balance: number;
  relationship_owner_name?: string;
  relationship_owner_id?: number;
  active_opportunities?: number;
  active_projects?: number;
  contacts?: Contact[];
  sites?: Site[];
  notes?: string;
}

export interface Contact {
  id: number;
  name: string;
  title?: string;
  department?: string;
  phone?: string;
  email?: string;
  is_primary: boolean;
}

export interface Site {
  id: number;
  name: string;
  address?: string;
  city?: string;
  is_primary: boolean;
}

export interface Vendor {
  id: number;
  name: string;
  short_name?: string;
  category?: string;
  country?: string;
  city?: string;
  address?: string;
  phone?: string;
  email?: string;
  payment_terms_days: number;
  on_time_delivery_pct: number;
  defect_rate_pct: number;
  avg_lead_time_days: number;
  price_variance_pct: number;
  overall_risk?: RiskLevel;
  total_spend_ytd: number;
  total_spend_lifetime: number;
  active_contracts: number;
  open_disputes: number;
  is_approved: boolean;
  po_count?: number;
  late_po_count?: number;
  notes?: string;
  contacts?: Contact[];
  certifications?: { id: number; name: string; issuer?: string; is_valid: boolean }[];
  recent_purchase_orders?: PurchaseOrder[];
}

export interface Product {
  id: number;
  sku?: string;
  name: string;
  description?: string;
  product_type?: string;
  family_id?: number;
  family_name?: string;
  unit?: string;
  base_price: number;
  cost: number;
  margin_pct: number;
  current_stock: number;
  reorder_point: number;
  lead_time_days: number;
  is_imported: boolean;
  country_of_origin?: string;
  revenue_ytd?: number;
}

export interface PurchaseOrder {
  id: number;
  po_number?: string;
  vendor_id: number;
  vendor_name?: string;
  status: string;
  issue_date?: string;
  expected_delivery_date?: string;
  actual_delivery_date?: string;
  total_value_bdt: number;
  paid_amount: number;
  is_late: boolean;
  days_overdue: number;
}

export interface Invoice {
  id: number;
  invoice_number?: string;
  customer_id: number;
  customer_name?: string;
  status: string;
  issue_date?: string;
  due_date?: string;
  paid_date?: string;
  total_amount: number;
  paid_amount: number;
  outstanding_amount: number;
  days_overdue: number;
  aging_bucket?: string;
}

export interface Project {
  id: number;
  reference?: string;
  name: string;
  customer_id: number;
  customer_name?: string;
  project_type?: string;
  status?: string;
  project_manager_name?: string;
  start_date?: string;
  end_date?: string;
  contract_value: number;
  actual_cost?: number;
  billed_amount?: number;
  margin_pct: number;
  completion_pct: number;
  location?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  department?: string;
  avatar_initials?: string;
  is_active?: boolean;
  last_login?: string;
}
