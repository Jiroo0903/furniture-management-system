import { getDb, saveDatabase } from './connection'

const MIGRATIONS = [
  {
    version: 1,
    name: '001_initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS product_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
        product_code TEXT NOT NULL UNIQUE,
        product_name TEXT NOT NULL,
        model TEXT,
        specification TEXT,
        status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','discontinued','development')),
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

      CREATE TABLE IF NOT EXISTS document_types (
        id TEXT PRIMARY KEY,
        parent_id TEXT REFERENCES document_types(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_required INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_doctypes_parent ON document_types(parent_id);

      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        document_type_id TEXT NOT NULL REFERENCES document_types(id) ON DELETE RESTRICT,
        file_name TEXT NOT NULL,
        file_path TEXT NOT NULL,
        file_size INTEGER NOT NULL DEFAULT 0,
        file_md5 TEXT,
        version INTEGER NOT NULL DEFAULT 1,
        description TEXT,
        uploaded_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_docs_product ON documents(product_id);
      CREATE INDEX IF NOT EXISTS idx_docs_doctype ON documents(document_type_id);

      CREATE TABLE IF NOT EXISTS document_versions (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        file_name TEXT NOT NULL,
        file_path TEXT NOT NULL,
        file_size INTEGER NOT NULL DEFAULT 0,
        file_md5 TEXT,
        change_note TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_docvers_doc ON document_versions(document_id);

      CREATE TABLE IF NOT EXISTS development_logs (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        log_date TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        log_type TEXT NOT NULL DEFAULT 'general' CHECK(log_type IN ('general','milestone','issue','decision')),
        attachments TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_devlog_product ON development_logs(product_id);
      CREATE INDEX IF NOT EXISTS idx_devlog_date ON development_logs(log_date);

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `
  },
  {
    version: 2,
    name: '002_add_product_color_and_image',
    sql: `
      ALTER TABLE products ADD COLUMN color TEXT;
      ALTER TABLE products ADD COLUMN image_path TEXT;
    `
  },
  {
    version: 3,
    name: '003_product_tags_series_status',
    sql: `
      PRAGMA foreign_keys = OFF;

      -- 标签定义表
      CREATE TABLE IF NOT EXISTS product_tags (
        id TEXT PRIMARY KEY,
        tag_type TEXT NOT NULL CHECK(tag_type IN ('material','space','style')),
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      -- 产品-标签关联表
      CREATE TABLE IF NOT EXISTS product_tag_mapping (
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        tag_id TEXT NOT NULL REFERENCES product_tags(id) ON DELETE CASCADE,
        PRIMARY KEY (product_id, tag_id)
      );

      -- 产品系列表
      CREATE TABLE IF NOT EXISTS product_series (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_series_category ON product_series(category_id);

      -- 重建 products 表（扩展 status CHECK、新增 series_id、status_entered_at）
      CREATE TABLE products_new (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
        series_id TEXT REFERENCES product_series(id) ON DELETE SET NULL,
        product_code TEXT NOT NULL UNIQUE,
        product_name TEXT NOT NULL,
        model TEXT,
        specification TEXT,
        color TEXT,
        status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','design','prototype','review','trial','production','discontinued')),
        notes TEXT,
        image_path TEXT,
        status_entered_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      INSERT INTO products_new (id, category_id, product_code, product_name, model, specification, color, status, notes, image_path, status_entered_at, created_at, updated_at)
      SELECT id, category_id, product_code, product_name, model, specification, color,
        CASE status
          WHEN 'development' THEN 'draft'
          WHEN 'active' THEN 'production'
          WHEN 'discontinued' THEN 'discontinued'
          ELSE 'draft'
        END,
        notes, image_path,
        COALESCE(updated_at, datetime('now','localtime')),
        created_at, updated_at
      FROM products;

      DROP TABLE products;
      ALTER TABLE products_new RENAME TO products;
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
      CREATE INDEX IF NOT EXISTS idx_products_series ON products(series_id);

      -- 状态变更日志表
      CREATE TABLE IF NOT EXISTS product_status_log (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        from_status TEXT,
        to_status TEXT NOT NULL,
        notes TEXT,
        changed_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_status_log_product ON product_status_log(product_id);

      PRAGMA foreign_keys = ON;
    `
  },
  {
    version: 4,
    name: '004_users_and_operation_logs',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin','designer','production_supervisor','warehouse_admin')),
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS operation_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        username TEXT,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        details TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_oplog_created ON operation_logs(created_at);
      CREATE INDEX IF NOT EXISTS idx_oplog_entity ON operation_logs(entity_type, entity_id);
    `
  },
  {
    version: 5,
    name: '005_bom_inventory_customer_supplier',
    sql: `
      PRAGMA foreign_keys = OFF;

      CREATE TABLE IF NOT EXISTS product_colors (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        color_code TEXT NOT NULL,
        color_name TEXT NOT NULL,
        color_sample_path TEXT,
        is_default INTEGER DEFAULT 0,
        sort_order INTEGER DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_colors_product ON product_colors(product_id);

      CREATE TABLE IF NOT EXISTS bom_panels (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        panel_name TEXT NOT NULL,
        panel_code TEXT NOT NULL,
        material_type TEXT NOT NULL,
        length_mm INTEGER NOT NULL,
        width_mm INTEGER NOT NULL,
        thickness_mm INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        edge_banding TEXT,
        drilling_notes TEXT,
        grain_direction TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_bom_panels_product ON bom_panels(product_id);

      CREATE TABLE IF NOT EXISTS bom_hardware (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        hardware_name TEXT NOT NULL,
        hardware_code TEXT NOT NULL,
        specification TEXT,
        unit TEXT NOT NULL DEFAULT '个',
        quantity_per_set REAL NOT NULL,
        supplier_id TEXT,
        unit_cost REAL,
        sort_order INTEGER DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_bom_hw_product ON bom_hardware(product_id);

      CREATE TABLE IF NOT EXISTS packaging_plans (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        plan_name TEXT NOT NULL,
        packages_per_set INTEGER NOT NULL DEFAULT 1,
        total_volume_cbm REAL,
        total_weight_kg REAL,
        packaging_materials TEXT,
        stacking_notes TEXT,
        is_default INTEGER DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_pkg_plan_product ON packaging_plans(product_id);

      CREATE TABLE IF NOT EXISTS packaging_details (
        id TEXT PRIMARY KEY,
        plan_id TEXT NOT NULL REFERENCES packaging_plans(id) ON DELETE CASCADE,
        package_no INTEGER NOT NULL,
        package_type TEXT,
        dimensions TEXT,
        weight_kg REAL,
        contents TEXT,
        sort_order INTEGER DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_pkg_detail_plan ON packaging_details(plan_id);

      CREATE TABLE IF NOT EXISTS warehouses (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        warehouse_type TEXT NOT NULL CHECK(warehouse_type IN ('finished','panel','hardware','return')),
        address TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS storage_locations (
        id TEXT PRIMARY KEY,
        warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
        location_code TEXT NOT NULL,
        UNIQUE(warehouse_id, location_code)
      );
      CREATE INDEX IF NOT EXISTS idx_loc_warehouse ON storage_locations(warehouse_id);

      CREATE TABLE IF NOT EXISTS inventory_finished (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL REFERENCES products(id),
        warehouse_id TEXT NOT NULL REFERENCES warehouses(id),
        location_id TEXT REFERENCES storage_locations(id),
        quantity INTEGER NOT NULL DEFAULT 0,
        locked_quantity INTEGER NOT NULL DEFAULT 0,
        safety_stock INTEGER DEFAULT 5,
        last_cost_price REAL,
        UNIQUE(product_id, warehouse_id)
      );
      CREATE INDEX IF NOT EXISTS idx_inv_fin_product ON inventory_finished(product_id);

      CREATE TABLE IF NOT EXISTS inventory_panels (
        id TEXT PRIMARY KEY,
        panel_code TEXT NOT NULL,
        material_type TEXT NOT NULL,
        length_mm INTEGER NOT NULL,
        width_mm INTEGER NOT NULL,
        thickness_mm INTEGER NOT NULL,
        warehouse_id TEXT NOT NULL REFERENCES warehouses(id),
        location_id TEXT REFERENCES storage_locations(id),
        quantity INTEGER NOT NULL DEFAULT 0,
        locked_quantity INTEGER NOT NULL DEFAULT 0,
        safety_stock INTEGER DEFAULT 0,
        UNIQUE(panel_code, material_type, length_mm, width_mm, thickness_mm, warehouse_id)
      );

      CREATE TABLE IF NOT EXISTS inventory_hardware (
        id TEXT PRIMARY KEY,
        hardware_code TEXT NOT NULL,
        hardware_name TEXT NOT NULL,
        specification TEXT,
        unit TEXT DEFAULT '个',
        warehouse_id TEXT NOT NULL REFERENCES warehouses(id),
        location_id TEXT REFERENCES storage_locations(id),
        quantity REAL NOT NULL DEFAULT 0,
        locked_quantity REAL NOT NULL DEFAULT 0,
        safety_stock REAL DEFAULT 0,
        UNIQUE(hardware_code, warehouse_id)
      );

      CREATE TABLE IF NOT EXISTS stock_transactions (
        id TEXT PRIMARY KEY,
        transaction_no TEXT NOT NULL UNIQUE,
        transaction_type TEXT NOT NULL CHECK(transaction_type IN (
          'purchase_in','production_in','return_in','transfer_in',
          'sale_out','production_out','transfer_out','loss_out','adjustment'
        )),
        warehouse_id TEXT NOT NULL REFERENCES warehouses(id),
        reference_type TEXT,
        reference_id TEXT,
        operator_id TEXT REFERENCES users(id),
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS stock_transaction_items (
        id TEXT PRIMARY KEY,
        transaction_id TEXT NOT NULL REFERENCES stock_transactions(id) ON DELETE CASCADE,
        inventory_type TEXT NOT NULL CHECK(inventory_type IN ('finished','panel','hardware')),
        item_id TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit_cost REAL,
        location_id TEXT REFERENCES storage_locations(id),
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        customer_code TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL,
        contact_person TEXT,
        phone TEXT,
        address TEXT,
        customer_type TEXT CHECK(customer_type IN ('dealer','retail','project','export')),
        payment_terms TEXT,
        credit_limit REAL,
        notes TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        supplier_code TEXT NOT NULL UNIQUE,
        supplier_name TEXT NOT NULL,
        supplier_type TEXT CHECK(supplier_type IN ('panel','hardware','packaging','logistics','other')),
        contact_person TEXT,
        phone TEXT,
        address TEXT,
        payment_terms TEXT,
        is_active INTEGER DEFAULT 1,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      -- 扩展 users 角色 CHECK 约束
      CREATE TABLE IF NOT EXISTS users_new (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin','designer','sales_manager','salesperson','purchaser','production_supervisor','warehouse_admin','accountant')),
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      INSERT OR IGNORE INTO users_new (id, username, display_name, role, is_active, created_at)
        SELECT id, username, display_name, role, is_active, created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;

      PRAGMA foreign_keys = ON;
    `
  },
  {
    version: 6,
    name: '006_sales_purchase_finance',
    sql: `
      PRAGMA foreign_keys = OFF;

      -- ═══════════════ 销售订单 ═══════════════
      CREATE TABLE IF NOT EXISTS sales_orders (
        id TEXT PRIMARY KEY,
        order_no TEXT NOT NULL UNIQUE,
        customer_id TEXT NOT NULL REFERENCES customers(id),
        order_date TEXT NOT NULL,
        delivery_date TEXT,
        order_status TEXT NOT NULL DEFAULT 'draft' CHECK(order_status IN (
          'draft','confirmed','partial_delivered','delivered','cancelled','returned'
        )),
        total_amount REAL DEFAULT 0,
        deposit_amount REAL DEFAULT 0,
        payment_status TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partial','paid')),
        salesperson_id TEXT REFERENCES users(id),
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_so_customer ON sales_orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_so_status ON sales_orders(order_status);

      CREATE TABLE IF NOT EXISTS sales_order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL REFERENCES products(id),
        color_id TEXT REFERENCES product_colors(id),
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        discount REAL DEFAULT 1.00,
        line_total REAL NOT NULL,
        delivered_quantity INTEGER DEFAULT 0,
        notes TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_soi_order ON sales_order_items(order_id);

      -- ═══════════════ 发货单 ═══════════════
      CREATE TABLE IF NOT EXISTS delivery_orders (
        id TEXT PRIMARY KEY,
        delivery_no TEXT NOT NULL UNIQUE,
        sales_order_id TEXT NOT NULL REFERENCES sales_orders(id),
        delivery_date TEXT NOT NULL,
        delivery_status TEXT DEFAULT 'pending' CHECK(delivery_status IN ('pending','shipped','signed','returned')),
        logistics_company TEXT,
        tracking_no TEXT,
        freight_amount REAL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_del_order ON delivery_orders(sales_order_id);

      CREATE TABLE IF NOT EXISTS delivery_items (
        id TEXT PRIMARY KEY,
        delivery_id TEXT NOT NULL REFERENCES delivery_orders(id) ON DELETE CASCADE,
        order_item_id TEXT NOT NULL REFERENCES sales_order_items(id),
        quantity INTEGER NOT NULL,
        warehouse_id TEXT NOT NULL REFERENCES warehouses(id)
      );
      CREATE INDEX IF NOT EXISTS idx_di_delivery ON delivery_items(delivery_id);

      -- ═══════════════ 退货单 ═══════════════
      CREATE TABLE IF NOT EXISTS return_orders (
        id TEXT PRIMARY KEY,
        return_no TEXT NOT NULL UNIQUE,
        sales_order_id TEXT REFERENCES sales_orders(id),
        delivery_id TEXT REFERENCES delivery_orders(id),
        return_date TEXT NOT NULL,
        return_reason TEXT,
        return_type TEXT CHECK(return_type IN ('quality','logistics','customer','other')),
        processing_status TEXT DEFAULT 'pending' CHECK(processing_status IN ('pending','received','refunded','repaired','scrapped')),
        refund_amount REAL,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS return_items (
        id TEXT PRIMARY KEY,
        return_id TEXT NOT NULL REFERENCES return_orders(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL REFERENCES products(id),
        quantity INTEGER NOT NULL,
        unit_price REAL,
        return_reason_detail TEXT,
        disposition TEXT CHECK(disposition IN ('restock','repair','scrap'))
      );

      -- ═══════════════ 采购订单 ═══════════════
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id TEXT PRIMARY KEY,
        order_no TEXT NOT NULL UNIQUE,
        supplier_id TEXT NOT NULL REFERENCES suppliers(id),
        order_date TEXT NOT NULL,
        expected_date TEXT,
        order_status TEXT DEFAULT 'draft' CHECK(order_status IN (
          'draft','ordered','partial_received','received','cancelled'
        )),
        total_amount REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0,
        payment_status TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partial','paid')),
        purchaser_id TEXT REFERENCES users(id),
        source_type TEXT,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_po_supplier ON purchase_orders(supplier_id);

      CREATE TABLE IF NOT EXISTS purchase_order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
        material_type TEXT NOT NULL CHECK(material_type IN ('panel','hardware','packaging','other')),
        material_code TEXT NOT NULL,
        material_name TEXT NOT NULL,
        specification TEXT,
        unit TEXT,
        quantity REAL NOT NULL,
        unit_price REAL NOT NULL,
        received_quantity REAL DEFAULT 0,
        line_total REAL NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_poi_order ON purchase_order_items(order_id);

      -- 供应商价格库
      CREATE TABLE IF NOT EXISTS supplier_prices (
        id TEXT PRIMARY KEY,
        supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
        material_type TEXT NOT NULL CHECK(material_type IN ('panel','hardware','packaging','other')),
        material_code TEXT NOT NULL,
        unit TEXT,
        unit_price REAL NOT NULL,
        min_order_qty REAL,
        lead_time_days INTEGER,
        effective_from TEXT,
        effective_to TEXT,
        is_current INTEGER DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_sp_supplier ON supplier_prices(supplier_id);

      -- ═══════════════ 财务管理 ═══════════════
      CREATE TABLE IF NOT EXISTS receivables (
        id TEXT PRIMARY KEY,
        sales_order_id TEXT NOT NULL REFERENCES sales_orders(id),
        amount REAL NOT NULL,
        received_amount REAL DEFAULT 0,
        due_date TEXT,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending','partial','paid','overdue')),
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_recv_order ON receivables(sales_order_id);

      CREATE TABLE IF NOT EXISTS payables (
        id TEXT PRIMARY KEY,
        purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id),
        amount REAL NOT NULL,
        paid_amount REAL DEFAULT 0,
        due_date TEXT,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending','partial','paid','overdue')),
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_pay_order ON payables(purchase_order_id);

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        payment_no TEXT NOT NULL UNIQUE,
        payment_type TEXT NOT NULL CHECK(payment_type IN ('receive','pay')),
        reference_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        amount REAL NOT NULL,
        payment_method TEXT,
        payment_date TEXT NOT NULL,
        recorded_by TEXT REFERENCES users(id),
        proof_path TEXT,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        expense_no TEXT NOT NULL UNIQUE,
        expense_type TEXT NOT NULL CHECK(expense_type IN ('freight','packaging','labor','rent','utility','office','other')),
        amount REAL NOT NULL,
        expense_date TEXT NOT NULL,
        related_order_type TEXT,
        related_order_id TEXT,
        recorded_by TEXT REFERENCES users(id),
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
      );

      PRAGMA foreign_keys = ON;
    `
  }
]

export function runMigrations(): void {
  const db = getDb()

  // Create migrations table first
  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `)

  const applied = db.prepare('SELECT version FROM migrations ORDER BY version').all([]) as { version: number }[]
  const appliedVersions = new Set(applied.map((m) => m.version))

  for (const migration of MIGRATIONS) {
    if (!appliedVersions.has(migration.version)) {
      console.log(`Applying migration ${migration.version}: ${migration.name}`)
      db.exec(migration.sql)
      db.prepare('INSERT INTO migrations (version, name) VALUES (?, ?)').run([
        migration.version,
        migration.name
      ])
      saveDatabase()
      console.log(`Migration ${migration.version} applied successfully`)
    }
  }
}
