/**
 * UtilityMart Customer Portal
 * Live order tracking, 4-digit OTP display, rider contact, and 3-way order chat
 */
const custState = {
  user: null,
  orders: [],
  wishlist: [],
  notifications: [],
  view: 'orders',
  activeOrderId: null,
};

const ORDER_STEPS = [
  ['pending', 'Placed'],
  ['confirmed', 'Confirmed'],
  ['assigned', 'Rider Assigned'],
  ['picked_up', 'Picked Up'],
  ['out_for_delivery', 'On the Way'],
  ['delivered', 'Delivered'],
];

document.addEventListener('DOMContentLoaded', async () => {
  const me = await UM.api('api/auth.php?action=me');
  if (!me.user) {
    window.location.href = 'login.html';
    return;
  }
  if (me.user.role === 'admin') { window.location.href = 'admin-dashboard.html'; return; }
  if (me.user.role === 'delivery') { window.location.href = 'delivery-dashboard.html'; return; }

  custState.user = me.user;
  document.getElementById('cust-welcome').textContent = `Welcome, ${me.user.full_name}`;
  const avSlot = document.getElementById('cust-topbar-avatar');
  if (avSlot) avSlot.innerHTML = UM.avatarImg(me.user, 38);

  bindPortalEvents();
  await refreshAll();
  setInterval(refreshLiveSignals, 8000);
});

function bindPortalEvents() {
  document.querySelectorAll('.portal-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.portal-nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      custState.view = btn.dataset.view;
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
  await Promise.all([loadOrders(), loadWishlist(), loadNotifications()]);
  renderView();
}

async function refreshLiveSignals() {
  await Promise.all([loadOrders(), loadNotifications()]);
  if (custState.view === 'orders') renderView();
  if (custState.activeOrderId && document.getElementById('um-modal-backdrop').classList.contains('open')) {
    refreshOrderModalChatOnly(custState.activeOrderId);
  }
}

async function loadOrders() {
  const res = await UM.api('api/orders.php');
  custState.orders = res.orders || [];
  document.getElementById('nav-order-count').textContent = String(custState.orders.length);
}

async function loadWishlist() {
  const res = await UM.api('api/cart.php');
  custState.wishlist = res.wishlist || [];
  document.getElementById('nav-wish-count').textContent = String(custState.wishlist.length);
}

async function loadNotifications() {
  const res = await UM.api('api/support.php?action=notifications');
  custState.notifications = res.notifications || [];
  const badge = document.getElementById('notif-badge');
  badge.textContent = String(res.unread || 0);
  badge.style.display = res.unread > 0 ? 'inline-flex' : 'none';

  const panel = document.getElementById('notif-panel');
  panel.innerHTML = `<div style="padding:11px 14px; font-weight:800; border-bottom:1px solid #e2e8f0; color:#0d2235;">Live Updates</div>` +
    (custState.notifications.length
      ? custState.notifications
          .map(
            (n) => `
          <div class="notif-item ${Number(n.is_read) ? '' : 'unread'}" onclick="${n.order_id ? `openOrderModal(${n.order_id})` : ''}">
            <div style="font-weight:700; color:#0d2235;">${UM.esc(n.title)}</div>
            <div style="color:#475569; margin-top:2px;">${UM.esc(n.body)}</div>
            <div style="font-size:11px; color:#94a3b8; margin-top:3px;">${UM.timeAgo(n.created_at)}</div>
          </div>`
          )
          .join('')
      : '<div style="padding:18px; text-align:center; color:#64748b; font-size:12.5px;">No notifications yet.</div>');
}

function renderView() {
  const main = document.getElementById('customer-content');
  if (custState.view === 'orders') renderOrdersView(main);
  else if (custState.view === 'wishlist') renderWishlistView(main);
  else if (custState.view === 'profile') renderProfileView(main);
  else renderSupportView(main);
}

function renderOrdersView(main) {
  const totalOrders = custState.orders.length;
  const activeOrders = custState.orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
  const deliveredOrders = custState.orders.filter((o) => o.status === 'delivered').length;
  const totalSpent = custState.orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total_amount), 0);

  main.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">Total Orders</div><div class="kpi-val">${totalOrders}</div><div class="kpi-sub">All time</div></div>
      <div class="kpi-card"><div class="kpi-label">Active In Progress</div><div class="kpi-val" style="color:#c85012;">${activeOrders}</div><div class="kpi-sub">Live tracked</div></div>
      <div class="kpi-card"><div class="kpi-label">Delivered</div><div class="kpi-val" style="color:#0d9488;">${deliveredOrders}</div><div class="kpi-sub">OTP verified</div></div>
      <div class="kpi-card"><div class="kpi-label">Total Spent</div><div class="kpi-val">${UM.bdt(totalSpent)}</div><div class="kpi-sub">BDT currency</div></div>
    </div>

    <div class="panel-card">
      <div class="panel-head">
        <h3>Your Orders &amp; Connected Delivery Tracking</h3>
        <a href="index.html" class="btn-primary" style="padding:8px 14px; font-size:12.5px;">+ Place New Order</a>
      </div>
      <div class="panel-body">
        ${
          custState.orders.length
            ? `<div style="display:grid; gap:16px;">
                ${custState.orders.map(renderOrderCard).join('')}
               </div>`
            : '<p style="text-align:center; color:#64748b; padding:26px;">You have no orders yet. Visit the storefront to place your first order!</p>'
        }
      </div>
    </div>`;
}

function renderOrderCard(o) {
  const stepOrder = ['pending', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered'];
  const curIdx = stepOrder.indexOf(o.status);

  return `
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#fff;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <strong style="font-size:16px; color:#0d2235;">${UM.esc(o.order_code)}</strong>
            ${UM.statusBadge(o.status)}
            <span style="font-size:12px; color:#64748b;">${UM.esc(o.payment_method)}</span>
          </div>
          <div style="font-size:12.5px; color:#64748b; margin-top:4px;">Placed: ${UM.esc(o.created_at)} &bull; ${UM.esc(o.delivery_address)}, ${UM.esc(o.delivery_city)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:18px; font-weight:800; color:#c85012;">${UM.bdt(o.total_amount)}</div>
          <div style="font-size:12px; color:#64748b;">${o.item_count} item(s)</div>
        </div>
      </div>

      ${
        o.status !== 'cancelled'
          ? `<div class="order-stepper">
              ${ORDER_STEPS.map(([st, label], idx) => {
                const stIdx = stepOrder.indexOf(st);
                const cls = curIdx > stIdx || o.status === 'delivered' ? 'done' : curIdx === stIdx ? 'current' : '';
                return `<div class="step-node ${cls}"><div class="step-dot">${cls === 'done' ? '&#10003;' : idx + 1}</div><div class="step-title">${label}</div></div>`;
              }).join('')}
            </div>`
          : ''
      }

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:12px; margin-bottom:14px;">
        ${
          o.delivery_man_name
            ? `<div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:11px 14px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                  <span style="font-size:11px; font-weight:700; color:#64748b;">ASSIGNED COMPANY RIDER</span>
                  <span class="status-pill badge-green" style="font-size:10px;">${o.delivery_license_status === 'verified' ? 'Verified License' : 'Assigned'}</span>
                </div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                  <img src="${UM.esc(o.delivery_man_photo || 'assets/img/avatars/rider-1.jpg')}" alt="${UM.esc(o.delivery_man_name)}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #0d9488;" />
                  <div>
                    <div style="font-weight:800; color:#0d2235;">${UM.esc(o.delivery_man_name)}</div>
                    <div style="font-size:11.5px; color:#0d9488; font-weight:700;">ID: ${UM.esc(o.delivery_badge_id || 'UTL-RDR')}</div>
                    <div style="font-size:11.5px; color:#475569;">${UM.esc(o.delivery_vehicle || 'Delivery Rider')} &bull; ${UM.esc(o.delivery_man_phone)}</div>
                  </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <a href="tel:${UM.esc(o.delivery_man_phone)}" class="btn-sm btn-navy">Call Rider</a>
                  <a href="https://wa.me/${UM.esc(o.delivery_man_phone.replace(/[^0-9]/g, ''))}" target="_blank" class="btn-sm btn-teal">WhatsApp</a>
                  ${o.delivery_badge_id ? `<button type="button" class="btn-sm btn-outline" onclick="viewRiderLicense('${UM.esc(o.delivery_badge_id)}')">&#128179; View License</button>` : ''}
                </div>
              </div>`
            : `<div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:9px; padding:11px 14px; font-size:12.5px; color:#64748b;">
                Waiting for Admin to confirm &amp; assign a Verified Company Delivery Man.
              </div>`
        }

        ${
          o.status !== 'cancelled' && o.status !== 'delivered'
            ? `<div class="otp-highlight">
                <div>
                  <div style="font-size:11px; font-weight:800; color:#9a3412;">DELIVERY VERIFICATION OTP</div>
                  <div style="font-size:12px; color:#7c2d12;">Share this 4-digit PIN with rider upon receiving parcel</div>
                </div>
                <div class="otp-digits">${UM.esc(o.delivery_otp)}</div>
              </div>`
            : ''
        }
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-top:1px solid #f1f5f9; padding-top:12px;">
        <div style="font-size:12.5px; color:#334155;">
          ${(o.items || []).map((it) => `${UM.esc(it.product_name)} &times;${it.quantity}`).join(', ')}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="api/receipt.php?id=${o.id}&download=1" class="btn-sm btn-teal" style="display:inline-flex; align-items:center; gap:5px;">&#128196; Download PDF Receipt</a>
          <button type="button" class="btn-primary" style="padding:8px 14px; font-size:12.5px;" onclick="openOrderModal(${o.id})">Live Details &amp; 3-Way Chat (${o.message_count || 0})</button>
          ${['pending', 'confirmed'].includes(o.status) ? `<button type="button" class="btn-sm btn-danger" onclick="cancelMyOrder(${o.id})">Cancel</button>` : ''}
        </div>
      </div>
    </div>`;
}

async function openOrderModal(orderId) {
  custState.activeOrderId = orderId;
  openModal('Order Details & 3-Way Connected Chat', '<div style="padding:24px; text-align:center;">Loading...</div>');
  const data = await UM.api(`api/orders.php?id=${orderId}`);
  const o = data.order;

  const html = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
      <div>
        <strong style="font-size:17px; color:#0d2235;">${UM.esc(o.order_code)}</strong> &nbsp; ${UM.statusBadge(o.status)}
        <div style="font-size:12.5px; color:#64748b;">Total: <strong>${UM.bdt(o.total_amount)}</strong> (${UM.esc(o.payment_method)})</div>
      </div>
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <a href="api/receipt.php?id=${o.id}&download=1" class="btn-sm btn-teal">&#128196; Download PDF Receipt</a>
        <a href="api/receipt.php?id=${o.id}&download=0" target="_blank" class="btn-sm btn-navy">Preview PDF</a>
        ${o.status !== 'delivered' && o.status !== 'cancelled' ? `<div style="background:#fff7ed; border:1px dashed #c85012; padding:6px 14px; border-radius:8px;">OTP: <strong style="font-size:18px; letter-spacing:3px;">${UM.esc(o.delivery_otp)}</strong></div>` : ''}
      </div>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
      <div>
        <h4 style="margin:0 0 8px; color:#0d2235;">Timeline Events</h4>
        <div style="display:grid; gap:8px; max-height:260px; overflow-y:auto;">
          ${(data.timeline || [])
            .map(
              (t) => `
            <div style="background:#f8fafc; border-left:3px solid #0d9488; padding:8px 10px; border-radius:6px; font-size:12px;">
              <strong>${UM.esc(t.actor_name)} (${UM.esc(t.actor_role)})</strong> &bull; <span style="color:#64748b;">${UM.timeAgo(t.created_at)}</span>
              <div style="color:#334155; margin-top:2px;">${UM.esc(t.note)}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div>
        <h4 style="margin:0 0 8px; color:#0d2235;">3-Way Chat (You &harr; Admin &harr; Rider)</h4>
        <div class="chat-box" id="modal-chat-box">${renderChatMessages(data.messages || [])}</div>
        <form id="modal-chat-form" style="display:flex; gap:8px; margin-top:10px;">
          <input type="text" id="modal-chat-input" class="form-control" placeholder="Message Admin or Rider..." required />
          <button type="submit" class="btn-primary">Send</button>
        </form>
      </div>
    </div>`;

  openModal(`Order ${o.order_code}`, html);
  const box = document.getElementById('modal-chat-box');
  box.scrollTop = box.scrollHeight;

  document.getElementById('modal-chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('modal-chat-input');
    const message = input.value.trim();
    if (!message) return;
    await UM.api('api/orders.php?action=send_message', { method: 'POST', body: { order_id: orderId, message } });
    input.value = '';
    await refreshOrderModalChatOnly(orderId);
  });
}

function renderChatMessages(messages) {
  if (!messages.length) return '<div style="font-size:12.5px; color:#64748b; text-align:center; padding:18px;">No messages yet. Say hello to Admin or your Delivery Rider!</div>';
  return messages
    .map(
      (m) => `
      <div class="chat-msg role-${UM.esc(m.sender_role)}">
        <div class="chat-meta"><span>${UM.esc(m.sender_name)} (${UM.esc(m.sender_role.toUpperCase())})</span><span style="color:#64748b; font-weight:500;">${UM.timeAgo(m.created_at)}</span></div>
        <div>${UM.esc(m.message)}</div>
      </div>`
    )
    .join('');
}

async function refreshOrderModalChatOnly(orderId) {
  const box = document.getElementById('modal-chat-box');
  if (!box) return;
  const data = await UM.api(`api/orders.php?id=${orderId}`);
  box.innerHTML = renderChatMessages(data.messages || []);
  box.scrollTop = box.scrollHeight;
}

async function cancelMyOrder(orderId) {
  if (!confirm('Are you sure you want to cancel this order?')) return;
  try {
    const res = await UM.api('api/orders.php?action=customer_cancel', { method: 'POST', body: { order_id: orderId } });
    UM.toast(res.message, 'success');
    await refreshAll();
  } catch (err) {
    UM.toast(err.message, 'error');
  }
}

function renderWishlistView(main) {
  main.innerHTML = `
    <div class="panel-card">
      <div class="panel-head"><h3>Your Saved Wishlist</h3><a href="index.html" class="btn-primary">Browse Catalog</a></div>
      <div class="panel-body">
        ${
          custState.wishlist.length
            ? `<div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:16px;">
                ${custState.wishlist
                  .map(
                    (p) => `
                  <div style="border:1px solid #e2e8f0; border-radius:10px; padding:14px; display:flex; flex-direction:column;">
                    <img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" style="height:140px; object-fit:contain; margin-bottom:10px;" />
                    <strong style="font-size:14px;">${UM.esc(p.name)}</strong>
                    <span style="font-size:13.5px; font-weight:800; color:#c85012; margin:6px 0 12px;">${UM.bdt(p.price)}</span>
                    <button class="btn-primary" type="button" onclick="addWishToCart(${p.id})" style="margin-top:auto;">Move to Cart</button>
                  </div>`
                  )
                  .join('')}
              </div>`
            : '<p style="color:#64748b; text-align:center; padding:24px;">No items in your wishlist yet.</p>'
        }
      </div>
    </div>`;
}

async function addWishToCart(pid) {
  await UM.api('api/cart.php?action=add', { method: 'POST', body: { product_id: pid, quantity: 1 } });
  UM.toast('Added to Cart! Open Storefront to checkout.', 'success');
}

function renderProfileView(main) {
  const u = custState.user;
  main.innerHTML = `
    <div class="panel-card" style="max-width:680px;">
      <div class="panel-head"><h3>Profile Picture &amp; Delivery Address</h3></div>
      <div class="panel-body">
        <div style="display:flex; align-items:center; gap:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:14px; margin-bottom:18px; flex-wrap:wrap;">
          <img id="cp-avatar-img" src="${UM.esc(u.profile_image || 'assets/img/avatars/customer-1.jpg')}" alt="Profile" style="width:78px;height:78px;border-radius:50%;object-fit:cover;border:3px solid #0d9488;background:#fff;" />
          <div style="flex:1; min-width:200px;">
            <div style="font-weight:800; color:#0d2235; margin-bottom:4px;">Your Profile Photo</div>
            <div style="font-size:12px; color:#64748b; margin-bottom:8px;">Upload a clean JPG, PNG, or WEBP photo.</div>
            <input type="file" id="cp-avatar-file" accept="image/*" style="font-size:12.5px;" />
          </div>
        </div>

        <form id="cust-profile-form">
          <div class="form-group"><label>Full Name</label><input type="text" id="cp-name" class="form-control" value="${UM.esc(u.full_name)}" required /></div>
          <div class="form-group"><label>Phone</label><input type="text" id="cp-phone" class="form-control" value="${UM.esc(u.phone)}" required /></div>
          <div class="form-group"><label>City</label><input type="text" id="cp-city" class="form-control" value="${UM.esc(u.city)}" required /></div>
          <div class="form-group"><label>Default Delivery Address</label><textarea id="cp-addr" class="form-control" rows="3">${UM.esc(u.address || '')}</textarea></div>
          <button type="submit" class="btn-primary">Save Changes</button>
        </form>
      </div>
    </div>`;

  document.getElementById('cp-avatar-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const prepared = await UM.prepareAvatarFile(file, 400);
      const fd = new FormData();
      fd.append('avatar', prepared);
      const res = await UM.api('api/auth.php?action=upload_avatar', { method: 'POST', body: fd });
      custState.user = res.user;
      document.getElementById('cp-avatar-img').src = res.profile_image;
      const topAv = document.getElementById('cust-topbar-avatar');
      if (topAv) topAv.innerHTML = UM.avatarImg(res.user, 38);
      UM.toast(res.message, 'success');
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });

  document.getElementById('cust-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await UM.api('api/auth.php?action=update_profile', {
      method: 'POST',
      body: {
        full_name: document.getElementById('cp-name').value.trim(),
        phone: document.getElementById('cp-phone').value.trim(),
        city: document.getElementById('cp-city').value.trim(),
        address: document.getElementById('cp-addr').value.trim(),
      },
    });
    custState.user = res.user;
    UM.toast(res.message, 'success');
  });
}

async function viewRiderLicense(badgeId) {
  openModal('Official Utilify Company Rider License', '<div style="padding:24px; text-align:center;">Verifying license...</div>');
  try {
    const res = await UM.api('api/support.php?action=verify_rider&q=' + encodeURIComponent(badgeId));
    openModal('Verified Company Rider License', UM.renderRiderLicenseCard(res.rider));
  } catch (err) {
    openModal('Verification Error', `<p style="color:#dc2626;">${UM.esc(err.message)}</p>`);
  }
}

function renderSupportView(main) {
  main.innerHTML = `
    <div class="panel-card" style="max-width:680px;">
      <div class="panel-head"><h3>Utilify 24/7 Support Center</h3></div>
      <div class="panel-body">
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:16px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="font-size:12px; font-weight:700; color:#166534;">CALL OR WHATSAPP SUPPORT</div>
            <div style="font-size:22px; font-weight:900; color:#0d2235;">01940538340</div>
          </div>
          <div style="display:flex; gap:10px;">
            <a href="tel:+8801940538340" class="btn-navy">Call Now</a>
            <a href="https://wa.me/8801940538340" target="_blank" class="btn-primary" style="background:#25d366;">Chat on WhatsApp</a>
          </div>
        </div>

        <form id="cust-cb-form">
          <h4 style="margin:0 0 10px;">Request Admin Call Back</h4>
          <div class="form-group"><label>Topic</label><input type="text" id="ccb-topic" class="form-control" placeholder="e.g. Urgent delivery timing or bulk pricing" required /></div>
          <div class="form-group"><label>Message</label><textarea id="ccb-notes" class="form-control" rows="3" required></textarea></div>
          <button type="submit" class="btn-primary">Send Request to Admin</button>
        </form>
      </div>
    </div>`;

  document.getElementById('cust-cb-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await UM.api('api/support.php?action=request_call', {
      method: 'POST',
      body: {
        name: custState.user.full_name,
        phone: custState.user.phone,
        topic: document.getElementById('ccb-topic').value.trim(),
        notes: document.getElementById('ccb-notes').value.trim(),
      },
    });
    UM.toast(res.message, 'success');
    e.target.reset();
  });
}

function openModal(title, html) {
  document.getElementById('um-modal-title').textContent = title;
  document.getElementById('um-modal-body').innerHTML = html;
  document.getElementById('um-modal-backdrop').classList.add('open');
}
function closeModal() {
  document.getElementById('um-modal-backdrop').classList.remove('open');
  custState.activeOrderId = null;
}
