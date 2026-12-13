/**
 * Shared API, Avatar Upload & Rider License Card Helpers for Utilify
 */
const UM = {
  SUPPORT_DISPLAY: '01940538340',
  SUPPORT_TEL: 'tel:+8801940538340',
  WHATSAPP_URL: 'https://wa.me/8801940538340',

  async api(path, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const headers = isForm ? {} : { 'Content-Type': 'application/json' };
    const config = {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers: { ...headers, ...(opts.headers || {}) },
    };
    if (opts.body !== undefined) {
      config.body = isForm ? opts.body : JSON.stringify(opts.body);
    }
    const res = await fetch(path, config);
    const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
    if (!res.ok || data.ok === false) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  },

  /**
   * Center-crops any image file (PNG/JPG/WEBP) to 400x400 baseline JPEG
   * so PDF license generation can embed any uploaded user photo natively.
   */
  prepareAvatarFile(file, size = 400) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file (JPG, PNG, or WEBP).'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, size, size);
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              resolve(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }));
            },
            'image/jpeg',
            0.9
          );
        };
        img.onerror = () => reject(new Error('Could not decode selected image.'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  },

  avatarImg(user, size = 36) {
    const src = user?.profile_image || 'assets/img/avatars/customer-1.jpg';
    return `<img src="${this.esc(src)}" alt="${this.esc(user?.full_name || 'User')}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;border:2px solid #e2e8f0;background:#fff;flex-shrink:0;" />`;
  },

  renderRiderLicenseCard(r) {
    const isVerified = r.license_status === 'verified' && Number(r.is_active ?? 1) === 1;
    const isPending = r.license_status === 'pending';
    const badgeBg = isVerified ? '#16a34a' : isPending ? '#d97706' : '#dc2626';
    const badgeTxt = isVerified ? 'VERIFIED COMPANY RIDER' : isPending ? 'PENDING ADMIN APPROVAL' : 'SUSPENDED / INACTIVE';
    const badgeId = r.rider_badge_id || `UTL-RDR-${r.id}`;
    const photo = r.profile_image || 'assets/img/avatars/rider-1.jpg';
    const issued = r.license_issued_at ? String(r.license_issued_at).slice(0, 10) : 'Issued on Approval';
    const expires = r.license_expires_at || '2028-12-31';

    return `
      <div style="max-width:560px; margin:0 auto; border:2px solid #0d2235; border-radius:14px; overflow:hidden; background:#ffffff; box-shadow:0 16px 36px rgba(13,34,53,0.16);">
        <div style="background:linear-gradient(125deg, #091826, #0d2235); color:#fff; padding:14px 18px; border-bottom:4px solid #c85012; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:46px; height:46px; background:#fff; border-radius:10px; padding:4px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              <img src="assets/img/utilify-logo.png" alt="Utilify Logo" style="width:100%; height:100%; object-fit:contain;" />
            </div>
            <div>
              <div style="font-size:16px; font-weight:800; letter-spacing:0.2px;">Utilify Commerce Bangladesh</div>
              <div style="font-size:11px; color:#f5b400; font-weight:700; letter-spacing:0.5px;">OFFICIAL COMPANY DELIVERY LICENSE</div>
            </div>
          </div>
          <span style="background:${badgeBg}; color:#fff; font-size:10.5px; font-weight:800; padding:5px 11px; border-radius:99px; letter-spacing:0.4px;">${badgeTxt}</span>
        </div>

        <div style="padding:18px; display:grid; grid-template-columns:138px 1fr; gap:18px; align-items:start;">
          <div style="text-align:center;">
            <div style="border:3px solid #0d9488; border-radius:10px; overflow:hidden; width:132px; height:146px; margin:0 auto; background:#f8fafc;">
              <img src="${this.esc(photo)}" alt="${this.esc(r.full_name)}" style="width:100%; height:100%; object-fit:cover;" />
            </div>
            <div style="margin-top:8px; background:#0d2235; color:#f5b400; font-size:11.5px; font-weight:800; padding:5px 6px; border-radius:6px; letter-spacing:0.4px;">
              ${this.esc(badgeId)}
            </div>
          </div>

          <div style="display:grid; gap:9px; font-size:12.5px;">
            <div>
              <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">Bearer Full Name</div>
              <div style="font-size:18px; font-weight:800; color:#0d2235;">${this.esc(r.full_name)}</div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">Phone</div>
                <strong style="color:#0f172a;">${this.esc(r.phone)}</strong>
              </div>
              <div>
                <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">City / Hub</div>
                <strong style="color:#0f172a;">${this.esc(r.city || 'Dhaka')}</strong>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">Assigned Vehicle</div>
                <strong style="color:#0f172a;">${this.esc(r.vehicle_type || 'Company Bike')}</strong>
              </div>
              <div>
                <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">NID / DL Number</div>
                <strong style="color:#0f172a;">${this.esc(r.nid_or_dl_number || 'On File')}</strong>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding-top:4px; border-top:1px dashed #cbd5e1;">
              <div>
                <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">Issued</div>
                <strong style="color:#0d9488;">${this.esc(issued)}</strong>
              </div>
              <div>
                <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">Valid Until</div>
                <strong style="color:#c85012;">${this.esc(expires)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div style="background:#f8fafc; border-top:1px solid #e2e8f0; padding:11px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:12px;">
          <span style="color:#475569;">Helpline: <strong style="color:#0d9488;">01940538340</strong> &bull; Utilify Bangladesh</span>
          <div style="display:flex; gap:8px;">
            <a href="api/license_pdf.php?badge=${encodeURIComponent(badgeId)}&download=1" class="btn-sm btn-teal" style="text-decoration:none;">&#128196; Download PDF License</a>
          </div>
        </div>
      </div>`;
  },

  bdt(val) {
    const n = Number(val || 0);
    return 'BDT ' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  },

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  toast(msg, type = 'info') {
    let wrap = document.getElementById('um-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'um-toast-wrap';
      wrap.className = 'toast-container';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  },

  statusBadge(status) {
    const map = {
      pending: ['Pending', 'badge-amber'],
      confirmed: ['Confirmed', 'badge-blue'],
      packed: ['Packed', 'badge-indigo'],
      assigned: ['Rider Assigned', 'badge-purple'],
      picked_up: ['Picked Up', 'badge-cyan'],
      out_for_delivery: ['Out for Delivery', 'badge-orange'],
      delivered: ['Delivered', 'badge-green'],
      cancelled: ['Cancelled', 'badge-red'],
      new: ['New', 'badge-amber'],
      called: ['Called', 'badge-blue'],
      resolved: ['Resolved', 'badge-green'],
      verified: ['Verified License', 'badge-green'],
      suspended: ['Suspended', 'badge-red'],
    };
    const [label, cls] = map[status] || [status, 'badge-slate'];
    return `<span class="status-pill ${cls}">${this.esc(label)}</span>`;
  },

  getGuestCart() {
    try {
      return JSON.parse(localStorage.getItem('um_guest_cart') || '[]');
    } catch {
      return [];
    }
  },

  setGuestCart(items) {
    localStorage.setItem('um_guest_cart', JSON.stringify(items));
  },

  timeAgo(iso) {
    if (!iso) return '';
    const d = new Date(iso.replace(' ', 'T'));
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  },
};
