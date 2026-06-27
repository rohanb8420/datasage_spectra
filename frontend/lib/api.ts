import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const msg = err.response?.data?.detail || err.message || "Request failed";
    console.error("[API Error]", msg);
    return Promise.reject(new Error(msg));
  }
);

// Dashboard
export const dashboardApi = {
  metrics: () => api.get("/dashboard/metrics").then((r) => r.data),
  revenueChart: (months = 12) => api.get(`/dashboard/revenue-chart?months=${months}`).then((r) => r.data),
  pipelineFunnel: () => api.get("/dashboard/pipeline-funnel").then((r) => r.data),
  receivablesAging: () => api.get("/dashboard/receivables-aging").then((r) => r.data),
  procurementRisk: () => api.get("/dashboard/procurement-risk").then((r) => r.data),
  aiAlerts: () => api.get("/dashboard/ai-alerts").then((r) => r.data),
  revenueByVertical: () => api.get("/dashboard/revenue-by-vertical").then((r) => r.data),
  marginByFamily: () => api.get("/dashboard/margin-by-family").then((r) => r.data),
  topCustomers: () => api.get("/dashboard/top-customers").then((r) => r.data),
  yoyRevenue: () => api.get("/dashboard/yoy-revenue").then((r) => r.data),
  customerSegments: () => api.get("/dashboard/customer-segments").then((r) => r.data),
};

// Procurement
export const procurementApi = {
  board: () => api.get("/procurement/board").then((r) => r.data),
  requisitions: (params?: Record<string, unknown>) =>
    api.get("/procurement/requisitions", { params }).then((r) => r.data),
  requisition: (id: number) => api.get(`/procurement/requisitions/${id}`).then((r) => r.data),
  updateStage: (id: number, stage: string) =>
    api.patch(`/procurement/requisitions/${id}/stage`, { stage }).then((r) => r.data),
  spendByVendor: () => api.get("/procurement/analytics/spend-by-vendor").then((r) => r.data),
  spendByCategory: () => api.get("/procurement/analytics/spend-by-category").then((r) => r.data),
  monthlySpend: () => api.get("/procurement/analytics/monthly-spend").then((r) => r.data),
  purchaseOrders: (params?: Record<string, unknown>) =>
    api.get("/procurement/purchase-orders", { params }).then((r) => r.data),
  dashboardKpis: () => api.get("/procurement/analytics/kpis").then((r) => r.data),
};

// Sales
export const salesApi = {
  board: () => api.get("/sales/board").then((r) => r.data),
  opportunities: (params?: Record<string, unknown>) =>
    api.get("/sales/opportunities", { params }).then((r) => r.data),
  opportunity: (id: number) => api.get(`/sales/opportunities/${id}`).then((r) => r.data),
  updateStage: (id: number, stage: string) =>
    api.patch(`/sales/opportunities/${id}/stage`, { stage }).then((r) => r.data),
  monthlyRevenue: (months = 24) =>
    api.get(`/sales/analytics/monthly-revenue?months=${months}`).then((r) => r.data),
  revenueByProduct: () => api.get("/sales/analytics/revenue-by-product").then((r) => r.data),
  pipelineMetrics: () => api.get("/sales/analytics/pipeline-metrics").then((r) => r.data),
  winLoss: () => api.get("/sales/analytics/win-loss").then((r) => r.data),
  dashboardKpis: () => api.get("/sales/analytics/dashboard-kpis").then((r) => r.data),
};

// Customers
export const customersApi = {
  list: (params?: Record<string, unknown>) =>
    api.get("/customers", { params }).then((r) => r.data),
  get: (id: number) => api.get(`/customers/${id}`).then((r) => r.data),
  orders: (id: number) => api.get(`/customers/${id}/orders`).then((r) => r.data),
  opportunities: (id: number) => api.get(`/customers/${id}/opportunities`).then((r) => r.data),
  projects: (id: number) => api.get(`/customers/${id}/projects`).then((r) => r.data),
  revenueHistory: (id: number) => api.get(`/customers/${id}/revenue-history`).then((r) => r.data),
  nextBestProduct: (id: number) => api.get(`/customers/${id}/next-best-product`).then((r) => r.data),
  activities: (id: number, limit?: number) => api.get(`/customers/${id}/activities`, { params: { limit } }).then((r) => r.data),
};

// Vendors
export const vendorsApi = {
  list: (params?: Record<string, unknown>) =>
    api.get("/vendors", { params }).then((r) => r.data),
  get: (id: number) => api.get(`/vendors/${id}`).then((r) => r.data),
  risk: (id: number) => api.get(`/vendors/${id}/risk-assessment`).then((r) => r.data),
};

// Products
export const productsApi = {
  list: (params?: Record<string, unknown>) =>
    api.get("/products", { params }).then((r) => r.data),
  families: () => api.get("/products/families").then((r) => r.data),
  get: (id: number) => api.get(`/products/${id}`).then((r) => r.data),
  costModel: (body: Record<string, unknown>) =>
    api.post("/products/cost-model", body).then((r) => r.data),
};

// Forecasting
export const forecastingApi = {
  demand: (params?: Record<string, unknown>) =>
    api.get("/forecasting/demand", { params }).then((r) => r.data),
  history: (params?: Record<string, unknown>) =>
    api.get("/forecasting/demand/history", { params }).then((r) => r.data),
  generate: (body: Record<string, unknown>) =>
    api.post("/forecasting/demand/generate", body).then((r) => r.data),
  summary: () => api.get("/forecasting/summary").then((r) => r.data),
};

// AI Analyst
export const aiApi = {
  examples: () => api.get("/ai/example-prompts").then((r) => r.data?.prompts || r.data),
  query: (body: { prompt: string }) =>
    api.post("/ai/query", { message: body.prompt }).then((r) => r.data),
};

// Reports
export const reportsApi = {
  receivablesSummary: () => api.get("/reports/receivables-summary").then((r) => r.data),
  topCustomers: (params?: Record<string, unknown>) =>
    api.get("/reports/top-customers-by-revenue", { params }).then((r) => r.data),
  erpStatus: () => api.get("/reports/erp-integration-status").then((r) => r.data),
};

// Administration
export const adminApi = {
  users: () => api.get("/admin/users").then((r) => r.data),
  roles: () => api.get("/admin/roles").then((r) => r.data),
};
