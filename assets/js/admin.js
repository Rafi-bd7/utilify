/**
 * UtilityMart Admin Operations Console
 * Full Product CRUD, Order Dispatch to Delivery Men, COD Settlement, Callbacks & 3-Way Chat
 */
const admState = {
  user: null,
  view: 'overview',
  overview: null,
  orders: [],
  riders: [],
  products: [],
  categories: [],
  banners: [],
  campaignOffer: null,
  callbacks: [],
  notifications: [],
  orderFilter: 'all',
  prodSearch: '',
  activeOrderId: null,
};

document.addEventListener('DOMContentLoaded', async () => {
  const me = await UM.api('api/auth.php?action=me');
  if (!me.user) { window.location.href = 'admin-login.html'; return; }
  if (me.user.role === 'customer') { window.location.href = 'customer-dashboard.html'; return; }
  if (me.user.role === 'delivery') { window.location.href = 'delivery-dashboard.html'; return; }

  admState.user = me.user;
  bindAdminEvents();
  await refreshAll();
  setInterval(refreshLiveSignals, 8000);
});

function bindAdminEvents() {
  document.querySelectorAll('.portal-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.portal-nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      admState.view = btn.dataset.view;
      renderView();
    });
  });

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await UM.api('api/auth.php?action=logout', { method: 'POST' });
    window.location.href = 'index.html';
  });

  document.getElementById('btn-notif').addEventListener('click', async () => {
    const panel = document.getElementById('notif-panel');
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) {
      await UM.api('api/support.php?action=mark_notifications_read', { method: 'POST', body: {} });
      await loadNotifications();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.notif-wrap')) document.getElementById('notif-panel').classList.remove('open');
  });

  document.getElementById('um-modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'um-modal-backdrop') closeModal();
  });
}

async function refreshAll() {
  const [ov, ordRes, prodRes, banRes, cbRes] = await Promise.all([
    UM.api('api/support.php?action=admin_overview'),
    UM.api('api/orders.php'),
    UM.api('api/products.php?include_inactive=1'),
    UM.api('api/banners.php?include_inactive=1'),
    UM.api('api/support.php?action=callbacks'),
    loadNotifications(),
  ]);
  admState.overview = ov;
  admState.orders = ordRes.orders || [];
  admState.riders = ordRes.riders || [];
  admState.products = prodRes.products || [];
  admState.categories = prodRes.categories || [];
  admState.banners = banRes.banners || [];
  admState.campaignOffer = banRes.campaign_offer || {};
  admState.callbacks = cbRes.callbacks || [];

  document.getElementById('nav-pending-orders').textContent = String(ov.kpis?.pending_orders || 0);
  document.getElementById('nav-prod-count').textContent = String(admState.products.length);
  document.getElementById('nav-banner-count').textContent = String(admState.banners.length);
  document.getElementById('nav-cb-count').textContent = String(ov.new_callbacks || 0);

  renderView();
}

async function refreshLiveSignals() {
  const [ov, ordRes, cbRes] = await Promise.all([
    UM.api('api/support.php?action=admin_overview'),
    UM.api('api/orders.php'),
    UM.api('api/support.php?action=callbacks'),
    loadNotifications(),
  ]);
  admState.overview = ov;
  admState.orders = ordRes.orders || [];
  admState.riders = ordRes.riders || [];
  admState.callbacks = cbRes.callbacks || [];
  document.getElementById('nav-pending-orders').textContent = String(ov.kpis?.pending_orders || 0);
  document.getElementById('nav-cb-count').textContent = String(ov.new_callbacks || 0);

  if (['overview', 'orders', 'callbacks'].includes(admState.view)) renderView();
  if (admState.activeOrderId && document.getElementById('um-modal-backdrop').classList.contains('open')) {
    refreshAdminChatOnly(admState.activeOrderId);
  }
}

async function loadNotifications() {
  const res = await UM.api('api/support.php?action=notifications');
  admState.notifications = res.notifications || [];
  const badge = document.getElementById('notif-badge');
  badge.textContent = String(res.unread || 0);
  badge.style.display = res.unread > 0 ? 'inline-flex' : 'none';

  document.getElementById('notif-panel').innerHTML =
    `<div style="padding:11px 14px; font-weight:800; border-bottom:1px solid #e2e8f0; color:#0d2235;">Admin Alerts</div>` +
    (admState.notifications.length
      ? admState.notifications
          .map(
            (n) => `
          <div class="notif-item ${Number(n.is_read) ? '' : 'unread'}" onclick="${n.order_id ? `openOrderModal(${n.order_id})` : ''}">
            <div style="font-weight:700; color:#0d2235;">${UM.esc(n.title)}</div>
            <div style="color:#475569; margin-top:2px;">${UM.esc(n.body)}</div>
            <div style="font-size:11px; color:#94a3b8; margin-top:3px;">${UM.timeAgo(n.created_at)}</div>
          </div>`
          )
          .join('')
      : '<div style="padding:18px; text-align:center; color:#64748b;">No alerts yet.</div>');
}

function renderView() {
  const main = document.getElementById('admin-content');
  if (admState.view === 'overview') renderOverview(main);
  else if (admState.view === 'orders') renderOrdersView(main);
  else if (admState.view === 'products') renderProductsView(main);
  else if (admState.view === 'posters') renderPostersView(main);
  else if (admState.view === 'riders') renderRidersView(main);
  else if (admState.view === 'callbacks') renderCallbacksView(main);
  else if (admState.view === 'customers') renderCustomersView(main);
}

function renderOverview(main) {
  const ov = admState.overview || {};
  const k = ov.kpis || {};
  const cats = ov.category_breakdown || [];
  const maxRev = Math.max(1, ...cats.map((c) => Number(c.revenue)));

  main.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">Total Revenue</div><div class="kpi-val">${UM.bdt(k.total_revenue)}</div><div class="kpi-sub">${k.total_orders || 0} Total Orders</div></div>
      <div class="kpi-card"><div class="kpi-label">Pending Dispatch</div><div class="kpi-val" style="color:#c85012;">${k.pending_orders || 0}</div><div class="kpi-sub">${k.active_orders || 0} Active in Pipeline</div></div>
      <div class="kpi-card"><div class="kpi-label">Delivery Fleet</div><div class="kpi-val" style="color:#0d9488;">${ov.available_riders || 0} / ${ov.rider_count || 0}</div><div class="kpi-sub">Riders Available Now</div></div>
      <div class="kpi-card"><div class="kpi-label">Unsettled COD Cash</div><div class="kpi-val" style="color:#7c3aed;">${UM.bdt(k.unsettled_cod)}</div><div class="kpi-sub">${ov.new_callbacks || 0} New Call Requests</div></div>
    </div>

    <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:20px;">
      <div class="panel-card">
        <div class="panel-head"><h3>Recent Orders Requiring Action</h3><button class="btn-sm btn-navy" type="button" onclick="switchAdminView('orders')">All Orders &rarr;</button></div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Rider</th><th>Action</th></tr></thead>
            <tbody>
              ${admState.orders
                .slice(0, 6)
                .map(
                  (o) => `
                <tr>
                  <td><strong>${UM.esc(o.order_code)}</strong></td>
                  <td>${UM.esc(o.customer_name)}<br/><span style="font-size:11px;color:#64748b;">${UM.esc(o.delivery_city)}</span></td>
                  <td><strong>${UM.bdt(o.total_amount)}</strong></td>
                  <td>${UM.statusBadge(o.status)}</td>
                  <td>${o.delivery_man_name ? UM.esc(o.delivery_man_name) : '<span style="color:#c85012;font-weight:700;">Unassigned</span>'}</td>
                  <td><button class="btn-sm btn-primary" type="button" onclick="openOrderModal(${o.id})">Manage</button></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div style="display:grid; gap:20px;">
        <div class="panel-card">
          <div class="panel-head"><h3>Top Category Sales</h3></div>
          <div class="panel-body">
            <div class="chart-bars">
              ${cats
                .map(
                  (c) => `
                <div class="chart-row">
                  <span style="font-weight:600; color:#334155;">${UM.esc(c.name)}</span>
                  <div class="chart-track"><div class="chart-fill" style="width:${Math.max(8, Math.round((Number(c.revenue) / maxRev) * 100))}%"></div></div>
                  <strong style="text-align:right;">${UM.bdt(c.revenue)}</strong>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-head"><h3>Low Stock Alerts (&le; 20 units)</h3></div>
          <div class="panel-body">
            ${
              (ov.low_stock || []).length
                ? ov.low_stock
                    .map(
                      (p) => `
                    <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #f1f5f9; font-size:12.5px;">
                      <span>${UM.esc(p.name)} <small style="color:#64748b;">(${UM.esc(p.sku)})</small></span>
                      <strong style="color:#dc2626;">${p.stock} left</strong>
                    </div>`
                    )
                    .join('')
                : '<div style="font-size:13px; color:#0d9488;">All inventory levels are healthy!</div>'
            }
          </div>
        </div>
      </div>
    </div>`;
}

function switchAdminView(v) {
  admState.view = v;
  document.querySelectorAll('.portal-nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  renderView();
}

function renderOrdersView(main) {
  const filtered = admState.orderFilter === 'all' ? admState.orders : admState.orders.filter((o) => o.status === admState.orderFilter);
  const statuses = ['all', 'pending', 'confirmed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled'];

  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head">
        <h3>Order Dispatch &amp; 3-Way Control</h3>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${statuses
            .map(
              (s) => `<button type="button" class="btn-sm ${admState.orderFilter === s ? 'btn-primary' : 'btn-outline'}" onclick="admState.orderFilter='${s}'; renderView();">${s === 'all' ? 'All' : s.replace(/_/g, ' ')}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Order Code</th>
              <th>Customer &amp; Address</th>
              <th>Items &amp; Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Assign Delivery Man</th>
              <th>3-Way Chat / Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(
                (o) => `
              <tr>
                <td>
                  <strong>${UM.esc(o.order_code)}</strong><br/>
                  <span style="font-size:11px; color:#64748b;">OTP: <strong>${UM.esc(o.delivery_otp)}</strong></span>
                </td>
                <td>
                  <strong>${UM.esc(o.customer_name)}</strong><br/>
                  <span style="font-size:11.5px; color:#475569;">${UM.esc(o.customer_phone)}</span><br/>
                  <span style="font-size:11px; color:#64748b;">${UM.esc(o.delivery_address)}, ${UM.esc(o.delivery_city)}</span>
                </td>
                <td>
                  <strong>${UM.bdt(o.total_amount)}</strong><br/>
                  <span style="font-size:11.5px; color:#64748b;">${o.item_count} item(s)</span>
                </td>
                <td>
                  <span style="font-weight:700;">${UM.esc(o.payment_method)}</span><br/>
                  <span style="font-size:11px; color:${o.payment_status === 'paid' || o.payment_status === 'settled' ? '#0d9488' : '#c85012'};">${UM.esc(o.payment_status)}</span>
                </td>
                <td>${UM.statusBadge(o.status)}</td>
                <td>
                  ${
                    !['delivered', 'cancelled'].includes(o.status)
                      ? `<select class="form-control" style="padding:6px 8px; font-size:12px; min-width:170px;" onchange="assignRider(${o.id}, this.value)">
                          <option value="">-- Select Rider --</option>
                          ${admState.riders
                            .filter((r) => Number(r.is_active) && r.license_status === 'verified')
                            .map(
                              (r) => `<option value="${r.id}" ${Number(o.delivery_man_id) === Number(r.id) ? 'selected' : ''}>${UM.esc(r.full_name)} (${r.availability_status}, ${r.active_orders} active)</option>`
                            )
                            .join('')}
                         </select>`
                      : `<span>${UM.esc(o.delivery_man_name || '—')}</span>`
                  }
                </td>
                <td>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${o.status === 'pending' ? `<button class="btn-sm btn-teal" type="button" onclick="quickOrderStatus(${o.id}, 'confirmed')">Confirm</button>` : ''}
                    <button class="btn-sm btn-navy" type="button" onclick="openOrderModal(${o.id})">Details &amp; Chat (${o.message_count || 0})</button>
                    <a href="api/receipt.php?id=${o.id}&download=1" class="btn-sm btn-outline" title="Download Official PDF Receipt">&#128196; PDF</a>
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

async function assignRider(orderId, riderId) {
  if (!riderId) return;
  try {
    const res = await UM.api('api/orders.php?action=admin_update', {
      method: 'POST',
      body: { order_id: orderId, delivery_man_id: Number(riderId) },
    });
    UM.toast(res.message, 'success');
    await refreshAll();
  } catch (err) {
    UM.toast(err.message, 'error');
  }
}

async function quickOrderStatus(orderId, status) {
  try {
    const res = await UM.api('api/orders.php?action=admin_update', {
      method: 'POST',
      body: { order_id: orderId, status },
    });
    UM.toast(res.message, 'success');
    await refreshAll();
  } catch (err) {
    UM.toast(err.message, 'error');
  }
}

async function openOrderModal(orderId) {
  admState.activeOrderId = orderId;
  openModal('Order Management & 3-Way Chat', '<div style="padding:24px;text-align:center;">Loading...</div>');
  const data = await UM.api(`api/orders.php?id=${orderId}`);
  const o = data.order;

  const html = `
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; background:#f8fafc; padding:12px 14px; border-radius:9px; border:1px solid #e2e8f0; margin-bottom:16px; font-size:13px;">
      <div>
        <div><strong>Customer:</strong> ${UM.esc(o.customer_name)} (${UM.esc(o.customer_phone)})</div>
        <div><strong>Address:</strong> ${UM.esc(o.delivery_address)}, ${UM.esc(o.delivery_city)}</div>
        <div><strong>OTP PIN:</strong> <span style="background:#fff7ed; padding:2px 8px; border:1px dashed #c85012; font-weight:800;">${UM.esc(o.delivery_otp)}</span></div>
      </div>
      <div>
        <div><strong>Status:</strong> ${UM.statusBadge(o.status)} &bull; <strong>Total:</strong> ${UM.bdt(o.total_amount)}</div>
        <div><strong>Rider:</strong> ${o.delivery_man_name ? `${UM.esc(o.delivery_man_name)} (${UM.esc(o.delivery_man_phone)})` : 'Not assigned'}</div>
        <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap;">
          <select id="om-status-sel" class="form-control" style="padding:5px 8px; width:auto;">
            ${['pending', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled']
              .map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s.replace(/_/g, ' ')}</option>`)
              .join('')}
          </select>
          <button type="button" class="btn-sm btn-primary" onclick="quickOrderStatus(${o.id}, document.getElementById('om-status-sel').value).then(()=>openOrderModal(${o.id}))">Update Status</button>
          <a href="api/receipt.php?id=${o.id}&download=1" class="btn-sm btn-teal">&#128196; Download PDF Receipt</a>
          <a href="api/receipt.php?id=${o.id}&download=0" target="_blank" class="btn-sm btn-navy">Preview PDF</a>
        </div>
      </div>
    </div>

    <div style="margin-bottom:16px;">
      <strong style="font-size:13px;">Ordered Items:</strong>
      <div style="font-size:12.5px; color:#334155; margin-top:4px;">
        ${(data.items || []).map((i) => `${UM.esc(i.product_name)} ${i.variant ? `(${UM.esc(i.variant)})` : ''} &times;${i.quantity} — <strong>${UM.bdt(i.line_total)}</strong>`).join(' &nbsp;|&nbsp; ')}
      </div>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
      <div>
        <h4 style="margin:0 0 8px;">Order Timeline</h4>
        <div style="display:grid; gap:7px; max-height:240px; overflow-y:auto;">
          ${(data.timeline || [])
            .map(
              (t) => `<div style="background:#f8fafc; border-left:3px solid #0d2235; padding:7px 10px; font-size:12px;">
                <strong>${UM.esc(t.actor_name)} (${UM.esc(t.actor_role)})</strong> &bull; ${UM.timeAgo(t.created_at)}
                <div>${UM.esc(t.note)}</div>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <div>
        <h4 style="margin:0 0 8px;">3-Way Chat (Admin &harr; Customer &harr; Rider)</h4>
        <div class="chat-box" id="adm-chat-box">${renderAdminChat(data.messages || [])}</div>
        <form id="adm-chat-form" style="display:flex; gap:8px; margin-top:10px;">
          <input type="text" id="adm-chat-input" class="form-control" placeholder="Send update to Customer & Rider..." required />
          <button type="submit" class="btn-primary">Send</button>
        </form>
      </div>
    </div>`;

  openModal(`Order ${o.order_code}`, html);
  const box = document.getElementById('adm-chat-box');
  box.scrollTop = box.scrollHeight;

  document.getElementById('adm-chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = document.getElementById('adm-chat-input');
    const msg = inp.value.trim();
    if (!msg) return;
    await UM.api('api/orders.php?action=send_message', { method: 'POST', body: { order_id: orderId, message: msg } });
    inp.value = '';
    await refreshAdminChatOnly(orderId);
  });
}

function renderAdminChat(messages) {
  if (!messages.length) return '<div style="text-align:center; color:#64748b; padding:16px; font-size:12.5px;">No messages yet.</div>';
  return messages
    .map(
      (m) => `
      <div class="chat-msg role-${UM.esc(m.sender_role)}">
        <div class="chat-meta"><span>${UM.esc(m.sender_name)} (${UM.esc(m.sender_role.toUpperCase())})</span><span style="color:#64748b;">${UM.timeAgo(m.created_at)}</span></div>
        <div>${UM.esc(m.message)}</div>
      </div>`
    )
    .join('');
}

async function refreshAdminChatOnly(orderId) {
  const box = document.getElementById('adm-chat-box');
  if (!box) return;
  const data = await UM.api(`api/orders.php?id=${orderId}`);
  box.innerHTML = renderAdminChat(data.messages || []);
  box.scrollTop = box.scrollHeight;
}

/* ---------- Products CRUD ---------- */
function renderProductsView(main) {
  const q = admState.prodSearch.toLowerCase();
  const list = q ? admState.products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category_name.toLowerCase().includes(q)) : admState.products;

  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head">
        <h3>Product Catalog (${list.length} products)</h3>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <input type="text" class="form-control" style="width:240px; padding:7px 11px;" placeholder="Search product or SKU..." value="${UM.esc(admState.prodSearch)}" oninput="admState.prodSearch=this.value; renderView();" />
          <button class="btn-primary" type="button" onclick="openProductFormModal()">+ Add New Product</button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Image</th><th>Product &amp; SKU</th><th>Category</th><th>Brand</th><th>Price</th><th>Stock</th><th>Tags</th><th>Actions</th></tr></thead>
          <tbody>
            ${list
              .map(
                (p) => `
              <tr>
                <td><img src="${UM.esc(p.image_url)}" alt="" style="width:46px;height:46px;object-fit:contain;border:1px solid #e2e8f0;border-radius:6px;background:#fff;" /></td>
                <td>
                  <strong>${UM.esc(p.name)}</strong>
                  ${Number(p.is_active) === 0 ? '<span class="status-pill badge-red" style="font-size:10px;margin-left:4px;">Archived</span>' : ''}
                  <br/><small style="color:#64748b;">${UM.esc(p.sku)}</small>
                </td>
                <td>${UM.esc(p.category_name)}</td>
                <td>${UM.esc(p.brand)} ${Number(p.is_own_brand) ? '<span class="status-pill badge-cyan">OWN BRAND</span>' : ''}</td>
                <td><strong>${UM.bdt(p.price)}</strong></td>
                <td><span style="font-weight:700; color:${Number(p.stock) <= 15 ? '#dc2626' : '#0d9488'};">${p.stock}</span></td>
                <td style="font-size:11px;">
                  ${Number(p.is_top_sale) ? '<span class="status-pill badge-orange">Top</span> ' : ''}
                  ${Number(p.is_new_arrival) ? '<span class="status-pill badge-blue">New</span> ' : ''}
                  ${Number(p.is_featured) ? '<span class="status-pill badge-purple">Feat</span>' : ''}
                </td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button class="btn-sm btn-navy" type="button" onclick="openProductFormModal(${p.id})">Edit</button>
                    ${
                      Number(p.is_active) === 0
                        ? `<button class="btn-sm btn-teal" type="button" onclick="restoreProduct(${p.id})">Restore</button>`
                        : `<button class="btn-sm btn-danger" type="button" onclick="deleteProduct(${p.id})">Archive</button>`
                    }
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

function openProductFormModal(productId = 0) {
  const p = productId ? admState.products.find((x) => Number(x.id) === Number(productId)) : null;
  const html = `
    <form id="adm-prod-form">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group"><label>Product Name</label><input type="text" id="pf-name" class="form-control" value="${UM.esc(p?.name || '')}" required /></div>
        <div class="form-group"><label>Category</label>
          <select id="pf-cat" class="form-control">
            ${admState.categories.map((c) => `<option value="${c.id}" ${Number(p?.category_id) === Number(c.id) ? 'selected' : ''}>${UM.esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Brand (Trading / Zepto / Utilify)</label><input type="text" id="pf-brand" class="form-control" value="${UM.esc(p?.brand || 'Trading')}" required /></div>
        <div class="form-group"><label>Selling Price (BDT)</label><input type="number" id="pf-price" class="form-control" value="${UM.esc(p?.price || '')}" required min="1" /></div>
        <div class="form-group"><label>Original Price (Optional)</label><input type="number" id="pf-orig" class="form-control" value="${UM.esc(p?.original_price || '')}" /></div>
        <div class="form-group"><label>Stock Quantity</label><input type="number" id="pf-stock" class="form-control" value="${UM.esc(p?.stock ?? 40)}" required /></div>
      </div>

      <div class="form-group">
        <label>Product Image Path or Upload New Photo</label>
        <div style="display:flex; gap:10px; align-items:center;">
          <img id="pf-img-preview" src="${UM.esc(p?.image_url || 'assets/img/products/pad-lock-obround.jpg')}" alt="Preview" style="width:48px;height:48px;object-fit:contain;border:1px solid #cbd5e1;border-radius:6px;background:#fff;flex-shrink:0;" />
          <input type="text" id="pf-img" class="form-control" value="${UM.esc(p?.image_url || 'assets/img/products/pad-lock-obround.jpg')}" oninput="document.getElementById('pf-img-preview').src=this.value" required />
          <input type="file" id="pf-file" accept="image/*" style="max-width:210px;" />
        </div>
      </div>

      <div class="form-group"><label>Short Description</label><input type="text" id="pf-short" class="form-control" value="${UM.esc(p?.short_description || '')}" /></div>

      <div class="form-group" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <label style="margin:0;">Size / Quality / Quantity Variants (Different Price per Option)</label>
          <button type="button" class="btn-sm btn-teal" id="pf-add-var-btn">+ Add Variant Option</button>
        </div>
        <div id="pf-variants-rows" style="display:grid; gap:7px;"></div>
        <div style="font-size:11px; color:#64748b; margin-top:6px;">Leave empty for a single fixed price, or add options (e.g. 500 ml = BDT 165, 1 Litre = BDT 295).</div>
      </div>

      <div style="display:flex; gap:16px; flex-wrap:wrap; margin-bottom:16px; font-size:13px;">
        <label><input type="checkbox" id="pf-own" ${Number(p?.is_own_brand) ? 'checked' : ''} /> Own Brand Badge</label>
        <label><input type="checkbox" id="pf-top" ${p ? (Number(p.is_top_sale) ? 'checked' : '') : 'checked'} /> Top Sales</label>
        <label><input type="checkbox" id="pf-new" ${p ? (Number(p.is_new_arrival) ? 'checked' : '') : 'checked'} /> New Arrival</label>
        <label><input type="checkbox" id="pf-feat" ${Number(p?.is_featured) ? 'checked' : ''} /> Featured</label>
      </div>

      <button type="submit" class="btn-primary" style="width:100%;">${p ? 'Save Product Changes' : 'Add Product to Catalog'}</button>
    </form>`;

  openModal(p ? `Edit ${p.name}` : 'Add New Product', html);

  const varContainer = document.getElementById('pf-variants-rows');
  const addVariantRow = (v = {}) => {
    const row = document.createElement('div');
    row.className = 'pf-var-row';
    row.style.cssText = 'display:grid; grid-template-columns:1.4fr 1fr 1fr auto; gap:8px; align-items:center;';
    row.innerHTML = `
      <input type="text" class="form-control pf-v-label" placeholder="Size / Quality (e.g. 5 Litre)" value="${UM.esc(v.label || (typeof v === 'string' ? v : ''))}" style="padding:7px 9px;" />
      <input type="number" class="form-control pf-v-price" placeholder="Price (BDT)" value="${UM.esc(v.price || '')}" min="1" style="padding:7px 9px;" />
      <input type="number" class="form-control pf-v-orig" placeholder="MRP (Optional)" value="${UM.esc(v.original_price || '')}" min="1" style="padding:7px 9px;" />
      <button type="button" class="btn-sm btn-danger" onclick="this.parentElement.remove()">&times;</button>`;
    varContainer.appendChild(row);
  };

  (p?.variants || []).forEach(addVariantRow);
  document.getElementById('pf-add-var-btn').addEventListener('click', () => addVariantRow({}));

  document.getElementById('pf-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const up = await UM.api('api/products.php?action=upload_image', { method: 'POST', body: fd });
      document.getElementById('pf-img').value = up.image_url;
      document.getElementById('pf-img-preview').src = up.image_url;
      UM.toast('Image uploaded!', 'success');
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });

  document.getElementById('adm-prod-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const basePrice = Number(document.getElementById('pf-price').value);
      const baseOrig = document.getElementById('pf-orig').value ? Number(document.getElementById('pf-orig').value) : null;
      const variants = [...document.querySelectorAll('#pf-variants-rows .pf-var-row')]
        .map((row) => ({
          label: row.querySelector('.pf-v-label').value.trim(),
          price: Number(row.querySelector('.pf-v-price').value || basePrice),
          original_price: row.querySelector('.pf-v-orig').value ? Number(row.querySelector('.pf-v-orig').value) : null,
        }))
        .filter((v) => v.label !== '');

      const payload = {
        id: p ? p.id : 0,
        name: document.getElementById('pf-name').value.trim(),
        category_id: Number(document.getElementById('pf-cat').value),
        brand: document.getElementById('pf-brand').value.trim(),
        price: basePrice,
        original_price: baseOrig,
        stock: Number(document.getElementById('pf-stock').value),
        image_url: document.getElementById('pf-img').value.trim(),
        short_description: document.getElementById('pf-short').value.trim(),
        variants,
        card_style: variants.length > 0 ? 'view' : 'direct',
        is_own_brand: document.getElementById('pf-own').checked,
        is_top_sale: document.getElementById('pf-top').checked,
        is_new_arrival: document.getElementById('pf-new').checked,
        is_featured: document.getElementById('pf-feat').checked,
      };
      const res = await UM.api(`api/products.php?action=${p ? 'update' : 'create'}`, { method: 'POST', body: payload });
      UM.toast(res.message, 'success');
      closeModal();
      await refreshAll();
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });
}

async function restoreProduct(id) {
  await UM.api('api/products.php?action=restore', { method: 'POST', body: { id } });
  UM.toast('Product restored to storefront!', 'success');
  await refreshAll();
}

async function deleteProduct(id) {
  if (!confirm('Archive this product from storefront?')) return;
  await UM.api('api/products.php?action=delete', { method: 'POST', body: { id } });
  UM.toast('Product archived.', 'success');
  await refreshAll();
}

/* ---------- Hero Posters & Campaign Banners Manager ---------- */
function describeBannerPurpose(b) {
  if (b.action_type === 'category') {
    const c = admState.categories.find((x) => x.slug === b.action_value);
    return `Category: ${c ? c.name : b.action_value}`;
  }
  if (b.action_type === 'product') {
    const p = admState.products.find((x) => Number(x.id) === Number(b.action_value));
    return `Product: ${p ? p.name : '#' + b.action_value}`;
  }
  if (b.action_type === 'own_brand') return 'Utilify / Zepto Own Brand';
  if (b.action_type === 'url') return `Link: ${b.action_value}`;
  return `Tab: ${String(b.action_value || 'featured').replace(/_/g, ' ')}`;
}

function renderCampaignCardEditorHtml() {
  const camp = admState.campaignOffer || {};
  const coupons = admState.overview?.coupons || [];
  const p1 = coupons.find((c) => Number(c.id) === Number(camp.primary_coupon_id)) || coupons.find((c) => Number(c.is_active) === 1);
  const p2 = coupons.find((c) => Number(c.id) === Number(camp.secondary_coupon_id));
  const fmt = (c) => (c ? (c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `BDT ${c.discount_value} OFF`) : '');

  return `
    <div class="panel-card" style="margin-bottom:20px;">
      <div class="panel-head">
        <div>
          <h3>Homepage Campaign Offer Card (Discount % &amp; Promo Code)</h3>
          <div style="font-size:12px; color:#64748b;">Configure which promo code &amp; discount percentage customers see on the homepage Campaign Offer box.</div>
        </div>
        <button class="btn-sm btn-navy" type="button" onclick="openCouponModal()">+ Create New Coupon</button>
      </div>
      <div class="panel-body" style="display:grid; grid-template-columns:1.35fr 1fr; gap:20px; align-items:start;">
        <form id="adm-campaign-card-form">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="form-group"><label>Badge Pill Text</label><input type="text" id="cc-badge" class="form-control" value="${UM.esc(camp.badge || 'Campaign Offer')}" required /></div>
            <div class="form-group"><label>Card Headline</label><input type="text" id="cc-title" class="form-control" value="${UM.esc(camp.title || 'Smart Utility Deals')}" required /></div>
            <div class="form-group">
              <label>Primary Discount Code</label>
              <select id="cc-cp1" class="form-control">
                <option value="0">-- None --</option>
                ${coupons.map((c) => `<option value="${c.id}" ${Number(camp.primary_coupon_id) === Number(c.id) ? 'selected' : ''}>${UM.esc(c.code)} (${fmt(c)}${Number(c.is_active) ? '' : ' - Inactive'})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Secondary Code (Optional)</label>
              <select id="cc-cp2" class="form-control">
                <option value="0">-- None --</option>
                ${coupons.map((c) => `<option value="${c.id}" ${Number(camp.secondary_coupon_id) === Number(c.id) ? 'selected' : ''}>${UM.esc(c.code)} (${fmt(c)}${Number(c.is_active) ? '' : ' - Inactive'})</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label>Extra Note (Optional)</label><input type="text" id="cc-note" class="form-control" value="${UM.esc(camp.custom_note || '')}" placeholder="e.g. on cleaners &amp; tools!" /></div>
            <div class="form-group">
              <label>Click Destination Tab</label>
              <select id="cc-tab" class="form-control">
                <option value="featured" ${(camp.target_tab || 'featured') === 'featured' ? 'selected' : ''}>Featured Offers</option>
                <option value="new_arrivals" ${camp.target_tab === 'new_arrivals' ? 'selected' : ''}>New Arrivals</option>
                <option value="top_sales" ${camp.target_tab === 'top_sales' ? 'selected' : ''}>Top Sales</option>
                <option value="all" ${camp.target_tab === 'all' ? 'selected' : ''}>All Products</option>
              </select>
            </div>
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <input type="text" id="cc-cta" class="form-control" style="max-width:240px;" value="${UM.esc(camp.cta_text || 'View Featured Offers')}" placeholder="CTA Text" required />
            <button type="submit" class="btn-primary">Save Campaign Card Live</button>
          </div>
        </form>

        <div style="background:repeating-linear-gradient(-45deg, #f1f5f9, #f1f5f9 14px, #ffffff 14px, #ffffff 28px); border:1px solid #cbd5e1; border-radius:12px; padding:18px; display:grid; gap:10px;">
          <span style="font-size:10.5px; font-weight:800; color:#64748b;">CUSTOMER LIVE PREVIEW</span>
          <span style="background:#0d9488; color:#fff; font-size:10.5px; font-weight:700; padding:3px 10px; border-radius:99px; justify-self:start; text-transform:uppercase;" id="cc-prev-badge">${UM.esc(camp.badge || 'Campaign Offer')}</span>
          <div style="font-size:17px; font-weight:800; color:#0d2235;" id="cc-prev-title">${UM.esc(camp.title || 'Smart Utility Deals')}</div>
          <div style="font-size:12.5px; color:#475569; font-weight:600;" id="cc-prev-sub">
            ${p1 ? `Use code <strong>${UM.esc(p1.code)}</strong> for <strong>${fmt(p1)}</strong>` : 'Select a coupon'}
            ${p2 ? ` or <strong>${UM.esc(p2.code)}</strong> for <strong>${fmt(p2)}</strong>` : ''}
            ${camp.custom_note ? ' ' + UM.esc(camp.custom_note) : ''}
          </div>
          <span style="font-size:12px; font-weight:700; color:#c85012;" id="cc-prev-cta">${UM.esc(camp.cta_text || 'View Featured Offers')} &rarr;</span>
        </div>
      </div>
    </div>`;
}

function bindCampaignCardFormEvents() {
  const form = document.getElementById('adm-campaign-card-form');
  if (!form) return;
  const coupons = admState.overview?.coupons || [];
  const fmt = (c) => (c ? (c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `BDT ${c.discount_value} OFF`) : '');
  const updatePrev = () => {
    const c1 = coupons.find((x) => Number(x.id) === Number(document.getElementById('cc-cp1').value));
    const c2 = coupons.find((x) => Number(x.id) === Number(document.getElementById('cc-cp2').value));
    const note = document.getElementById('cc-note').value.trim();
    document.getElementById('cc-prev-badge').textContent = document.getElementById('cc-badge').value || 'Campaign Offer';
    document.getElementById('cc-prev-title').textContent = document.getElementById('cc-title').value || 'Smart Utility Deals';
    document.getElementById('cc-prev-cta').textContent = (document.getElementById('cc-cta').value || 'View Featured Offers') + ' →';
    let txt = c1 ? `Use code <strong>${UM.esc(c1.code)}</strong> for <strong>${fmt(c1)}</strong>` : 'Set active offer';
    if (c2) txt += ` or <strong>${UM.esc(c2.code)}</strong> for <strong>${fmt(c2)}</strong>`;
    if (note) txt += ' ' + UM.esc(note);
    document.getElementById('cc-prev-sub').innerHTML = txt;
  };
  ['cc-badge', 'cc-title', 'cc-cp1', 'cc-cp2', 'cc-note', 'cc-cta'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updatePrev);
    document.getElementById(id).addEventListener('change', updatePrev);
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await UM.api('api/banners.php?action=save_campaign', {
      method: 'POST',
      body: {
        badge: document.getElementById('cc-badge').value.trim(),
        title: document.getElementById('cc-title').value.trim(),
        primary_coupon_id: Number(document.getElementById('cc-cp1').value),
        secondary_coupon_id: Number(document.getElementById('cc-cp2').value),
        custom_note: document.getElementById('cc-note').value.trim(),
        cta_text: document.getElementById('cc-cta').value.trim(),
        target_tab: document.getElementById('cc-tab').value,
      },
    });
    UM.toast(res.message, 'success');
    await refreshAll();
  });
}

function renderPostersView(main) {
  main.innerHTML = renderCampaignCardEditorHtml() + `
    <div class="panel-card">
      <div class="panel-head">
        <div>
          <h3>Homepage Hero Posters &amp; Sliding Campaigns (${admState.banners.length})</h3>
          <div style="font-size:12px; color:#64748b;">Add promotional posters, upload custom banners, link each poster to its campaign purpose, or hide/delete slides.</div>
        </div>
        <button class="btn-primary" type="button" onclick="openPosterFormModal()">+ Add Hero Poster</button>
      </div>
      <div class="panel-body">
        ${
          admState.banners.length
            ? `<div style="display:grid; gap:16px;">
                ${admState.banners
                  .map(
                    (b) => `
                  <div style="border:1px solid #e2e8f0; border-radius:12px; padding:14px; display:grid; grid-template-columns:250px 1fr auto; gap:18px; align-items:center; background:#fff;">
                    <div style="height:126px; border-radius:9px; overflow:hidden; position:relative; background:${UM.esc(b.bg_gradient || '#0d2235')}; color:#fff; display:flex; align-items:center; padding:12px; border:1px solid #cbd5e1;">
                      ${b.image_url ? `<img src="${UM.esc(b.image_url)}" alt="" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:${b.slide_type === 'promo' ? '0.32' : '1'};" />` : ''}
                      <div style="position:relative; z-index:2; text-shadow:0 1px 4px rgba(0,0,0,0.6);">
                        ${b.badge_text ? `<span style="background:#f5b400;color:#0f172a;font-size:9.5px;font-weight:800;padding:2px 7px;border-radius:99px;display:inline-block;margin-bottom:4px;">${UM.esc(b.badge_text)}</span>` : ''}
                        <div style="font-weight:800; font-size:13.5px; line-height:1.2;">${UM.esc(b.title)}</div>
                      </div>
                    </div>

                    <div>
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                        <span class="status-pill badge-slate">Slide #${b.display_order}</span>
                        <span class="status-pill ${Number(b.is_active) ? 'badge-green' : 'badge-red'}">${Number(b.is_active) ? 'Active on Homepage' : 'Hidden'}</span>
                        <span class="status-pill badge-blue">${b.slide_type === 'image_poster' ? 'Custom Image Poster' : b.slide_type === 'car_kit' ? '6-Item Combo Slide' : 'Smart Campaign Poster'}</span>
                      </div>
                      <h4 style="margin:0 0 4px; color:#0d2235; font-size:15.5px;">${UM.esc(b.title)}</h4>
                      ${b.subtitle ? `<div style="font-size:12.5px; color:#475569; margin-bottom:6px;">${UM.esc(b.subtitle)}</div>` : ''}
                      <div style="font-size:12px; color:#0d9488; font-weight:700;">
                        Campaign Purpose: ${UM.esc(describeBannerPurpose(b))} &bull; Button: "${UM.esc(b.cta_text)}"
                      </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:7px; min-width:110px;">
                      <button class="btn-sm btn-navy" type="button" onclick="openPosterFormModal(${b.id})">Edit Poster</button>
                      <button class="btn-sm btn-outline" type="button" onclick="toggleBanner(${b.id})">${Number(b.is_active) ? 'Hide Slide' : 'Show Slide'}</button>
                      <button class="btn-sm btn-danger" type="button" onclick="deleteBanner(${b.id})">Delete</button>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>`
            : '<p style="text-align:center; color:#64748b; padding:24px;">No hero posters configured yet. Click "+ Add Hero Poster" to create one!</p>'
        }
      </div>
    </div>`;
  bindCampaignCardFormEvents();
}

function openPosterFormModal(bannerId = 0) {
  const b = bannerId ? admState.banners.find((x) => Number(x.id) === Number(bannerId)) : null;
  const gradients = [
    ['Teal & Navy (Home Care)', 'linear-gradient(125deg, #0d3b66 0%, #0d9488 100%)'],
    ['Deep Slate (Tools & Hardware)', 'linear-gradient(125deg, #091826 0%, #243b55 100%)'],
    ['Vibrant Orange Flash Deal', 'linear-gradient(125deg, #9a3412 0%, #ea580c 100%)'],
    ['Royal Blue Auto & Bike', 'linear-gradient(125deg, #0a3c8c 0%, #1d4ed8 100%)'],
    ['Emerald Garden & Outdoor', 'linear-gradient(125deg, #064e3b 0%, #059669 100%)'],
    ['Royal Purple Campaign', 'linear-gradient(125deg, #3b0764 0%, #7c3aed 100%)'],
  ];
  const selectedPids = new Set((b?.product_ids || []).map(Number));

  const html = `
    <form id="adm-poster-form">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group">
          <label>Poster Style</label>
          <select id="hb-type" class="form-control">
            <option value="promo" ${(b?.slide_type || 'promo') === 'promo' ? 'selected' : ''}>Smart Campaign Poster (Text + 3 Products)</option>
            <option value="image_poster" ${b?.slide_type === 'image_poster' ? 'selected' : ''}>Custom Poster Image Upload</option>
            ${b?.slide_type === 'car_kit' ? '<option value="car_kit" selected>6-Item Combo Grid Slide</option>' : ''}
          </select>
        </div>
        <div class="form-group">
          <label>Slide Order (1, 2, 3...)</label>
          <input type="number" id="hb-order" class="form-control" value="${UM.esc(b?.display_order ?? admState.banners.length + 1)}" min="1" required />
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group"><label>Campaign Badge / Tag (Why this poster is running)</label><input type="text" id="hb-badge" class="form-control" value="${UM.esc(b?.badge_text ?? 'SPECIAL CAMPAIGN')}" placeholder="e.g. EID OFFER, MONSOON SALE, NEW ARRIVAL" /></div>
        <div class="form-group"><label>Button Text (CTA)</label><input type="text" id="hb-cta" class="form-control" value="${UM.esc(b?.cta_text ?? 'Shop Now')}" required /></div>
      </div>

      <div class="form-group"><label>Poster Headline / Title</label><input type="text" id="hb-title" class="form-control" value="${UM.esc(b?.title || '')}" placeholder="e.g. Heavy-Duty Aluminium Ladders — Up to 20% Off!" required /></div>
      <div class="form-group"><label>Short Campaign Description / Subtitle</label><input type="text" id="hb-sub" class="form-control" value="${UM.esc(b?.subtitle || '')}" placeholder="Explain the offer, discount code, or featured products..." /></div>

      <div style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:9px; padding:12px; margin-bottom:14px;">
        <div style="font-size:12px; font-weight:800; color:#0f766e; margin-bottom:8px;">WHAT DOES THIS POSTER PROMOTE? (CLICK DESTINATION)</div>
        <div style="display:grid; grid-template-columns:1fr 1.2fr; gap:10px;">
          <div class="form-group" style="margin-bottom:0;">
            <label>Target Type</label>
            <select id="hb-action-type" class="form-control">
              <option value="category" ${b?.action_type === 'category' ? 'selected' : ''}>Specific Category</option>
              <option value="product" ${b?.action_type === 'product' ? 'selected' : ''}>Specific Product</option>
              <option value="own_brand" ${b?.action_type === 'own_brand' ? 'selected' : ''}>Zepto / Utilify Own Brand</option>
              <option value="tab" ${(!b || b?.action_type === 'tab') ? 'selected' : ''}>Storefront Tab (Featured / New / Top)</option>
              <option value="url" ${b?.action_type === 'url' ? 'selected' : ''}>Custom Link / WhatsApp</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;" id="hb-action-val-wrap"></div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group">
          <label>Background Color Theme (for Smart Poster)</label>
          <select id="hb-grad" class="form-control">
            ${gradients.map(([lbl, val]) => `<option value="${UM.esc(val)}" ${b?.bg_gradient === val ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Upload Poster / Background Image</label>
          <input type="file" id="hb-file" accept="image/*" class="form-control" style="padding:7px;" />
        </div>
      </div>

      <div class="form-group">
        <label>Image Path (Auto-filled on upload, optional for Smart Poster)</label>
        <div style="display:flex; gap:10px; align-items:center;">
          <input type="text" id="hb-img" class="form-control" value="${UM.esc(b?.image_url || '')}" placeholder="assets/img/banners/..." />
          <img id="hb-img-prev" src="${UM.esc(b?.image_url || 'assets/img/hero-car-wash.jpg')}" alt="" style="width:76px;height:42px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;display:${b?.image_url ? 'block' : 'none'};" />
        </div>
      </div>

      <div class="form-group" id="hb-prods-group">
        <label>Optional: Select up to 3 Products to Showcase on Poster</label>
        <div style="max-height:135px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px; padding:8px; display:grid; grid-template-columns:1fr 1fr; gap:5px; font-size:12px;">
          ${admState.products
            .filter((p) => Number(p.is_active) === 1)
            .map(
              (p) => `<label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:500;">
                <input type="checkbox" class="hb-prod-chk" value="${p.id}" ${selectedPids.has(Number(p.id)) ? 'checked' : ''} />
                <span>${UM.esc(p.name)}</span>
              </label>`
            )
            .join('')}
        </div>
      </div>

      <div style="display:flex; gap:18px; margin-bottom:16px; font-size:13px;">
        <label><input type="checkbox" id="hb-overlay" ${(!b || Number(b.show_overlay)) ? 'checked' : ''} /> Show Title &amp; Button Overlay on Image</label>
        <label><input type="checkbox" id="hb-active" ${(!b || Number(b.is_active)) ? 'checked' : ''} /> Active on Homepage</label>
      </div>

      <button type="submit" class="btn-primary" style="width:100%; padding:12px;">${b ? 'Save Poster Changes' : 'Publish Poster to Homepage'}</button>
    </form>`;

  openModal(b ? `Edit Poster: ${b.title}` : 'Add Homepage Hero Poster', html);

  const renderActionValueControl = () => {
    const t = document.getElementById('hb-action-type').value;
    const wrap = document.getElementById('hb-action-val-wrap');
    const curVal = b?.action_value || '';
    if (t === 'category') {
      wrap.innerHTML = `<label>Choose Category</label><select id="hb-action-val" class="form-control">${admState.categories.map((c) => `<option value="${UM.esc(c.slug)}" ${curVal === c.slug ? 'selected' : ''}>${UM.esc(c.name)}</option>`).join('')}</select>`;
    } else if (t === 'product') {
      wrap.innerHTML = `<label>Choose Product</label><select id="hb-action-val" class="form-control">${admState.products.map((p) => `<option value="${p.id}" ${String(curVal) === String(p.id) ? 'selected' : ''}>${UM.esc(p.name)} (${UM.bdt(p.price)})</option>`).join('')}</select>`;
    } else if (t === 'own_brand') {
      wrap.innerHTML = `<label>Target Filter</label><input type="text" id="hb-action-val" class="form-control" value="1" readonly />`;
    } else if (t === 'tab') {
      wrap.innerHTML = `<label>Choose Showcase Tab</label><select id="hb-action-val" class="form-control"><option value="featured" ${curVal==='featured'?'selected':''}>Featured Deals</option><option value="new_arrivals" ${curVal==='new_arrivals'?'selected':''}>New Arrivals</option><option value="top_sales" ${curVal==='top_sales'?'selected':''}>Top Sales</option><option value="all" ${curVal==='all'?'selected':''}>All Products</option></select>`;
    } else {
      wrap.innerHTML = `<label>Destination URL</label><input type="text" id="hb-action-val" class="form-control" value="${UM.esc(curVal || 'https://wa.me/8801940538340')}" placeholder="https://..." />`;
    }
  };
  renderActionValueControl();
  document.getElementById('hb-action-type').addEventListener('change', renderActionValueControl);

  document.getElementById('hb-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const up = await UM.api('api/banners.php?action=upload_banner', { method: 'POST', body: fd });
      document.getElementById('hb-img').value = up.image_url;
      const prev = document.getElementById('hb-img-prev');
      prev.src = up.image_url;
      prev.style.display = 'block';
      UM.toast('Poster image uploaded!', 'success');
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });

  document.getElementById('adm-poster-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const checkedPids = [...document.querySelectorAll('.hb-prod-chk:checked')].map((el) => Number(el.value));
      const payload = {
        id: b ? b.id : 0,
        slide_type: document.getElementById('hb-type').value,
        display_order: Number(document.getElementById('hb-order').value || 1),
        badge_text: document.getElementById('hb-badge').value.trim(),
        cta_text: document.getElementById('hb-cta').value.trim(),
        title: document.getElementById('hb-title').value.trim(),
        subtitle: document.getElementById('hb-sub').value.trim(),
        action_type: document.getElementById('hb-action-type').value,
        action_value: document.getElementById('hb-action-val').value.trim(),
        bg_gradient: document.getElementById('hb-grad').value,
        image_url: document.getElementById('hb-img').value.trim(),
        product_ids: checkedPids,
        show_overlay: document.getElementById('hb-overlay').checked,
        is_active: document.getElementById('hb-active').checked,
      };
      const res = await UM.api(`api/banners.php?action=${b ? 'update' : 'create'}`, { method: 'POST', body: payload });
      UM.toast(res.message, 'success');
      closeModal();
      await refreshAll();
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });
}

async function toggleBanner(id) {
  await UM.api('api/banners.php?action=toggle', { method: 'POST', body: { id } });
  UM.toast('Poster visibility updated.', 'success');
  await refreshAll();
}

async function deleteBanner(id) {
  if (!confirm('Delete this hero poster from homepage?')) return;
  await UM.api('api/banners.php?action=delete', { method: 'POST', body: { id } });
  UM.toast('Hero poster deleted.', 'success');
  await refreshAll();
}

/* ---------- Delivery Riders, Company Licenses & COD Settlement ---------- */
function renderRidersView(main) {
  const codList = admState.overview?.cod_settlements || [];
  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head">
        <h3>Delivery Riders Fleet &amp; Company License Verification</h3>
        <button class="btn-primary" type="button" onclick="openAddRiderModal()">+ Add Verified Rider</button>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Photo &amp; Rider</th><th>Company License ID</th><th>Vehicle &amp; NID/DL</th><th>Registered &amp; Last Login</th><th>License Status</th><th>Availability</th><th>Active / Done</th><th>COD in Hand</th><th>Actions</th></tr></thead>
          <tbody>
            ${admState.riders
              .map(
                (r) => `
              <tr>
                <td>
                  <div style="display:flex; align-items:center; gap:10px;">
                    ${UM.avatarImg(r, 42)}
                    <div>
                      <strong>${UM.esc(r.full_name)}</strong><br/>
                      <span style="font-size:11px; color:#64748b;">${UM.esc(r.email || '')}</span><br/>
                      <a href="tel:${UM.esc(r.phone)}" style="color:#0d9488;font-weight:700;font-size:12px;">${UM.esc(r.phone)}</a>
                    </div>
                  </div>
                </td>
                <td><strong style="color:#0d2235;">${UM.esc(r.rider_badge_id || 'Pending')}</strong></td>
                <td>
                  <span>${UM.esc(r.vehicle_type || 'Motorbike')}</span><br/>
                  <small style="color:#64748b;">${UM.esc(r.nid_or_dl_number || '—')}</small>
                </td>
                <td style="font-size:11.5px;">
                  <div>Reg: ${UM.esc(String(r.created_at || '').slice(0, 16))}</div>
                  <div style="color:${r.last_login_at ? '#0d9488' : '#94a3b8'}; font-weight:600;">
                    Login: ${r.last_login_at ? UM.esc(String(r.last_login_at).slice(0, 16)) : 'Never'} (${r.login_count || 0}x)
                  </div>
                </td>
                <td>${UM.statusBadge(r.license_status || 'pending')}</td>
                <td><span class="status-pill ${r.availability_status === 'available' ? 'badge-green' : r.availability_status === 'busy' ? 'badge-orange' : 'badge-slate'}">${UM.esc(r.availability_status)}</span></td>
                <td><strong>${r.active_orders}</strong> / ${r.completed_orders}</td>
                <td><strong style="color:#c85012;">${UM.bdt(r.cod_in_hand)}</strong></td>
                <td>
                  <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    ${
                      r.license_status !== 'verified'
                        ? `<button class="btn-sm btn-teal" type="button" onclick="verifyRiderLicense(${r.id}, 'verified')">Verify License</button>`
                        : `<button class="btn-sm btn-outline" type="button" onclick="verifyRiderLicense(${r.id}, 'suspended')">Suspend License</button>`
                    }
                    <button class="btn-sm btn-navy" type="button" onclick="openAdminLicenseModal(${r.id})">License Card</button>
                    <button class="btn-sm btn-outline" type="button" onclick="toggleRider(${r.id})">${Number(r.is_active) ? 'Disable' : 'Enable'}</button>
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel-card">
      <div class="panel-head"><h3>COD Cash Collection &amp; Settlement Ledger</h3></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Order Code</th><th>Rider</th><th>COD Amount</th><th>Delivered At</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${
              codList.length
                ? codList
                    .map(
                      (c) => `
                  <tr>
                    <td><strong>${UM.esc(c.order_code)}</strong></td>
                    <td>${UM.esc(c.rider_name)} (${UM.esc(c.rider_phone)})</td>
                    <td><strong>${UM.bdt(c.cod_collected_amount)}</strong></td>
                    <td>${UM.esc(c.delivered_at)}</td>
                    <td><span class="status-pill ${c.payment_status === 'settled' ? 'badge-green' : 'badge-amber'}">${c.payment_status === 'settled' ? 'Settled' : 'Pending Settlement'}</span></td>
                    <td>${c.payment_status === 'cod_collected' ? `<button class="btn-sm btn-teal" type="button" onclick="settleCod(${c.id})">Mark Settled</button>` : '&#10003; Verified'}</td>
                  </tr>`
                    )
                    .join('')
                : '<tr><td colspan="6" style="text-align:center;color:#64748b;">No COD deliveries recorded yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>`;
}

function openAddRiderModal() {
  openModal(
    'Add New Delivery Rider',
    `
    <form id="add-rider-form">
      <div class="form-group"><label>Full Name</label><input type="text" id="ar-name" class="form-control" required /></div>
      <div class="form-group"><label>Email</label><input type="email" id="ar-email" class="form-control" required /></div>
      <div class="form-group"><label>Phone</label><input type="text" id="ar-phone" class="form-control" required /></div>
      <div class="form-group"><label>Vehicle Details</label><input type="text" id="ar-veh" class="form-control" value="Motorbike" required /></div>
      <div class="form-group"><label>NID / Driving License Number</label><input type="text" id="ar-nid" class="form-control" placeholder="NID or Driving License #" required /></div>
      <div class="form-group"><label>Initial Password</label><input type="text" id="ar-pass" class="form-control" value="Rider@123" required /></div>
      <button type="submit" class="btn-primary" style="width:100%;">Create Verified Rider Account</button>
    </form>`
  );
  document.getElementById('add-rider-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await UM.api('api/support.php?action=manage_rider', {
      method: 'POST',
      body: {
        sub: 'create',
        full_name: document.getElementById('ar-name').value.trim(),
        email: document.getElementById('ar-email').value.trim(),
        phone: document.getElementById('ar-phone').value.trim(),
        vehicle_type: document.getElementById('ar-veh').value.trim(),
        nid_or_dl_number: document.getElementById('ar-nid').value.trim(),
        password: document.getElementById('ar-pass').value,
      },
    });
    UM.toast(res.message, 'success');
    closeModal();
    await refreshAll();
  });
}

async function verifyRiderLicense(id, licenseStatus) {
  const res = await UM.api('api/support.php?action=manage_rider', {
    method: 'POST',
    body: { sub: 'verify_license', id, license_status: licenseStatus },
  });
  UM.toast(res.message, 'success');
  await refreshAll();
}

function openAdminLicenseModal(riderId) {
  const r = admState.riders.find((x) => Number(x.id) === Number(riderId));
  if (!r) return;
  openModal(`Company License — ${r.full_name}`, UM.renderRiderLicenseCard(r));
}

async function toggleRider(id) {
  await UM.api('api/support.php?action=manage_rider', { method: 'POST', body: { sub: 'toggle', id } });
  UM.toast('Rider account status updated.', 'success');
  await refreshAll();
}

async function settleCod(orderId) {
  const res = await UM.api('api/orders.php?action=admin_settle_cod', { method: 'POST', body: { order_id: orderId } });
  UM.toast(res.message, 'success');
  await refreshAll();
}

/* ---------- Callback Requests ---------- */
function renderCallbacksView(main) {
  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head">
        <h3>Customer Call Back &amp; Support Leads (01940538340)</h3>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Customer</th><th>Phone</th><th>Topic &amp; Notes</th><th>Preferred Time</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${admState.callbacks
              .map(
                (cb) => `
              <tr>
                <td><strong>${UM.esc(cb.name)}</strong><br/><small style="color:#64748b;">${UM.timeAgo(cb.created_at)}</small></td>
                <td><a href="tel:${UM.esc(cb.phone)}" style="font-weight:700;color:#0d9488;">${UM.esc(cb.phone)}</a></td>
                <td><strong>${UM.esc(cb.topic)}</strong><br/><small style="color:#475569;">${UM.esc(cb.notes || '')}</small></td>
                <td>${UM.esc(cb.preferred_time)}</td>
                <td>${UM.statusBadge(cb.status)}</td>
                <td>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <a href="https://wa.me/${UM.esc(cb.phone.replace(/[^0-9]/g, ''))}" target="_blank" class="btn-sm btn-teal">WhatsApp</a>
                    ${cb.status === 'new' ? `<button class="btn-sm btn-navy" type="button" onclick="updateCallback(${cb.id}, 'called')">Mark Called</button>` : ''}
                    ${cb.status !== 'resolved' ? `<button class="btn-sm btn-primary" type="button" onclick="updateCallback(${cb.id}, 'resolved')">Resolve</button>` : ''}
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

async function updateCallback(id, status) {
  await UM.api('api/support.php?action=update_callback', { method: 'POST', body: { id, status } });
  UM.toast('Callback request updated.', 'success');
  await refreshAll();
}

/* ---------- Customers, Registration/Login History & Coupons ---------- */
function renderCustomersView(main) {
  const customers = admState.overview?.customers || [];
  const logs = admState.overview?.login_logs || [];
  const coupons = admState.overview?.coupons || [];

  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head"><h3>Registered Customers (${customers.length})</h3></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Customer</th><th>Email &amp; Phone</th><th>City &amp; Address</th><th>Registered</th><th>Last Login</th><th>Orders</th><th>Total Spent</th></tr></thead>
          <tbody>
            ${customers
              .map(
                (c) => `
              <tr>
                <td><div style="display:flex;align-items:center;gap:9px;">${UM.avatarImg(c, 36)}<strong>${UM.esc(c.full_name)}</strong></div></td>
                <td>${UM.esc(c.email)}<br/><small style="color:#0d9488;font-weight:600;">${UM.esc(c.phone)}</small></td>
                <td>${UM.esc(c.city)}<br/><small style="color:#64748b;">${UM.esc(c.address || '—')}</small></td>
                <td style="font-size:12px;">${UM.esc(String(c.created_at || '').slice(0, 16))}</td>
                <td style="font-size:12px;">
                  <strong style="color:${c.last_login_at ? '#0d9488' : '#94a3b8'};">${c.last_login_at ? UM.esc(String(c.last_login_at).slice(0, 16)) : 'Not yet'}</strong>
                  <br/><small style="color:#64748b;">${c.login_count || 0} login(s)</small>
                </td>
                <td><strong>${c.order_count}</strong></td>
                <td><strong style="color:#c85012;">${UM.bdt(c.total_spent)}</strong></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel-card">
      <div class="panel-head"><h3>Recent Registration &amp; Login Activity (Saved in XAMPP MySQL)</h3></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>User</th><th>Role</th><th>Action</th><th>Email &amp; Phone</th><th>Date &amp; Time</th></tr></thead>
          <tbody>
            ${
              logs.length
                ? logs
                    .map(
                      (l) => `
                    <tr>
                      <td><div style="display:flex;align-items:center;gap:8px;">${UM.avatarImg(l, 30)}<strong>${UM.esc(l.full_name)}</strong></div></td>
                      <td><span class="status-pill ${l.role === 'delivery' ? 'badge-purple' : l.role === 'admin' ? 'badge-red' : 'badge-blue'}">${UM.esc(l.role.toUpperCase())}</span></td>
                      <td><span class="status-pill ${l.action_type === 'register' ? 'badge-green' : 'badge-slate'}">${l.action_type === 'register' ? 'New Registration' : 'Logged In'}</span></td>
                      <td>${UM.esc(l.email)} &bull; <small>${UM.esc(l.phone)}</small></td>
                      <td style="font-size:12px;">${UM.esc(l.created_at)}</td>
                    </tr>`
                    )
                    .join('')
                : '<tr><td colspan="5" style="text-align:center;color:#64748b;">No login/registration events logged yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel-card">
      <div class="panel-head">
        <h3>Promo Coupons (Controls Discount % &amp; Codes)</h3>
        <button class="btn-primary" type="button" onclick="openCouponModal()">+ Create Coupon</button>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Expires</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${coupons
              .map(
                (cp) => `
              <tr>
                <td><strong>${UM.esc(cp.code)}</strong></td>
                <td><strong style="color:#0d9488;">${cp.discount_type === 'percent' ? `${cp.discount_value}% OFF` : `${UM.bdt(cp.discount_value)} OFF`}</strong></td>
                <td>${UM.bdt(cp.min_order_amount)}</td>
                <td>${UM.esc(cp.expires_at)}</td>
                <td><span class="status-pill ${Number(cp.is_active) ? 'badge-green' : 'badge-red'}">${Number(cp.is_active) ? 'Active' : 'Inactive'}</span></td>
                <td>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn-sm btn-navy" type="button" onclick="openCouponModal(${cp.id})">Edit</button>
                    <button class="btn-sm btn-teal" type="button" onclick="setCouponAsCampaign(${cp.id})">Show on Homepage</button>
                    <button class="btn-sm btn-outline" type="button" onclick="toggleCoupon(${cp.id})">${Number(cp.is_active) ? 'Disable' : 'Enable'}</button>
                    <button class="btn-sm btn-danger" type="button" onclick="deleteCoupon(${cp.id})">Delete</button>
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>` + renderCampaignCardEditorHtml();
  bindCampaignCardFormEvents();
}

function openCouponModal(couponId = 0) {
  const cp = couponId ? (admState.overview?.coupons || []).find((x) => Number(x.id) === Number(couponId)) : null;
  openModal(
    cp ? `Edit Coupon: ${cp.code}` : 'Create Promo Coupon',
    `
    <form id="cp-form">
      <div class="form-group"><label>Promo Code</label><input type="text" id="cp-code" class="form-control" value="${UM.esc(cp?.code || '')}" placeholder="e.g. EID20" required /></div>
      <div class="form-group"><label>Discount Type</label><select id="cp-type" class="form-control"><option value="percent" ${(cp?.discount_type || 'percent') === 'percent' ? 'selected' : ''}>Percent (%)</option><option value="fixed" ${cp?.discount_type === 'fixed' ? 'selected' : ''}>Fixed (BDT)</option></select></div>
      <div class="form-group"><label>Discount Value (% or BDT)</label><input type="number" id="cp-val" class="form-control" value="${UM.esc(cp?.discount_value || '')}" required min="1" /></div>
      <div class="form-group"><label>Min Order Amount (BDT)</label><input type="number" id="cp-min" class="form-control" value="${UM.esc(cp?.min_order_amount ?? 500)}" min="0" /></div>
      <div class="form-group"><label>Expiry Date</label><input type="date" id="cp-exp" class="form-control" value="${UM.esc(cp?.expires_at || '2027-12-31')}" /></div>
      <button type="submit" class="btn-primary" style="width:100%;">${cp ? 'Save Coupon Changes' : 'Create Coupon'}</button>
    </form>`
  );
  document.getElementById('cp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await UM.api('api/support.php?action=manage_coupon', {
        method: 'POST',
        body: {
          sub: cp ? 'update' : 'create',
          id: cp ? cp.id : 0,
          code: document.getElementById('cp-code').value.trim(),
          discount_type: document.getElementById('cp-type').value,
          discount_value: Number(document.getElementById('cp-val').value),
          min_order_amount: Number(document.getElementById('cp-min').value),
          expires_at: document.getElementById('cp-exp').value,
        },
      });
      UM.toast(res.message, 'success');
      closeModal();
      await refreshAll();
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });
}

async function setCouponAsCampaign(couponId) {
  const camp = admState.campaignOffer || {};
  const res = await UM.api('api/banners.php?action=save_campaign', {
    method: 'POST',
    body: {
      badge: camp.badge || 'Campaign Offer',
      title: camp.title || 'Smart Utility Deals',
      primary_coupon_id: couponId,
      secondary_coupon_id: 0,
      custom_note: camp.custom_note || '',
      cta_text: camp.cta_text || 'View Featured Offers',
      target_tab: camp.target_tab || 'featured',
    },
  });
  UM.toast(res.message, 'success');
  await refreshAll();
}

async function deleteCoupon(id) {
  if (!confirm('Delete this promo coupon?')) return;
  await UM.api('api/support.php?action=manage_coupon', { method: 'POST', body: { sub: 'delete', id } });
  UM.toast('Coupon deleted.', 'success');
  await refreshAll();
}

async function toggleCoupon(id) {
  await UM.api('api/support.php?action=manage_coupon', { method: 'POST', body: { sub: 'toggle', id } });
  await refreshAll();
}

function openModal(title, html) {
  document.getElementById('um-modal-title').textContent = title;
  document.getElementById('um-modal-body').innerHTML = html;
  document.getElementById('um-modal-backdrop').classList.add('open');
}
function closeModal() {
  document.getElementById('um-modal-backdrop').classList.remove('open');
  admState.activeOrderId = null;
}
