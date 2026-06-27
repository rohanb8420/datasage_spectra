/**
 * Spectra Nexus - Demo Data Seed Script
 * Run: node seed.mjs
 */
import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  connectionString: "postgresql://postgres:postgres@localhost:5432/spectra_nexus",
});

const db = { query: (...a) => pool.query(...a) };

async function run() {
  console.log("Seeding Spectra Nexus demo data...");

  // Clear existing data in reverse dependency order
  await db.query(`TRUNCATE demand_forecasts, demand_history, sales_history,
    invoice_line_items, invoices, po_line_items, purchase_orders,
    requisition_quotations, requisitions, project_milestones, projects,
    opportunity_activities, opportunities,
    vendor_certifications, vendor_contacts, vendors,
    customer_sites, customer_contacts, customers,
    products, product_families, users RESTART IDENTITY CASCADE`);

  // ── 1. USERS ──────────────────────────────────────────────────────────────
  const { rows: users } = await db.query(`
    INSERT INTO users (name, email, hashed_password, role, department, avatar_initials, is_active) VALUES
    ('Farhan Rahman',    'farhan@spectra.com.bd',  '$2b$12$demo_hash_placeholder_ceo',  'ceo',                  'Executive',    'FR', true),
    ('Nadia Islam',      'nadia@spectra.com.bd',   '$2b$12$demo_hash_placeholder_coo',  'coo',                  'Operations',   'NI', true),
    ('Kamal Hossain',    'kamal@spectra.com.bd',   '$2b$12$demo_hash_placeholder_hop',  'head_of_procurement',  'Procurement',  'KH', true),
    ('Reza Ahmed',       'reza@spectra.com.bd',    '$2b$12$demo_hash_placeholder_buy',  'buyer',                'Procurement',  'RA', true),
    ('Shirin Akter',     'shirin@spectra.com.bd',  '$2b$12$demo_hash_placeholder_hos',  'head_of_sales',        'Sales',        'SA', true),
    ('Tanvir Miah',      'tanvir@spectra.com.bd',  '$2b$12$demo_hash_placeholder_sex',  'sales_executive',      'Sales',        'TM', true),
    ('Mousumi Begum',    'mousumi@spectra.com.bd',  '$2b$12$demo_hash_placeholder_fin', 'finance_manager',      'Finance',      'MB', true),
    ('Arif Chowdhury',   'arif@spectra.com.bd',    '$2b$12$demo_hash_placeholder_ops',  'operations_manager',   'Operations',   'AC', true)
    RETURNING id, name, role`);
  const U = Object.fromEntries(users.map(u => [u.role === 'sales_executive' ? 'sales_exec' : u.role.replace('head_of_','hd_'), u.id]));
  U.buyer_id = users.find(u => u.role === 'buyer').id;
  U.sales_exec = users.find(u => u.role === 'sales_executive').id;
  console.log("  ✓ Users");

  // ── 2. PRODUCT FAMILIES ───────────────────────────────────────────────────
  const { rows: families } = await db.query(`
    INSERT INTO product_families (name, description, margin_target_pct) VALUES
    ('Medical Gases',             'Gases for medical use in hospitals and clinics',          30),
    ('Industrial Gases',          'Gases for industrial manufacturing and welding',          22),
    ('Gas Equipment & Cylinders', 'Cylinders, regulators, valves and accessories',           25),
    ('Medical Pipeline Systems',  'MGPL medical gas pipeline installation projects',         28),
    ('ASU & Engineering Projects','Air Separation Units and large-scale engineering',        20)
    RETURNING id, name`);
  const [medGas, indGas, gasEqp, mgpl, asu] = families.map(f => f.id);
  console.log("  ✓ Product families");

  // ── 3. PRODUCTS ───────────────────────────────────────────────────────────
  const { rows: products } = await db.query(`
    INSERT INTO products (sku, name, description, family_id, product_type, unit, base_price, cost, margin_pct, current_stock, reorder_point, lead_time_days, is_imported, country_of_origin, is_active) VALUES
    ('MG-O2-001',  'Medical Oxygen (LOX)',          'Liquid medical oxygen, 99.5% purity',           ${medGas}, 'gas',               'cubic_meter', 85,       58,    31.8, 45000, 10000, 7,  false, 'Bangladesh',  true),
    ('MG-N2O-001', 'Nitrous Oxide',                 'N2O for anaesthesia, USP grade',                ${medGas}, 'gas',               'kg',          420,      285,   32.1, 8500,  2000,  14, true,  'India',       true),
    ('MG-CO2-001', 'Medical Carbon Dioxide',        'CO2 for insufflation and cryotherapy',          ${medGas}, 'gas',               'kg',          310,      205,   33.9, 12000, 3000,  10, true,  'India',       true),
    ('IG-O2-001',  'Industrial Oxygen',             'Oxygen for cutting and welding',                 ${indGas}, 'gas',               'cubic_meter', 55,       38,    30.9, 80000, 20000, 5,  false, 'Bangladesh',  true),
    ('IG-N2-001',  'Liquid Nitrogen (LIN)',         'Nitrogen for industrial processes and food',     ${indGas}, 'gas',               'cubic_meter', 42,       29,    31.0, 60000, 15000, 5,  false, 'Bangladesh',  true),
    ('IG-AC-001',  'Dissolved Acetylene (DA)',      'Acetylene for gas welding',                      ${indGas}, 'gas',               'kg',          380,      260,   31.6, 25000, 5000,  7,  false, 'Bangladesh',  true),
    ('IG-AR-001',  'Argon',                         'Argon for TIG welding and metallurgy',           ${indGas}, 'gas',               'cubic_meter', 95,       65,    31.6, 18000, 4000,  14, true,  'India',       true),
    ('IG-H2-001',  'Hydrogen',                      'High purity hydrogen for refinery processes',    ${indGas}, 'gas',               'cubic_meter', 180,      122,   32.2, 5000,  1000,  21, true,  'India',       true),
    ('EQ-CYL-O2',  'Oxygen Cylinder 47L',           'Steel cylinder 47L, 200 bar, medical grade',    ${gasEqp}, 'cylinder',          'unit',        8500,     6000,  29.4, 2500,  500,   21, true,  'India',       true),
    ('EQ-REG-001', 'Medical Gas Regulator',         'Dual-stage regulator, 0-4 bar outlet',          ${gasEqp}, 'equipment',         'unit',        15500,    10800, 30.3, 850,   150,   30, true,  'Germany',     true),
    ('EQ-MAN-001', 'Gas Manifold System',           'Automatic changeover manifold, 10+10 cylinder',  ${gasEqp}, 'equipment',         'unit',        185000,   128000,30.8, 45,    10,    45, true,  'Germany',     true),
    ('EQ-ALR-001', 'Medical Gas Alarm Panel',       'Area alarm panel with visual/audio alerts',      ${gasEqp}, 'equipment',         'unit',        45000,    31000, 31.1, 120,   20,    30, true,  'UK',          true),
    ('SV-MGPL-SM', 'MGPL Small Ward Installation',  'Medical gas pipeline for ward up to 30 beds',    ${mgpl},   'mgpl_project',      'project',     1800000,  1260000,30.0, 0,     0,     90, false, 'Bangladesh',  true),
    ('SV-MGPL-LG', 'MGPL Large Hospital System',   'Complete hospital MGPL including ICU/OT',        ${mgpl},   'mgpl_project',      'project',     8500000,  5950000,30.0, 0,     0,     180,false, 'Bangladesh',  true),
    ('SV-ASU-SM',  'Small ASU Plant (50 TPD)',      'Air separation unit, 50 tonnes/day O2+N2',       ${asu},    'asu_project',       'project',     45000000, 36000000,20.0,0,     0,     365,true,  'China',       true),
    ('SV-ENG-001', 'Engineering & Commissioning',   'On-site engineering services and commissioning', ${asu},    'engineering_service','hour',       3500,     2200,  37.1, 0,     0,     0,  false, 'Bangladesh',  true)
    RETURNING id, sku, name, family_id`);
  const P = Object.fromEntries(products.map(p => [p.sku, p.id]));
  console.log("  ✓ Products");

  // ── 4. CUSTOMERS ──────────────────────────────────────────────────────────
  const customerData = [
    ['Dhaka Medical College Hospital',     'DMCH',     'hospital',       'Dhaka',       'Dhaka',     'Dhaka',    'good',   30, 92, 8500000,  450000,  80000,  U.hd_sales],
    ['Square Hospital Limited',            'Square',   'hospital',       'Dhaka',       'Dhaka',     'Dhaka',    'good',   45, 88, 7200000,  380000,  0,      U.hd_sales],
    ['United Hospital Ltd',                'United',   'hospital',       'Dhaka',       'Dhaka',     'Dhaka',    'good',   30, 90, 6800000,  320000,  0,      U.sales_exec],
    ['Evermore Medical Centre',            'Evermore', 'hospital',       'Dhaka',       'Dhaka',     'Dhaka',    'watch',  45, 72, 3200000,  280000,  95000,  U.sales_exec],
    ['Chattogram Medical College Hospital','CMCH',     'hospital',       'Chattogram',  'Chattogram','Chittagong','good',  30, 85, 5100000,  290000,  0,      U.hd_sales],
    ['MAG Osmani Medical College',         'Osmani',   'hospital',       'Sylhet',      'Sylhet',    'Sylhet',   'good',  45, 80, 2800000,  190000,  0,      U.sales_exec],
    ['Rajshahi Medical College Hospital',  'RMCH',     'hospital',       'Rajshahi',    'Rajshahi',  'Rajshahi', 'good',  60, 78, 2200000,  160000,  0,      U.sales_exec],
    ['BSRM Steel Mills Limited',           'BSRM',     'industrial',     'Chattogram',  'Chattogram','Chittagong','good', 45, 87, 12500000, 680000,  0,      U.hd_sales],
    ['Bengal Steel Industries',            'Bengal Steel','industrial',  'Dhaka',       'Dhaka',     'Dhaka',    'watch', 45, 68, 4800000,  380000,  120000, U.sales_exec],
    ['Meghna Group of Industries',         'Meghna',   'industrial',     'Narayanganj', 'Dhaka',     'Dhaka',    'good',  30, 83, 9200000,  520000,  0,      U.hd_sales],
    ['ACI Limited',                        'ACI',      'pharmaceutical', 'Dhaka',       'Dhaka',     'Dhaka',    'good',  30, 91, 5500000,  310000,  0,      U.hd_sales],
    ['Square Pharmaceuticals',             'Square Pharma','pharmaceutical','Pabna',    'Pabna',     'Rajshahi', 'good',  45, 89, 4800000,  270000,  0,      U.sales_exec],
    ['Incepta Pharmaceuticals',            'Incepta',  'pharmaceutical', 'Dhaka',       'Dhaka',     'Dhaka',    'good',  30, 86, 3900000,  220000,  0,      U.sales_exec],
    ['Bangabandhu Sheikh Mujib Medical University','BSMMU','government', 'Dhaka',       'Dhaka',     'Dhaka',    'good',  60, 84, 6200000,  420000,  0,      U.hd_sales],
    ['Directorate General of Health Services','DGHS',  'government',     'Dhaka',       'Dhaka',     'Dhaka',    'good',  90, 79, 3800000,  280000,  0,      U.hd_sales],
    ['Rupsha Shipbuilding & Engineering',  'Rupsha',   'industrial',     'Khulna',      'Khulna',    'Khulna',   'hold',  45, 58, 2100000,  180000,  145000, U.sales_exec],
    ['Padma General Hospital',             'Padma',    'hospital',       'Dhaka',       'Dhaka',     'Dhaka',    'watch', 30, 65, 1800000,  250000,  85000,  U.sales_exec],
    ['Bangladesh Steel Re-Rolling Mills',  'BSRM2',   'industrial',     'Chattogram',  'Chattogram','Chittagong','good', 45, 81, 3500000,  190000,  0,      U.hd_sales],
    ['Khulna Power Company',               'KPCL',     'government',     'Khulna',      'Khulna',    'Khulna',   'good', 60, 76, 2900000,  210000,  0,      U.sales_exec],
    ['Sonargaon Janapath Hospital',        'Sonargaon','hospital',       'Narayanganj', 'Dhaka',     'Dhaka',    'good', 30, 70, 1500000,  120000,  0,      U.sales_exec],
    ['Sylhet MAG Osmani Medical',          'SMOM',     'hospital',       'Sylhet',      'Sylhet',    'Sylhet',   'good', 45, 75, 2100000,  155000,  0,      U.sales_exec],
    ['Popular Medical Centre',             'Popular',  'hospital',       'Dhaka',       'Dhaka',     'Dhaka',    'watch',30, 69, 1900000,  180000,  62000,  U.sales_exec],
  ];

  const { rows: customers } = await db.query(`
    INSERT INTO customers (name, short_name, segment, city, district, division, credit_status, payment_terms_days, health_score, lifetime_revenue, outstanding_balance, overdue_balance, relationship_owner_id, is_active)
    SELECT * FROM UNNEST(
      $1::text[], $2::text[], $3::customersegment[], $4::text[], $5::text[], $6::text[],
      $7::creditstatus[], $8::int[], $9::float[], $10::float[], $11::float[], $12::float[],
      $13::int[], $14::bool[]
    ) AS t(name,short_name,segment,city,district,division,credit_status,payment_terms_days,health_score,lifetime_revenue,outstanding_balance,overdue_balance,relationship_owner_id,is_active)
    RETURNING id, name, segment`,
    customerData.reduce((cols, row) => { row.forEach((v, i) => cols[i].push(v)); cols[13].push(true); return cols; },
      Array.from({length: 14}, () => []))
  );
  const C = Object.fromEntries(customers.map(c => [c.name.split(' ')[0], c.id]));
  const custIds = customers.map(c => c.id);
  console.log("  ✓ Customers");

  // Customer contacts
  for (const cust of customers) {
    const fn = cust.name.split(' ')[0];
    await db.query(`
      INSERT INTO customer_contacts (customer_id, name, title, department, phone, email, is_primary) VALUES
      ($1, $2, 'Director', 'Medical/Operations', '+880-171-' || $3, lower($4) || '@' || lower(regexp_replace($5, '[^a-zA-Z]', '', 'g')) || '.com.bd', true),
      ($1, $2 || ' Deputy', 'Deputy Director', 'Finance', '+880-172-' || $3, 'finance@' || lower(regexp_replace($5, '[^a-zA-Z]', '', 'g')) || '.com.bd', false)`,
      [cust.id, fn + ' Rahman', Math.floor(1000000 + Math.random()*8999999).toString(), fn, cust.name]);
  }
  console.log("  ✓ Customer contacts");

  // Customer sites
  for (const cust of customers) {
    await db.query(`
      INSERT INTO customer_sites (customer_id, name, address, city, is_primary) VALUES
      ($1, 'Main Premises', '1 ' || $2 || ' Road', $3, true)`,
      [cust.id, cust.name.split(' ')[0], customerData.find(r => r[0] === cust.name)?.[3] ?? 'Dhaka']);
  }
  console.log("  ✓ Customer sites");

  // ── 5. VENDORS ────────────────────────────────────────────────────────────
  const vendorData = [
    ['Bangladesh Industrial Gases Ltd', 'BIGL', 'gas_supplier', 'Bangladesh', 'Narayanganj', 96.2, 0.8, 2.1, 3.2, 18500000, 'low',    true],
    ['Indo-Gas Equipment Pvt Ltd',      'IGEL', 'equipment_manufacturer','India','Mumbai',  88.5, 3.2, 8.5, 2.8, 12800000, 'medium', true],
    ['Linde Bangladesh',                'Linde','gas_supplier', 'Bangladesh','Dhaka',        98.1, 0.5, 1.8, 1.5, 22000000, 'low',    true],
    ['BOC Bangladesh',                  'BOC',  'gas_supplier', 'Bangladesh','Chattogram',   95.8, 0.9, 2.5, 2.1, 15600000, 'low',    true],
    ['Delta Engineering Works',         'DEW',  'component_supplier','Bangladesh','Dhaka',   82.0, 4.1, 9.7, 3.5, 8200000,  'high',   true],
    ['Siemens Healthineers BD',         'SHB',  'equipment_manufacturer','Germany','Munich', 97.5, 0.3, 5.2, 1.2, 31000000, 'low',    true],
    ['Air Liquide (Asia)',              'AL',   'gas_supplier', 'Singapore','Singapore',     99.0, 0.2, 3.8, 0.8, 9500000,  'low',    true],
    ['Dräger Medical Bangladesh',       'Drager','equipment_manufacturer','Germany','Lübeck',96.8, 0.6, 6.1, 1.8, 14200000, 'low',    true],
    ['Praxair Bangladesh',              'Praxair','gas_supplier','Bangladesh','Dhaka',       91.2, 1.8, 4.2, 2.9, 11800000, 'medium', true],
    ['China National Air Separation',   'CNAS', 'equipment_manufacturer','China','Beijing',  85.5, 2.8, 12.5,4.2, 28000000, 'medium', true],
    ['Chittagong Engineering Services', 'CES',  'engineering_contractor','Bangladesh','Chattogram',78.0,6.5,5.2,8.5,6800000,'high',  true],
    ['Dhaka Logistics & Transport',     'DLT',  'logistics',    'Bangladesh','Dhaka',        90.5, 0.8, 3.8, 3.2, 4200000,  'low',    true],
  ];

  const { rows: vendors } = await db.query(`
    INSERT INTO vendors (name, short_name, category, country, city, on_time_delivery_pct, defect_rate_pct, avg_lead_time_days, price_variance_pct, total_spend_ytd, overall_risk, is_approved, is_active)
    SELECT * FROM UNNEST(
      $1::text[], $2::text[], $3::vendorcategory[], $4::text[], $5::text[],
      $6::float[], $7::float[], $8::float[], $9::float[], $10::float[],
      $11::vendorrisk[], $12::bool[], $13::bool[]
    ) AS t RETURNING id, name`,
    vendorData.reduce((cols, row) => {
      row.forEach((v, i) => cols[i].push(i >= 11 ? (v === true) : v));
      cols[12].push(true); // is_active
      return cols;
    }, Array.from({length: 13}, () => []))
  );
  const V = Object.fromEntries(vendors.map(v => [v.name.split(' ')[0], v.id]));
  const vendIds = vendors.map(v => v.id);
  console.log("  ✓ Vendors");

  // Vendor contacts
  for (const vend of vendors) {
    await db.query(`
      INSERT INTO vendor_contacts (vendor_id, name, title, phone, email, is_primary) VALUES
      ($1, 'Sales Manager', 'Regional Sales Manager', '+880-171-1234567', 'sales@' || lower(regexp_replace($2, '[^a-zA-Z]', '', 'g')) || '.com', true)`,
      [vend.id, vend.name]);
  }

  // Vendor certifications
  for (const vend of vendors) {
    await db.query(`
      INSERT INTO vendor_certifications (vendor_id, name, issuer, issued_date, expiry_date, is_valid) VALUES
      ($1, 'ISO 9001:2015', 'Bureau Veritas', '2022-01-15', '2025-01-15', true),
      ($1, 'ISO 13485', 'TÜV SÜD', '2021-06-01', '2024-06-01', true)`,
      [vend.id]);
  }
  console.log("  ✓ Vendors, contacts, certifications");

  // ── 6. OPPORTUNITIES ──────────────────────────────────────────────────────
  const oppStages = ['lead_identified','qualified','solution_design','boq_prepared','bid_submitted','commercial_negotiation','won','won','lost','on_hold'];
  const oppRisks  = ['low','medium','high'];
  const projTypes  = ['mgpl','asu','industrial_gas','engineering','service'];
  const oppInserts = [];

  const selectedCusts = customers.slice(0, 18);
  for (let i = 0; i < 65; i++) {
    const cust = selectedCusts[i % selectedCusts.length];
    const stage = oppStages[i % oppStages.length];
    const risk  = oppRisks[i % oppRisks.length];
    const ptype = projTypes[i % projTypes.length];
    const val   = Math.round((500000 + Math.random() * 25000000) / 50000) * 50000;
    const prob  = stage === 'won' ? 100 : stage === 'lost' ? 0 : 15 + Math.floor(Math.random() * 70);
    const margin= 18 + Math.random() * 15;
    const closeDate = new Date(2025, Math.floor(Math.random() * 18), 15);
    const prod = products[i % products.length];
    oppInserts.push([
      `OPP-2025-${String(i+1).padStart(3,'0')}`,
      `${ptype === 'mgpl' ? 'MGPL' : ptype === 'asu' ? 'ASU' : 'Gas Supply'} Project — ${cust.name.split(' ').slice(0,2).join(' ')}`,
      cust.id, prod.id, ptype, stage, val, Math.round(margin*10)/10, prob,
      closeDate.toISOString().split('T')[0],
      i % 3 === 0 ? new Date(2025, Math.floor(Math.random() * 12) + 1, 28).toISOString().split('T')[0] : null,
      i % 2 === 0 ? U.hd_sales : U.sales_exec,
      risk, Math.floor(Math.random() * 60),
    ]);
  }

  const { rows: opps } = await db.query(`
    INSERT INTO opportunities (reference, title, customer_id, product_id, project_type, stage, value_bdt, expected_margin_pct, win_probability, expected_close_date, tender_deadline, owner_id, risk, days_in_stage, is_active)
    SELECT * FROM UNNEST(
      $1::text[], $2::text[], $3::int[], $4::int[], $5::text[], $6::opportunitystage[],
      $7::float[], $8::float[], $9::float[], $10::date[], $11::date[], $12::int[],
      $13::opportunityrisk[], $14::int[], $15::bool[]
    ) AS t RETURNING id, customer_id, stage`,
    [...Array(14).fill(null).map((_, i) => oppInserts.map(o => o[i])), oppInserts.map(() => true)]
  );
  console.log("  ✓ Opportunities");

  // Opportunity activities
  const actTypes = ['call','email','meeting','submission','note'];
  for (const opp of opps.slice(0, 40)) {
    const n = 2 + Math.floor(Math.random() * 4);
    for (let j = 0; j < n; j++) {
      const atype = actTypes[j % actTypes.length];
      const daysAgo = (n - j) * 12;
      await db.query(`
        INSERT INTO opportunity_activities (opportunity_id, activity_type, description, performed_by_id, created_at) VALUES
        ($1, $2, $3, $4, NOW() - ($5 || ' days')::interval)`,
        [opp.id, atype,
         atype === 'call' ? 'Follow-up call with procurement team — confirmed budget allocation' :
         atype === 'email' ? 'Sent technical specifications and compliance documents' :
         atype === 'meeting' ? 'Site visit and requirements gathering with clinical engineering' :
         atype === 'submission' ? 'Submitted technical and commercial bid documents' :
         'Internal note: Customer indicated preference for local supply partner',
         j % 2 === 0 ? U.hd_sales : U.sales_exec, daysAgo]);
    }
  }
  console.log("  ✓ Opportunity activities");

  // ── 7. PROJECTS ───────────────────────────────────────────────────────────
  const projStatuses = ['planning','active','active','on_hold','completed'];
  const wonOpps = opps.filter(o => o.stage === 'won').slice(0, 18);
  const projInserts = wonOpps.map((opp, i) => {
    const cval = Math.round((1000000 + Math.random() * 15000000) / 100000) * 100000;
    const status = projStatuses[i % projStatuses.length];
    const startDate = new Date(2024, Math.floor(Math.random() * 18), 1);
    return [
      `PROJ-2025-${String(i+1).padStart(3,'0')}`,
      `Gas System Project ${i + 1} — ${customers[i % customers.length].name.split(' ').slice(0,2).join(' ')}`,
      opp.customer_id, opp.id, 'mgpl', status, U.hd_operations, // use operations_manager
      startDate.toISOString().split('T')[0],
      new Date(startDate.getTime() + 180 * 86400000).toISOString().split('T')[0],
      cval, Math.round(cval * 0.72), Math.round(cval * (0.4 + Math.random() * 0.5)),
      20 + Math.random() * 12, 20 + Math.floor(Math.random() * 70),
    ];
  });

  // Fix: operations_manager id lookup
  const opsUser = users.find(u => u.role === 'operations_manager');
  const opsMgrId = opsUser ? opsUser.id : users[0].id;

  if (projInserts.length > 0) {
    await db.query(`
      INSERT INTO projects (reference, name, customer_id, opportunity_id, project_type, status, project_manager_id, start_date, end_date, contract_value, actual_cost, billed_amount, margin_pct, completion_pct)
      SELECT * FROM UNNEST(
        $1::text[], $2::text[], $3::int[], $4::int[], $5::projecttype[], $6::projectstatus[],
        $7::int[], $8::date[], $9::date[], $10::float[], $11::float[], $12::float[],
        $13::float[], $14::float[]
      ) AS t`,
      Array.from({length: 14}, (_, col) => projInserts.map(row => col === 6 ? opsMgrId : row[col]))
    );
  }
  console.log("  ✓ Projects");

  // ── 8. REQUISITIONS ───────────────────────────────────────────────────────
  const reqStages = ['requisition_raised','sourcing','vendors_contacted','rfq_issued','bids_received','negotiation','vendor_selected','po_issued','in_transit','delivered','closed'];
  const reqRisks  = ['low','medium','high','critical'];
  const reqUrgencies = ['routine','urgent','critical'];
  const categories = ['Medical Gas Cylinders','Industrial Gas Supply','Pipeline Equipment','Regulator & Valves','Safety Equipment','ASU Components','Engineering Materials','Logistics & Freight'];

  const reqInserts = [];
  for (let i = 0; i < 55; i++) {
    const cust = customers[i % customers.length];
    const stage = reqStages[i % reqStages.length];
    const risk  = reqRisks[i % reqRisks.length];
    const urgency = reqUrgencies[i % reqUrgencies.length];
    const val   = Math.round((50000 + Math.random() * 5000000) / 10000) * 10000;
    const reqByDate = new Date(Date.now() + (10 + Math.floor(Math.random() * 90)) * 86400000);
    reqInserts.push([
      `REQ-2025-${String(i+1).padStart(3,'0')}`,
      `${categories[i % categories.length]} — ${cust.name.split(' ').slice(0,2).join(' ')}`,
      categories[i % categories.length],
      cust.id, null, products[i % products.length].id,
      stage, reqByDate.toISOString().split('T')[0], val,
      U.buyer_id, Math.min(3, Math.floor(Math.random() * 4)),
      risk, urgency, 'pending',
      i % 5 === 0 ? 'AI Recommendation: Recommend BOC Bangladesh based on lowest total landed cost and highest OTD score (95.8%).' : null,
    ]);
  }

  const { rows: reqs } = await db.query(`
    INSERT INTO requisitions (reference, title, item_category, customer_id, project_id, product_id, stage, required_by_date, estimated_value_bdt, buyer_id, quotation_count, risk, urgency, approval_status, ai_recommendation, is_active)
    SELECT * FROM UNNEST(
      $1::text[], $2::text[], $3::text[], $4::int[], $5::int[], $6::int[],
      $7::requisitionstage[], $8::date[], $9::float[], $10::int[], $11::int[],
      $12::requisitionrisk[], $13::requisitionurgency[], $14::approvalstatus[], $15::text[], $16::bool[]
    ) AS t RETURNING id`,
    [...reqInserts[0].map((_, i) => reqInserts.map(r => r[i])), reqInserts.map(() => true)]
  );
  console.log("  ✓ Requisitions");

  // Quotations for first 35 requisitions
  for (let i = 0; i < Math.min(35, reqs.length); i++) {
    const basePrice = 50000 + Math.random() * 2000000;
    const vends = [vendIds[i % vendIds.length], vendIds[(i+1) % vendIds.length]];
    for (const vid of vends) {
      const price = basePrice * (0.9 + Math.random() * 0.25);
      const freight = price * 0.03;
      const customs = price * 0.05;
      const landed = price + freight + customs;
      await db.query(`
        INSERT INTO requisition_quotations (requisition_id, vendor_id, quoted_price, freight, customs, installation, lead_time_days, payment_terms, warranty_months, technical_compliance_pct, quality_score, on_time_delivery_pct, total_landed_cost, risk_adjusted_cost, is_recommended, recommendation_reason)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [reqs[i].id, vid, Math.round(price), Math.round(freight), Math.round(customs), 0,
         14 + Math.floor(Math.random() * 30), '50% advance, 50% on delivery', 12,
         85 + Math.random() * 15, 3.5 + Math.random() * 1.5, 88 + Math.random() * 10,
         Math.round(landed), Math.round(landed * 1.05),
         vid === vends[0], 'Lowest total landed cost with acceptable quality score']);
    }
  }
  console.log("  ✓ Requisition quotations");

  // ── 9. PURCHASE ORDERS ────────────────────────────────────────────────────
  const poStatuses = ['issued','acknowledged','in_transit','in_transit','delivered','invoiced','closed'];
  const { rows: pos } = await db.query(`
    INSERT INTO purchase_orders (po_number, vendor_id, requisition_id, status, issue_date, expected_delivery_date, actual_delivery_date, total_value_bdt, paid_amount, payment_terms, is_late, days_overdue)
    SELECT * FROM UNNEST(
      $1::text[], $2::int[], $3::int[], $4::postatus[], $5::date[], $6::date[], $7::date[],
      $8::float[], $9::float[], $10::text[], $11::bool[], $12::int[]
    ) AS t RETURNING id, vendor_id`,
    (() => {
      const rows = [];
      for (let i = 0; i < 50; i++) {
        const status = poStatuses[i % poStatuses.length];
        const val = Math.round((100000 + Math.random() * 8000000) / 10000) * 10000;
        const issueDate = new Date(Date.now() - (180 - i * 3) * 86400000);
        const expectedDel = new Date(issueDate.getTime() + 30 * 86400000);
        const isLate = status === 'in_transit' && i % 4 === 0;
        const daysOverdue = isLate ? 5 + Math.floor(Math.random() * 25) : 0;
        const actualDel = ['delivered','invoiced','closed'].includes(status)
          ? new Date(expectedDel.getTime() + (isLate ? daysOverdue * 86400000 : 0))
          : null;
        rows.push([
          `PO-2025-${String(i+1).padStart(3,'0')}`,
          vendIds[i % vendIds.length],
          i < reqs.length ? reqs[i].id : null,
          status, issueDate.toISOString().split('T')[0],
          expectedDel.toISOString().split('T')[0],
          actualDel ? actualDel.toISOString().split('T')[0] : null,
          val, ['invoiced','closed'].includes(status) ? val : Math.round(val * 0.5),
          '50% advance, 50% on delivery', isLate, daysOverdue,
        ]);
      }
      return rows[0].map((_, i) => rows.map(r => r[i]));
    })()
  );
  console.log("  ✓ Purchase orders");

  // ── 10. INVOICES ──────────────────────────────────────────────────────────
  const invStatuses = ['sent','sent','partially_paid','overdue','paid','paid'];
  const { rows: invs } = await db.query(`
    INSERT INTO invoices (invoice_number, customer_id, status, issue_date, due_date, subtotal, tax_amount, total_amount, paid_amount, outstanding_amount, days_overdue, aging_bucket)
    SELECT * FROM UNNEST(
      $1::text[], $2::int[], $3::invoicestatus[], $4::date[], $5::date[],
      $6::float[], $7::float[], $8::float[], $9::float[], $10::float[],
      $11::int[], $12::text[]
    ) AS t RETURNING id`,
    (() => {
      const rows = [];
      for (let i = 0; i < 65; i++) {
        const cust = customers[i % customers.length];
        const status = invStatuses[i % invStatuses.length];
        const subtotal = Math.round((200000 + Math.random() * 3000000) / 10000) * 10000;
        const tax = Math.round(subtotal * 0.15);
        const total = subtotal + tax;
        const issueDate = new Date(Date.now() - (120 - i) * 86400000);
        const dueDate = new Date(issueDate.getTime() + 30 * 86400000);
        const paidAmt = status === 'paid' ? total : status === 'partially_paid' ? Math.round(total * 0.5) : 0;
        const outstanding = total - paidAmt;
        const daysOverdue = status === 'overdue' ? 15 + Math.floor(Math.random() * 90) : 0;
        const bucket = daysOverdue <= 0 ? 'current' : daysOverdue <= 30 ? '0-30' : daysOverdue <= 90 ? '31-90' : '90+';
        rows.push([`INV-2025-${String(i+1).padStart(3,'0')}`, cust.id, status,
          issueDate.toISOString().split('T')[0], dueDate.toISOString().split('T')[0],
          subtotal, tax, total, paidAmt, outstanding, daysOverdue, bucket]);
      }
      return rows[0].map((_, i) => rows.map(r => r[i]));
    })()
  );
  console.log("  ✓ Invoices");

  // ── 11. SALES HISTORY (30 months ending current month) ────────────────────
  const verticals = ['Medical Gas','Industrial Gas','Medical Pipeline','ASU Projects','Engineering Services'];
  const salesRows = [];
  const now = new Date();
  const historyMonths = 30;
  for (let m = 0; m < historyMonths; m++) {
    const periodDate = new Date(now.getFullYear(), now.getMonth() - (historyMonths - 1 - m), 1);
    for (let c = 0; c < Math.min(12, customers.length); c++) {
      for (let p = 0; p < Math.min(6, products.length); p++) {
        if ((c + p + m) % 3 === 0) continue; // sparse but realistic
        const rev = Math.round((80000 + Math.random() * 1200000) / 1000) * 1000;
        const cost = Math.round(rev * (0.65 + Math.random() * 0.08));
        const gp = rev - cost;
        const margin = Math.round((gp / rev) * 1000) / 10;
        const qty = Math.floor(10 + Math.random() * 200);
        const vertical = verticals[p % verticals.length];
        const salesperson = c % 2 === 0 ? U.hd_sales : U.sales_exec;
        salesRows.push([periodDate.toISOString().split('T')[0], customers[c].id, products[p].id, salesperson, vertical, rev, cost, gp, margin, qty]);
      }
    }
  }

  for (let i = 0; i < salesRows.length; i += 200) {
    const batch = salesRows.slice(i, i + 200);
    await db.query(`
      INSERT INTO sales_history (period_month, customer_id, product_id, salesperson_id, business_vertical, revenue_bdt, cost_bdt, gross_profit_bdt, gross_margin_pct, quantity)
      SELECT * FROM UNNEST($1::date[],$2::int[],$3::int[],$4::int[],$5::text[],$6::float[],$7::float[],$8::float[],$9::float[],$10::int[]) AS t`,
      batch[0].map((_, i) => batch.map(r => r[i]))
    );
  }
  console.log(`  ✓ Sales history (${salesRows.length} records)`);

  // ── 12. DEMAND HISTORY ────────────────────────────────────────────────────
  const demandRows = [];
  for (let m = 0; m < historyMonths; m++) {
    const periodDate = new Date(now.getFullYear(), now.getMonth() - (historyMonths - 1 - m), 1);
    for (let p = 0; p < products.length; p++) {
      for (let c = 0; c < Math.min(8, customers.length); c++) {
        if ((p + c + m) % 2 === 0) {
          const qty = Math.floor(20 + Math.random() * 500);
          demandRows.push([products[p].id, customers[c].id, periodDate.toISOString().split('T')[0], qty, 'units', 'Dhaka']);
        }
      }
    }
  }

  for (let i = 0; i < demandRows.length; i += 300) {
    const batch = demandRows.slice(i, i + 300);
    await db.query(`
      INSERT INTO demand_history (product_id, customer_id, period_month, quantity, unit, location)
      SELECT * FROM UNNEST($1::int[],$2::int[],$3::date[],$4::float[],$5::text[],$6::text[]) AS t`,
      batch[0].map((_, i) => batch.map(r => r[i]))
    );
  }
  console.log(`  ✓ Demand history (${demandRows.length} records)`);

  // ── 13. DEMAND FORECASTS ──────────────────────────────────────────────────
  const forecastRows = [];
  const futureMonths = [
    new Date(2026, 6, 1), new Date(2026, 7, 1), new Date(2026, 8, 1)
  ];
  for (const prod of products) {
    for (const fMonth of futureMonths) {
      const baseQty = 100 + Math.random() * 800;
      const stock = Math.random() > 0.3 ? Math.floor(baseQty * (0.3 + Math.random() * 1.2)) : Math.floor(baseQty * 0.1);
      const openPO = Math.random() > 0.5 ? Math.floor(baseQty * 0.3) : 0;
      const shortage = Math.max(0, baseQty - stock - openPO);
      const surplus  = Math.max(0, stock + openPO - baseQty);
      const reorderDate = shortage > 0
        ? new Date(fMonth.getTime() - 30 * 86400000).toISOString().split('T')[0]
        : null;
      forecastRows.push([
        prod.id, fMonth.toISOString().split('T')[0],
        Math.round(baseQty), Math.round(baseQty * 0.85), Math.round(baseQty * 1.15),
        Math.round(stock), Math.round(openPO),
        Math.round(shortage), Math.round(surplus),
        reorderDate, shortage > 0 ? Math.round(shortage * 1.2) : 0,
      ]);
    }
  }

  await db.query(`
    INSERT INTO demand_forecasts (product_id, period_month, forecast_quantity, lower_bound, upper_bound, available_stock, open_po_quantity, expected_shortage, expected_surplus, suggested_reorder_date, suggested_order_quantity)
    SELECT * FROM UNNEST($1::int[],$2::date[],$3::float[],$4::float[],$5::float[],$6::float[],$7::float[],$8::float[],$9::float[],$10::date[],$11::float[]) AS t`,
    forecastRows[0].map((_, i) => forecastRows.map(r => r[i]))
  );
  console.log(`  ✓ Demand forecasts (${forecastRows.length} records)`);

  // ── Done ──────────────────────────────────────────────────────────────────
  const counts = await Promise.all([
    db.query('SELECT COUNT(*) FROM users'),
    db.query('SELECT COUNT(*) FROM customers'),
    db.query('SELECT COUNT(*) FROM vendors'),
    db.query('SELECT COUNT(*) FROM opportunities'),
    db.query('SELECT COUNT(*) FROM sales_history'),
    db.query('SELECT COUNT(*) FROM demand_forecasts'),
  ]);
  console.log(`\nSeed complete!`);
  console.log(`  users: ${counts[0].rows[0].count}  customers: ${counts[1].rows[0].count}  vendors: ${counts[2].rows[0].count}`);
  console.log(`  opportunities: ${counts[3].rows[0].count}  sales_history: ${counts[4].rows[0].count}  forecasts: ${counts[5].rows[0].count}`);
  await pool.end();
}

run().catch(e => { console.error(e); process.exit(1); });
