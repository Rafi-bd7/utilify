/**
 * UtilityMart Delivery Man Portal
 * Live rider availability, step-by-step parcel handoff, OTP verification, COD ledger & 3-way chat
 */
const delivState = {
  user: null,
  orders: [],
  stats: {},
  notifications: [],
  view: 'active',
  activeOrderId: null,
};

document.addEventListener('DOMContentLoaded', async () => {
  const me = await UM.api('api/auth.php?action=me');
  if (!me.user) { window.location.href = 'login.html'; return; }
  if (me.user.role === 'admin') { window.location.href = 'admin-dashboard.html'; return; }
  if (me.user.role === 'customer') { window.location.href = 'customer-dashboard.html'; return; }

  delivState.user = me.user;
  document.getElementById('rider-welcome').textContent = `Rider: ${me.user.full_name}`;
  document.getElementById('rider-vehicle-sub').textContent = `${me.user.rider_badge_id || 'Pending ID'} • ${me.user.vehicle_type || 'Motorbike'} • ${me.user.phone}`;
  document.getElementById('rider-status-select').value = me.user.availability_status || 'available';
  const rAv = document.getElementById('rider-topbar-avatar');
  if (rAv) rAv.innerHTML = UM.avatarImg(me.user, 38);

  bindRiderEvents();
  await refreshAll();
  setInterval(refreshLiveSignals, 8000);
});

function bindRiderEvents() {
  document.querySelectorAll('.portal-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.portal-nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      delivState.view = btn.dataset.view;
      renderView();
    });
  });

  document.getElementById('rider-status-select').addEventListener('change', async (e) => {
    const res = await UM.api('api/auth.php?action=update_profile', {
      method: 'POST',
      body: { availability_status: e.target.value },
    });
    delivState.user = res.user;
    UM.toast(`Availability updated to "${e.target.value}"`, 'success');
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
  const [ordRes] = await Promise.all([UM.api('api/orders.php'), loadNotifications()]);
  delivState.orders = ordRes.orders || [];
  delivState.stats = ordRes.rider_stats || {};
  document.getElementById('nav-active-deliv').textContent = String(delivState.stats.active_count || 0);
  renderView();
}

async function refreshLiveSignals() {
  const [ordRes] = await Promise.all([UM.api('api/orders.php'), loadNotifications()]);
  delivState.orders = ordRes.orders || [];
  delivState.stats = ordRes.rider_stats || {};
  document.getElementById('nav-active-deliv').textContent = String(delivState.stats.active_count || 0);
  if (delivState.view === 'active') renderView();
  if (delivState.activeOrderId && document.getElementById('um-modal-backdrop').classList.contains('open')) {
    refreshRiderChatOnly(delivState.activeOrderId);
  }
}

async function loadNotifications() {
  const res = await UM.api('api/support.php?action=notifications');
  delivState.notifications = res.notifications || [];
  const badge = document.getElementById('notif-badge');
  badge.textContent = String(res.unread || 0);
  badge.style.display = res.unread > 0 ? 'inline-flex' : 'none';

  document.getElementById('notif-panel').innerHTML =
    `<div style="padding:11px 14px; font-weight:800; border-bottom:1px solid #e2e8f0; color:#0d2235;">Dispatch Notifications</div>` +
    (delivState.notifications.length
      ? delivState.notifications
          .map(
            (n) => `
          <div class="notif-item ${Number(n.is_read) ? '' : 'unread'}" onclick="${n.order_id ? `openOrderChatModal(${n.order_id})` : ''}">
            <div style="font-weight:700; color:#0d2235;">${UM.esc(n.title)}</div>
            <div style="color:#475569; margin-top:2px;">${UM.esc(n.body)}</div>
            <div style="font-size:11px; color:#94a3b8; margin-top:3px;">${UM.timeAgo(n.created_at)}</div>
          </div>`
          )
          .join('')
      : '<div style="padding:18px; text-align:center; color:#64748b;">No dispatch alerts yet.</div>');
}

function renderView() {
  const main = document.getElementById('delivery-content');
  if (delivState.view === 'active') renderActiveView(main);
  else if (delivState.view === 'license') renderLicenseView(main);
  else if (delivState.view === 'history') renderHistoryView(main);
  else renderProfileView(main);
}

function renderLicenseView(main) {
  const u = delivState.user;
  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head">
        <h3>Official Utilify Company Delivery License</h3>
        <a href="verify-rider.html?badge=${encodeURIComponent(u.rider_badge_id || '')}" target="_blank" class="btn-sm btn-navy">Open Public Verification Link</a>
      </div>
      <div class="panel-body">
        ${
          u.license_status === 'pending'
            ? `<div style="background:#fef3c7; border:1px solid #f59e0b; color:#92400e; padding:11px 14px; border-radius:9px; margin-bottom:16px; font-size:13px;">
                <strong>Pending Admin Verification:</strong> Make sure you uploaded your real photo and NID/Driving License number in <em>Photo, Vehicle &amp; Profile</em>. Admin will verify your Company License shortly!
               </div>`
            : ''
        }
        ${UM.renderRiderLicenseCard(u)}
      </div>
    </div>`;
}

function renderActiveView(main) {
  const st = delivState.stats;
  const activeOrders = delivState.orders.filter((o) => !['delivered', 'cancelled'].includes(o.status));

  main.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">Active Assignments</div><div class="kpi-val" style="color:#c85012;">${st.active_count || 0}</div><div class="kpi-sub">${st.on_route_count || 0} Out for Delivery</div></div>
      <div class="kpi-card"><div class="kpi-label">Completed Deliveries</div><div class="kpi-val" style="color:#0d9488;">${st.delivered_count || 0}</div><div class="kpi-sub">OTP verified</div></div>
      <div class="kpi-card"><div class="kpi-label">COD Cash in Hand</div><div class="kpi-val" style="color:#7c3aed;">${UM.bdt(st.cod_in_hand)}</div><div class="kpi-sub">To settle with Admin</div></div>
      <div class="kpi-card"><div class="kpi-label">Rider Commission</div><div class="kpi-val">${UM.bdt(st.total_earnings)}</div><div class="kpi-sub">Earned from deliveries</div></div>
    </div>

    <div class="panel-card">
      <div class="panel-head"><h3>Assigned Parcels (${activeOrders.length})</h3></div>
      <div class="panel-body">
        ${
          activeOrders.length
            ? `<div style="display:grid; gap:16px;">${activeOrders.map(renderRiderOrderCard).join('')}</div>`
            : '<div style="text-align:center; padding:34px; color:#64748b;">No active deliveries assigned right now. Keep your status set to <strong>Available</strong> so Admin can assign new orders!</div>'
        }
      </div>
    </div>`;
}

function renderRiderOrderCard(o) {
  const isCod = o.payment_method === 'COD';
  return `
    <div style="border:1.5px solid #cbd5e1; border-radius:12px; padding:18px; background:#fff;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:12px;">
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <strong style="font-size:17px; color:#0d2235;">${UM.esc(o.order_code)}</strong>
            ${UM.statusBadge(o.status)}
          </div>
          <div style="font-size:13px; color:#334155; margin-top:5px;">
            <strong>Customer:</strong> ${UM.esc(o.customer_name)} &bull; <strong>Phone:</strong> ${UM.esc(o.customer_phone)}
          </div>
          <div style="font-size:13px; color:#0f172a; margin-top:3px;">
            <strong>Address:</strong> ${UM.esc(o.delivery_address)}, ${UM.esc(o.delivery_city)}
          </div>
          ${o.order_notes ? `<div style="font-size:12px; color:#c85012; margin-top:4px;">Note: ${UM.esc(o.order_notes)}</div>` : ''}
        </div>

        <div style="text-align:right; background:${isCod ? '#fff7ed' : '#f0fdf4'}; border:1px solid ${isCod ? '#fdba74' : '#86efac'}; padding:10px 14px; border-radius:10px;">
          <div style="font-size:11px; font-weight:800; color:${isCod ? '#9a3412' : '#166534'};">${isCod ? 'COLLECT CASH (COD)' : 'PRE-PAID ORDER'}</div>
          <div style="font-size:20px; font-weight:900; color:#0d2235;">${isCod ? UM.bdt(o.total_amount) : 'BDT 0'}</div>
          <div style="font-size:11px; color:#64748b;">Order Total: ${UM.bdt(o.total_amount)}</div>
        </div>
      </div>

      <div style="background:#f8fafc; padding:10px 12px; border-radius:8px; font-size:12.5px; color:#334155; margin-bottom:14px;">
        <strong>Items (${o.item_count}):</strong> ${(o.items || []).map((i) => `${UM.esc(i.product_name)} &times;${i.quantity}`).join(', ')}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="tel:${UM.esc(o.customer_phone)}" class="btn-sm btn-navy">Call Customer</a>
          <a href="https://wa.me/${UM.esc(o.customer_phone.replace(/[^0-9]/g, ''))}" target="_blank" class="btn-sm btn-teal">WhatsApp Customer</a>
          <a href="api/receipt.php?id=${o.id}&download=1" class="btn-sm btn-outline">&#128196; PDF Slip</a>
          <button type="button" class="btn-sm btn-outline" onclick="openOrderChatModal(${o.id})">3-Way Chat (${o.message_count || 0})</button>
          <button type="button" class="btn-sm btn-outline" onclick="reportIssue(${o.id})">Report Issue</button>
        </div>

        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${o.status === 'assigned' || o.status === 'packed' || o.status === 'confirmed' ? `<button type="button" class="btn-primary" onclick="riderStep(${o.id}, 'picked_up')">1. Mark Picked Up</button>` : ''}
          ${o.status === 'picked_up' ? `<button type="button" class="btn-primary" onclick="riderStep(${o.id}, 'out_for_delivery')">2. Start Delivery (Notify OTP)</button>` : ''}
          ${['out_for_delivery', 'picked_up', 'assigned'].includes(o.status) ? `<button type="button" class="btn-sm btn-teal" style="padding:10px 16px; font-size:13px;" onclick="openOtpDeliveryModal(${o.id}, '${UM.esc(o.order_code)}')">3. Verify OTP &amp; Complete</button>` : ''}
        </div>
      </div>
    </div>`;
}

async function riderStep(orderId, step) {
  try {
    const res = await UM.api('api/orders.php?action=delivery_update', {
      method: 'POST',
      body: { order_id: orderId, step },
    });
    UM.toast(res.message, 'success');
    await refreshAll();
  } catch (err) {
    UM.toast(err.message, 'error');
  }
}

function openOtpDeliveryModal(orderId, orderCode) {
  openModal(
    `Complete Delivery: ${orderCode}`,
    `
    <p style="margin-top:0; font-size:13.5px; color:#475569;">Ask the customer for their <strong>4-digit Delivery OTP</strong> shown in their Customer Portal / notification to verify parcel handoff.</p>
    <form id="otp-form">
      <div class="form-group">
        <label>4-Digit Customer Delivery OTP</label>
        <input type="text" id="deliv-otp-input" class="form-control" maxlength="6" placeholder="e.g. 4829" style="font-size:22px; letter-spacing:6px; text-align:center; font-weight:800;" required />
      </div>
      <div class="form-group">
        <label>Delivery Remark (Optional)</label>
        <input type="text" id="deliv-note-input" class="form-control" placeholder="e.g. Handed over to customer, COD cash received" />
      </div>
      <button type="submit" class="btn-primary" style="width:100%; padding:12px;">Verify OTP &amp; Complete Delivery</button>
    </form>`,
    true
  );

  document.getElementById('otp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await UM.api('api/orders.php?action=delivery_update', {
        method: 'POST',
        body: {
          order_id: orderId,
          step: 'delivered',
          otp: document.getElementById('deliv-otp-input').value.trim(),
          note: document.getElementById('deliv-note-input').value.trim(),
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

async function reportIssue(orderId) {
  const note = prompt('Describe the delivery issue (e.g., Customer phone unreachable, Gate locked):');
  if (!note || !note.trim()) return;
  const res = await UM.api('api/orders.php?action=delivery_update', {
    method: 'POST',
    body: { order_id: orderId, step: 'issue', note: note.trim() },
  });
  UM.toast(res.message, 'info');
  await refreshAll();
}

async function openOrderChatModal(orderId) {
  delivState.activeOrderId = orderId;
  openModal('3-Way Order Chat', '<div style="padding:20px;text-align:center;">Loading...</div>');
  const data = await UM.api(`api/orders.php?id=${orderId}`);
  const o = data.order;

  openModal(
    `Chat: ${o.order_code} (${o.customer_name})`,
    `
    <div style="font-size:12.5px; color:#475569; margin-bottom:10px;">
      Connected live with <strong>Customer (${UM.esc(o.customer_name)})</strong> &amp; <strong>Operations Admin</strong>.
    </div>
    <div class="chat-box" id="rider-chat-box">${renderRiderChat(data.messages || [])}</div>
    <form id="rider-chat-form" style="display:flex; gap:8px; margin-top:10px;">
      <input type="text" id="rider-chat-input" class="form-control" placeholder="Type update (e.g. Reaching in 10 mins)..." required />
      <button type="submit" class="btn-primary">Send</button>
    </form>`
  );

  const box = document.getElementById('rider-chat-box');
  box.scrollTop = box.scrollHeight;

  document.getElementById('rider-chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = document.getElementById('rider-chat-input');
    const message = inp.value.trim();
    if (!message) return;
    await UM.api('api/orders.php?action=send_message', { method: 'POST', body: { order_id: orderId, message } });
    inp.value = '';
    await refreshRiderChatOnly(orderId);
  });
}

function renderRiderChat(messages) {
  if (!messages.length) return '<div style="text-align:center;color:#64748b;padding:16px;">No messages yet.</div>';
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

async function refreshRiderChatOnly(orderId) {
  const box = document.getElementById('rider-chat-box');
  if (!box) return;
  const data = await UM.api(`api/orders.php?id=${orderId}`);
  box.innerHTML = renderRiderChat(data.messages || []);
  box.scrollTop = box.scrollHeight;
}

function renderHistoryView(main) {
  const done = delivState.orders.filter((o) => ['delivered', 'cancelled'].includes(o.status));
  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head"><h3>Completed Deliveries &amp; COD Settlement Status</h3></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>COD Collected</th><th>Commission</th><th>Settlement</th></tr></thead>
          <tbody>
            ${
              done.length
                ? done
                    .map(
                      (o) => `
                  <tr>
                    <td><strong>${UM.esc(o.order_code)}</strong><br/><small style="color:#64748b;">${UM.esc(o.delivered_at || o.updated_at)}</small></td>
                    <td>${UM.esc(o.customer_name)}<br/><small style="color:#64748b;">${UM.esc(o.delivery_city)}</small></td>
                    <td>${UM.esc(o.payment_method)}</td>
                    <td><strong>${UM.bdt(o.cod_collected_amount)}</strong></td>
                    <td><strong style="color:#0d9488;">${UM.bdt(o.rider_commission)}</strong></td>
                    <td><span class="status-pill ${o.payment_status === 'settled' || o.payment_status === 'paid' ? 'badge-green' : 'badge-amber'}">${UM.esc(o.payment_status)}</span></td>
                  </tr>`
                    )
                    .join('')
                : '<tr><td colspan="6" style="text-align:center;color:#64748b;">No completed deliveries yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>`;
}

function renderProfileView(main) {
  const u = delivState.user;
  main.innerHTML = `
    <div class="panel-card" style="max-width:640px;">
      <div class="panel-head"><h3>Rider Photo, Vehicle &amp; Profile</h3></div>
      <div class="panel-body">
        <div style="display:flex; align-items:center; gap:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:14px; margin-bottom:18px; flex-wrap:wrap;">
          <img id="rp-avatar-img" src="${UM.esc(u.profile_image || 'assets/img/avatars/rider-1.jpg')}" alt="Rider Photo" style="width:82px;height:82px;border-radius:50%;object-fit:cover;border:3px solid #0d9488;background:#fff;" />
          <div style="flex:1; min-width:200px;">
            <div style="font-weight:800; color:#0d2235; margin-bottom:4px;">Company License Portrait Photo</div>
            <div style="font-size:12px; color:#64748b; margin-bottom:8px;">This photo appears on your Official Utilify License Card &amp; PDF and is shown to Customers.</div>
            <input type="file" id="rp-avatar-file" accept="image/*" style="font-size:12.5px;" />
          </div>
        </div>

        <form id="rider-profile-form">
          <div class="form-group"><label>Full Name</label><input type="text" id="rp-name" class="form-control" value="${UM.esc(u.full_name)}" required /></div>
          <div class="form-group"><label>Phone</label><input type="text" id="rp-phone" class="form-control" value="${UM.esc(u.phone)}" required /></div>
          <div class="form-group"><label>Vehicle Details</label><input type="text" id="rp-veh" class="form-control" value="${UM.esc(u.vehicle_type || '')}" required /></div>
          <div class="form-group"><label>NID / Driving License Number</label><input type="text" id="rp-nid" class="form-control" value="${UM.esc(u.nid_or_dl_number || '')}" required /></div>
          <div class="form-group"><label>Base Hub / Address</label><input type="text" id="rp-addr" class="form-control" value="${UM.esc(u.address || '')}" /></div>
          <button type="submit" class="btn-primary">Save Rider Profile</button>
        </form>
      </div>
    </div>`;

  document.getElementById('rp-avatar-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const prepared = await UM.prepareAvatarFile(file, 400);
      const fd = new FormData();
      fd.append('avatar', prepared);
      const res = await UM.api('api/auth.php?action=upload_avatar', { method: 'POST', body: fd });
      delivState.user = res.user;
      document.getElementById('rp-avatar-img').src = res.profile_image;
      const rAv = document.getElementById('rider-topbar-avatar');
      if (rAv) rAv.innerHTML = UM.avatarImg(res.user, 38);
      UM.toast(res.message, 'success');
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });

  document.getElementById('rider-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await UM.api('api/auth.php?action=update_profile', {
      method: 'POST',
      body: {
        full_name: document.getElementById('rp-name').value.trim(),
        phone: document.getElementById('rp-phone').value.trim(),
        vehicle_type: document.getElementById('rp-veh').value.trim(),
        nid_or_dl_number: document.getElementById('rp-nid').value.trim(),
        address: document.getElementById('rp-addr').value.trim(),
      },
    });
    delivState.user = res.user;
    UM.toast(res.message, 'success');
  });
}

function openModal(title, html, small = false) {
  document.getElementById('um-modal-title').textContent = title;
  document.getElementById('um-modal-body').innerHTML = html;
  document.getElementById('um-modal-card').classList.toggle('sm', small);
  document.getElementById('um-modal-backdrop').classList.add('open');
}
function closeModal() {
  document.getElementById('um-modal-backdrop').classList.remove('open');
  delivState.activeOrderId = null;
}
