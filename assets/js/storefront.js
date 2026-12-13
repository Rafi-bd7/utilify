/**
 * UtilityMart Storefront Controller
 * Connects HTML/CSS/JS UI directly to XAMPP MySQL via PHP APIs
 */

const state = {
  user: null,
  categories: [],
  products: [],
  allProductsCache: [],
  wishlistIds: new Set(JSON.parse(localStorage.getItem('um_guest_wish') || '[]')),
  cartItems: [],
  activeTab: 'top_sales',
  activeCategory: '',
  activeNavGroup: '',
  onlyOwnBrand: false,
  searchQuery: '',
  sort: 'default',
  city: localStorage.getItem('um_city') || 'Dhaka',
  appliedCoupon: null,
  heroSlide: 0,
  heroTimer: null,
};

const NAV_PILL_GROUPS = [
  'Animals & pet Supplies',
  'Baby & Toddler',
  'Arts & Entertainment',
  'Business & Industrial',
  'Health & Beauty',
  'Tools',
  'Garden & Outdoor',
  'Vehicles & Parts',
];

const CATEGORY_SVGS = {
  ladder: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 54L27 10M37 10L46 54M29 10L41 52M21 44H39M23 34H37M25 24H35M27 14H33M40 44H44M38 34H42M36 24H40"/></svg>`,
  'car-care': `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 40l4-12c1-3 3.5-5 7-5h14c3.5 0 6 2 7 5l4 12v10H14V40z"/><path d="M18 50v4M46 50v4"/><circle cx="21" cy="40" r="2.5" fill="currentColor"/><circle cx="43" cy="40" r="2.5" fill="currentColor"/><path d="M23 33h18"/><circle cx="22" cy="14" r="3"/><circle cx="33" cy="11" r="4"/><circle cx="44" cy="15" r="2.5"/></svg>`,
  gardening: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 14c4-3 10 0 13 6l19 26-4 4-26-19c-6-3-9-9-6-13l4-4z"/><path d="M14 50l34-34M42 12c6 2 10 6 12 12"/></svg>`,
  'pest-control': `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="32" cy="34" rx="10" ry="14" fill="currentColor" stroke="none"/><path d="M26 20l-4-6M38 20l4-6M22 28l-8-4M42 28l8-4M22 36l-9 0M42 36l9 0M24 44l-8 6M40 44l8 6"/><line x1="12" y1="12" x2="52" y2="52" stroke="#ffffff" stroke-width="5"/></svg>`,
  'pet-supplies': `<svg viewBox="0 0 64 64" fill="currentColor"><path d="M21 15c-3 0-5 3-5 7v8l-4 16h7l3-9h8l3 9h7l-3-16c0-5-4-9-9-9h-3l-2-6h-2zm20 12c-3 0-6 2-6 5v14h5v-7h4v7h5V32c0-3-3-5-6-5h-2z"/></svg>`,
  household: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 26h24l-3 24H17l-3-24z" fill="currentColor" fill-opacity="0.25"/><path d="M12 24h28M44 14L34 48M30 48h18l-2-8H32"/><circle cx="22" cy="17" r="2.5" fill="currentColor"/><circle cx="29" cy="14" r="3" fill="currentColor"/></svg>`,
  electric: `<svg viewBox="0 0 64 64" fill="currentColor"><path d="M36 8L14 36h15l-4 20 25-28H34l2-20z"/></svg>`,
  glue: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 34h26l6-8H22l-8 8z" fill="currentColor" fill-opacity="0.25"/><path d="M46 28h8v4h-8zM24 34l-5 16h8l5-16M16 40h6"/></svg>`,
  cleaners: `<svg viewBox="0 0 64 64" fill="currentColor"><rect x="10" y="28" width="11" height="22" rx="3"/><rect x="13" y="22" width="5" height="6"/><rect x="24" y="24" width="13" height="26" rx="4"/><rect x="27" y="17" width="7" height="7"/><path d="M40 24h10l3 26H39l1-26z"/><path d="M42 15h10v5h-6v4h-4z"/></svg>`,
  locks: `<svg viewBox="0 0 64 64" fill="currentColor"><path d="M22 28v-6a10 10 0 0 1 20 0v6h4v22H18V28h4zm6 0h8v-6a4 4 0 0 0-8 0v6z"/><circle cx="32" cy="39" r="3" fill="#dc2626"/></svg>`,
  'hand-tools': `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 15a7 7 0 0 0 9 9l21 21a3 3 0 0 1-4 4L22 28a7 7 0 0 0-9-9l4-4z"/><path d="M45 14l5 5-28 28-5-5L45 14z"/></svg>`,
  'paint-tools': `<svg viewBox="0 0 64 64" fill="currentColor"><rect x="12" y="14" width="14" height="16" rx="2"/><rect x="16" y="30" width="6" height="18" rx="3"/><rect x="30" y="14" width="22" height="11" rx="3"/><path d="M52 19h4v12H41v17h-5V27h16v-8z"/></svg>`,
};

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('current-city-label').textContent = state.city;
  document.getElementById('cart-city-span').textContent = state.city;

  bindEvents();
  await Promise.all([loadSession(), loadCatalog(), loadHeroBanners()]);
  await loadCart();
  handleUrlParams();
});

function bindEvents() {
  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.searchQuery = document.getElementById('search-input').value.trim();
    document.getElementById('search-suggest').classList.remove('open');
    state.activeTab = 'all';
    syncTabUI();
    fetchFilteredProducts();
    document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
  });

  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    const box = document.getElementById('search-suggest');
    if (q.length < 1) {
      box.classList.remove('open');
      if (state.searchQuery !== '') {
        state.searchQuery = '';
        fetchFilteredProducts();
      }
      return;
    }
    const matches = state.allProductsCache
      .filter((p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.category_name.toLowerCase().includes(q))
      .slice(0, 7);
    if (!matches.length) {
      box.innerHTML = `<div style="padding:12px 14px; font-size:13px; color:#64748b;">No products matching "${UM.esc(q)}"</div>`;
    } else {
      box.innerHTML = matches
        .map(
          (p) => `
          <div class="suggest-item" onclick="openProductModal(${p.id}); document.getElementById('search-suggest').classList.remove('open');">
            <img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" />
            <div>
              <div class="suggest-name">${UM.esc(p.name)}</div>
              <div class="suggest-meta">${UM.esc(p.category_name)} • ${UM.esc(p.brand)}</div>
            </div>
            <div class="suggest-price">${UM.bdt(p.price)}</div>
          </div>`
        )
        .join('');
    }
    box.classList.add('open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) {
      document.getElementById('search-suggest').classList.remove('open');
    }
    if (!e.target.closest('.user-pill-wrap')) {
      document.getElementById('user-dropdown').classList.remove('open');
    }
    if (!e.target.closest('.wa-float-wrap')) {
      toggleWaPopover(false);
    }
  });

  document.getElementById('showcase-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    switchTab(btn.dataset.tab);
  });

  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.sort = e.target.value;
    fetchFilteredProducts();
  });

  document.getElementById('btn-open-cart').addEventListener('click', () => toggleCartDrawer(true));
  document.getElementById('cart-drawer-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'cart-drawer-backdrop') toggleCartDrawer(false);
  });

  document.getElementById('btn-open-wishlist').addEventListener('click', openWishlistModal);
  document.getElementById('btn-request-call').addEventListener('click', openCallbackModal);
  document.getElementById('btn-change-city').addEventListener('click', openCityModal);
  document.getElementById('wa-float-btn').addEventListener('click', () => {
    const pop = document.getElementById('wa-popover');
    pop.classList.toggle('open');
  });

  document.getElementById('btn-account-menu').addEventListener('click', () => {
    if (!state.user) {
      openAuthModal('login');
      return;
    }
    document.getElementById('user-dropdown').classList.toggle('open');
  });

  document.getElementById('btn-apply-coupon').addEventListener('click', applyCouponCode);
  document.getElementById('btn-proceed-checkout').addEventListener('click', openCheckoutModal);

  document.getElementById('um-modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'um-modal-backdrop') closeModal();
  });
}

function handleUrlParams() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('login') === '1') {
    openAuthModal('login');
  }
}

/* ---------- Dynamic Hero Poster Slider & Campaign Card (Loaded from XAMPP MySQL) ---------- */
let heroBannersList = [];
let campaignOfferData = null;

async function loadHeroBanners() {
  try {
    const res = await UM.api('api/banners.php');
    heroBannersList = res.banners || [];
    campaignOfferData = res.campaign_offer || null;
  } catch {
    heroBannersList = [];
    campaignOfferData = null;
  }
  renderHeroSlides();
  renderCampaignOfferCard();
  startHeroSlider();
}

function formatCouponDiscount(c) {
  if (!c) return '';
  return c.discount_type === 'percent' ? `${Number(c.discount_value)}% OFF` : `${UM.bdt(c.discount_value)} OFF`;
}

function renderCampaignOfferCard() {
  const card = document.getElementById('promo-campaign-card');
  if (!card || !campaignOfferData) return;

  const camp = campaignOfferData;
  const p1 = camp.primary_coupon;
  const p2 = camp.secondary_coupon;
  const targetTab = camp.target_tab || 'featured';

  card.onclick = () => {
    switchTab(targetTab);
    document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
  };

  let offerSentence = 'Explore our featured tools, hardware & home care deals!';
  const noteClean = camp.custom_note && camp.custom_note.trim().toLowerCase() !== 'none' ? camp.custom_note.trim() : '';
  if (p1 && p2) {
    offerSentence = `Use code <button type="button" onclick="event.stopPropagation(); usePromoCode('${UM.esc(p1.code)}')" style="background:#0d2235;color:#f5b400;border:0;border-radius:4px;padding:1px 6px;font-weight:800;cursor:pointer;" title="Click to copy & apply">${UM.esc(p1.code)}</button> for <strong>${UM.esc(formatCouponDiscount(p1))}</strong> or <button type="button" onclick="event.stopPropagation(); usePromoCode('${UM.esc(p2.code)}')" style="background:#0d9488;color:#fff;border:0;border-radius:4px;padding:1px 6px;font-weight:800;cursor:pointer;" title="Click to copy & apply">${UM.esc(p2.code)}</button> for <strong>${UM.esc(formatCouponDiscount(p2))}</strong>${noteClean ? ' ' + UM.esc(noteClean) : ''}`;
  } else if (p1) {
    const minTxt = Number(p1.min_order_amount) > 0 ? ` (Min ${UM.bdt(p1.min_order_amount)})` : '';
    offerSentence = `Use code <button type="button" onclick="event.stopPropagation(); usePromoCode('${UM.esc(p1.code)}')" style="background:#0d2235;color:#f5b400;border:0;border-radius:4px;padding:1px 6px;font-weight:800;cursor:pointer;" title="Click to copy & apply">${UM.esc(p1.code)}</button> for <strong>${UM.esc(formatCouponDiscount(p1))}</strong>${minTxt}${noteClean ? ' — ' + UM.esc(noteClean) : ''}`;
  } else if (noteClean) {
    offerSentence = UM.esc(noteClean);
  }

  card.innerHTML = `
    <span class="promo-campaign-pill">${UM.esc(camp.badge || 'Campaign Offer')}</span>
    <div>
      <div class="promo-campaign-title">${UM.esc(camp.title || 'Smart Utility Deals')}</div>
      <div class="promo-campaign-sub">${offerSentence}</div>
    </div>
    <span style="font-size:12px; font-weight:700; color:var(--orange);">${UM.esc(camp.cta_text || 'View Featured Offers')} &rarr;</span>`;

  const cartInp = document.getElementById('cart-coupon-input');
  if (cartInp && p1) {
    cartInp.placeholder = p2 ? `Coupon (e.g. ${p1.code}, ${p2.code})` : `Coupon (e.g. ${p1.code})`;
  }
}

async function usePromoCode(code) {
  try {
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
  } catch {}
  const inp = document.getElementById('cart-coupon-input');
  if (inp) inp.value = code;
  if (state.cartItems.length > 0) {
    await applyCouponCode();
    toggleCartDrawer(true);
  } else {
    UM.toast(`Code "${code}" copied! Add items to cart to get your discount.`, 'success');
  }
}

function renderHeroSlides() {
  const track = document.getElementById('hero-slides');
  const dotsWrap = document.getElementById('hero-dots');
  if (!track || !dotsWrap) return;

  if (!heroBannersList.length) {
    track.innerHTML = `
      <div class="hero-slide" style="background:linear-gradient(125deg, #0d3b66 0%, #0d9488 100%);">
        <div class="hero-slide-frame"></div>
        <div class="hero-slide-alt">
          <div>
            <span class="hero-alt-tag" style="background:#f5b400; color:#0f172a;">Utilify Official Store</span>
            <h2 class="hero-alt-title">Tools, Cleaning &amp; Home Care</h2>
            <p class="hero-alt-sub">Explore verified quality home improvement essentials delivered nationwide.</p>
            <button class="btn-primary" type="button" onclick="switchTab('all')">Browse All Products</button>
          </div>
        </div>
      </div>`;
    dotsWrap.innerHTML = '<button class="hero-dot active" data-slide="0" type="button"></button>';
    return;
  }

  track.innerHTML = heroBannersList
    .map((b, idx) => {
      const actionAttr = `handleBannerClick(${idx})`;

      if (b.slide_type === 'car_kit') {
        const kitTiles = (b.featured_products || []).slice(0, 6);
        return `
          <div class="hero-slide">
            <img class="hero-slide-bg" src="${UM.esc(b.image_url || 'assets/img/hero-car-wash.jpg')}" alt="${UM.esc(b.title)}" />
            <div class="hero-slide-frame"></div>
            <div class="hero-slide-content">
              <div class="hero-bangla-badge">
                <div class="hero-bangla-top">এক কাজেই</div>
                <div class="hero-yellow-pill">আপনার<span>গাড়ি/বাইক</span>পরিষ্কার</div>
              </div>
              <div class="hero-kit-grid">
                ${kitTiles
                  .map(
                    (p) => `
                  <div class="hero-kit-card" onclick="openProductModal(${p.id})" title="${UM.esc(p.name)} — ${UM.bdt(p.price)}">
                    <div class="hero-kit-card-img"><img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" /></div>
                    <div class="hero-kit-card-label">${UM.esc(p.name.replace(/High-Pressure Brass |Silicone |Zepto |\\(Pack of 4\\)|Squeegee/g, '').trim())}</div>
                  </div>`
                  )
                  .join('')}
              </div>
              <div class="hero-cta-box">
                <div class="hero-cta-title">${UM.esc(b.title)}</div>
                <button class="hero-cta-btn" type="button" onclick="${actionAttr}">${UM.esc(b.cta_text || 'Shop Now')}</button>
              </div>
            </div>
          </div>`;
      }

      if (b.slide_type === 'image_poster') {
        return `
          <div class="hero-slide hero-image-poster-slide" onclick="${actionAttr}">
            <img class="hero-slide-bg" src="${UM.esc(b.image_url)}" alt="${UM.esc(b.title)}" />
            <div class="hero-slide-frame"></div>
            ${
              Number(b.show_overlay) === 1
                ? `<div class="hero-poster-overlay">
                    <div>
                      ${b.badge_text ? `<span class="hero-alt-tag" style="background:#f5b400;color:#0f172a;margin-bottom:6px;">${UM.esc(b.badge_text)}</span>` : ''}
                      <h2 style="margin:0 0 4px;font-size:26px;font-weight:800;line-height:1.2;">${UM.esc(b.title)}</h2>
                      ${b.subtitle ? `<p style="margin:0;font-size:13.5px;color:#e2e8f0;max-width:540px;">${UM.esc(b.subtitle)}</p>` : ''}
                    </div>
                    <button class="btn-primary" type="button" onclick="event.stopPropagation(); ${actionAttr}">${UM.esc(b.cta_text || 'Shop Now')}</button>
                  </div>`
                : ''
            }
          </div>`;
      }

      // Default: 'promo' smart campaign slide
      const thumbs = (b.featured_products || []).slice(0, 3);
      return `
        <div class="hero-slide" style="background:${UM.esc(b.bg_gradient || 'linear-gradient(125deg, #0d3b66 0%, #0d9488 100%)')};">
          ${b.image_url ? `<img class="hero-slide-bg" src="${UM.esc(b.image_url)}" alt="" style="opacity:0.28;" />` : ''}
          <div class="hero-slide-frame"></div>
          <div class="hero-slide-alt">
            <div>
              ${b.badge_text ? `<span class="hero-alt-tag" style="background:#f5b400; color:#0f172a;">${UM.esc(b.badge_text)}</span>` : ''}
              <h2 class="hero-alt-title">${UM.esc(b.title)}</h2>
              ${b.subtitle ? `<p class="hero-alt-sub">${UM.esc(b.subtitle)}</p>` : ''}
              <button class="btn-primary" type="button" onclick="${actionAttr}">${UM.esc(b.cta_text || 'Shop Now')}</button>
            </div>
            ${
              thumbs.length
                ? `<div class="hero-alt-thumbs">
                    ${thumbs
                      .map(
                        (p) => `
                      <div class="hero-alt-thumb" onclick="openProductModal(${p.id})">
                        <img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" />
                        <span>${UM.esc(p.name.length > 16 ? p.name.slice(0, 15) + '…' : p.name)}</span>
                      </div>`
                      )
                      .join('')}
                   </div>`
                : ''
            }
          </div>
        </div>`;
    })
    .join('');

  dotsWrap.innerHTML = heroBannersList
    .map((_, i) => `<button class="hero-dot ${i === 0 ? 'active' : ''}" data-slide="${i}" type="button"></button>`)
    .join('');
}

function handleBannerClick(idx) {
  const b = heroBannersList[idx];
  if (!b) return;
  if (b.action_type === 'category' && b.action_value) {
    filterByCategory(b.action_value);
  } else if (b.action_type === 'product' && b.action_value) {
    openProductModal(Number(b.action_value));
  } else if (b.action_type === 'own_brand') {
    filterByOwnBrand();
  } else if (b.action_type === 'tab' && b.action_value) {
    switchTab(b.action_value);
    document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
  } else if (b.action_type === 'url' && b.action_value) {
    window.open(b.action_value, '_blank', 'noopener');
  }
}

function startHeroSlider() {
  if (state.heroTimer) clearInterval(state.heroTimer);
  const total = Math.max(1, heroBannersList.length);
  const go = (idx) => {
    state.heroSlide = (idx + total) % total;
    document.getElementById('hero-slides').style.transform = `translateX(-${state.heroSlide * 100}%)`;
    document.querySelectorAll('.hero-dot').forEach((d, i) => d.classList.toggle('active', i === state.heroSlide));
  };
  state.heroSlide = 0;
  document.getElementById('hero-slides').style.transform = 'translateX(0%)';

  document.getElementById('hero-prev').onclick = () => go(state.heroSlide - 1);
  document.getElementById('hero-next').onclick = () => go(state.heroSlide + 1);
  document.querySelectorAll('.hero-dot').forEach((dot) => {
    dot.addEventListener('click', () => go(Number(dot.dataset.slide)));
  });
  if (total > 1) {
    state.heroTimer = setInterval(() => go(state.heroSlide + 1), 6500);
  }
}

function toggleWaPopover(force) {
  const pop = document.getElementById('wa-popover');
  if (typeof force === 'boolean') pop.classList.toggle('open', force);
  else pop.classList.toggle('open');
}

/* ---------- Session & Auth ---------- */
async function loadSession() {
  try {
    const data = await UM.api('api/auth.php?action=me');
    state.user = data.user;
    if (state.user) {
      state.wishlistIds = new Set(data.wishlist_ids || []);
    }
    renderAuthUI();
  } catch (err) {
    console.warn('Auth check:', err.message);
  }
}

function renderAuthUI() {
  const topAuth = document.getElementById('top-auth-links');
  const accLabel = document.getElementById('account-btn-label');
  const accAvatar = document.getElementById('account-btn-avatar');
  const dropdown = document.getElementById('user-dropdown');

  if (!state.user) {
    topAuth.innerHTML = `
      <button class="top-link-btn" onclick="openAuthModal('login')">Log in</button>
      <span class="top-sep">|</span>
      <button class="top-link-btn" onclick="openAuthModal('register')">Create account</button>
    `;
    accLabel.textContent = 'Account';
    if (accAvatar) {
      accAvatar.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`;
    }
    dropdown.innerHTML = '';
    return;
  }

  const portalMap = {
    admin: ['admin-dashboard.html', 'Admin Console'],
    delivery: ['delivery-dashboard.html', 'Delivery Portal'],
    customer: ['customer-dashboard.html', 'My Orders & Tracker'],
  };
  const [dashHref, dashTitle] = portalMap[state.user.role] || ['customer-dashboard.html', 'Dashboard'];

  topAuth.innerHTML = `
    <span style="color:#0f172a; font-weight:600;">Hi, ${UM.esc(state.user.full_name.split(' ')[0])}</span>
    <span class="top-sep">|</span>
    <a class="top-link-btn" href="${dashHref}" style="color:var(--orange); font-weight:700;">${dashTitle}</a>
    <span class="top-sep">|</span>
    <button class="top-link-btn" onclick="logoutUser()">Logout</button>
  `;
  accLabel.textContent = state.user.full_name.split(' ')[0];
  if (accAvatar && state.user.profile_image) {
    accAvatar.innerHTML = `<img src="${UM.esc(state.user.profile_image)}" alt="" style="width:24px;height:24px;border-radius:50%;object-fit:cover;border:1.5px solid #f5b400;" />`;
  }

  dropdown.innerHTML = `
    <div class="user-dd-head" style="display:flex; align-items:center; gap:10px;">
      ${UM.avatarImg(state.user, 40)}
      <div style="min-width:0;">
        <div class="user-dd-name">${UM.esc(state.user.full_name)}</div>
        <div style="font-size:11px; color:#64748b; overflow:hidden; text-overflow:ellipsis;">${UM.esc(state.user.email)}</div>
        <span class="user-dd-role">${UM.esc(state.user.role)}</span>
      </div>
    </div>
    <a class="user-dd-item" href="${dashHref}">&#9679; Open ${dashTitle}</a>
    <a class="user-dd-item" href="verify-rider.html">&#9745; Verify Rider License</a>
    <button class="user-dd-item" type="button" onclick="openWishlistModal(); document.getElementById('user-dropdown').classList.remove('open');">&#9825; Saved Wishlist</button>
    <button class="user-dd-item" type="button" onclick="openCallbackModal(); document.getElementById('user-dropdown').classList.remove('open');">&#9742; Request Support Call</button>
    <button class="user-dd-item" type="button" style="color:#dc2626;" onclick="logoutUser()">&#10140; Logout</button>
  `;
}

async function logoutUser() {
  await UM.api('api/auth.php?action=logout', { method: 'POST' });
  state.user = null;
  state.wishlistIds = new Set(JSON.parse(localStorage.getItem('um_guest_wish') || '[]'));
  renderAuthUI();
  await loadCart();
  renderProducts();
  UM.toast('Logged out successfully.');
}

/* ---------- Catalog Loading & Rendering ---------- */
async function loadCatalog() {
  try {
    const data = await UM.api('api/products.php');
    state.categories = data.categories || [];
    state.allProductsCache = data.products || [];
    renderNavPills();
    renderCategoryGrid();
    await fetchFilteredProducts();
  } catch (err) {
    document.getElementById('product-grid').innerHTML = `<div style="grid-column:1/-1; padding:32px; background:#fff; border-radius:10px; text-align:center; color:#dc2626;">Could not load catalog from XAMPP MySQL (${UM.esc(err.message)}). Run <code>api/seed.php?run=1</code> or check XAMPP MySQL.</div>`;
  }
}

function renderHeroKitTiles() {
  const kitSlugs = [
    ['car-bike-gel-shampoo', 'Gel Shampoo'],
    ['high-pressure-spray-nozzle', 'Spray Nozzle'],
    ['micro-fiber-towel-pack', 'Micro Fiber Towel'],
    ['zepto-glass-cleaner', 'Glass Cleaner'],
    ['quick-hose-connector', 'Quick Connector'],
    ['glass-wiper-squeegee', 'Glass Wiper'],
  ];
  const container = document.getElementById('hero-kit-grid');
  container.innerHTML = kitSlugs
    .map(([slug, shortLabel]) => {
      const p = state.allProductsCache.find((x) => x.slug === slug) || state.allProductsCache[0];
      if (!p) return '';
      return `
        <div class="hero-kit-card" onclick="openProductModal(${p.id})" title="${UM.esc(p.name)} — ${UM.bdt(p.price)}">
          <div class="hero-kit-card-img">
            <img src="${UM.esc(p.image_url)}" alt="${UM.esc(shortLabel)}" />
          </div>
          <div class="hero-kit-card-label">${UM.esc(shortLabel)}</div>
        </div>`;
    })
    .join('');
}

function renderNavPills() {
  const row = document.getElementById('nav-pills-row');
  row.innerHTML = NAV_PILL_GROUPS.map((group) => {
    const subs = state.categories.filter((c) => c.nav_group === group);
    const activeClass = state.activeNavGroup === group ? 'active' : '';
    return `
      <div class="cat-pill-item">
        <button class="cat-pill-btn ${activeClass}" type="button" onclick="filterByNavGroup('${UM.esc(group)}')">
          <span>${UM.esc(group)}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="cat-dropdown">
          ${
            subs.length
              ? subs
                  .map(
                    (c) => `
                  <button class="cat-dd-link" type="button" onclick="filterByCategory('${UM.esc(c.slug)}')">
                    <span>${UM.esc(c.name)}</span>
                    <span style="font-size:11px; color:#94a3b8;">${c.product_count}</span>
                  </button>`
                  )
                  .join('')
              : `<button class="cat-dd-link" type="button" onclick="filterByNavGroup('${UM.esc(group)}')">View All in ${UM.esc(group)}</button>`
          }
        </div>
      </div>`;
  }).join('');
}

function renderCategoryGrid() {
  const grid = document.getElementById('category-grid');
  const main12 = state.categories.filter((c) => Number(c.show_in_grid) === 1);
  grid.innerHTML = main12
    .map((c) => {
      const active = state.activeCategory === c.slug ? 'active' : '';
      const iconSvg = CATEGORY_SVGS[c.icon_key] || CATEGORY_SVGS.household;
      return `
        <button class="cat-circle-card ${active}" type="button" onclick="filterByCategory('${UM.esc(c.slug)}')">
          <div class="cat-circle-outer">
            <div class="cat-circle-inner">${iconSvg}</div>
          </div>
          <span class="cat-circle-label">${UM.esc(c.name)}</span>
        </button>`;
    })
    .join('');
}

async function fetchFilteredProducts() {
  const params = new URLSearchParams();
  if (state.activeCategory) params.set('category', state.activeCategory);
  else if (state.activeNavGroup) params.set('nav_group', state.activeNavGroup);
  if (state.onlyOwnBrand) params.set('own_brand', '1');
  if (state.searchQuery) params.set('q', state.searchQuery);
  if (state.activeTab && !state.activeCategory && !state.activeNavGroup && !state.searchQuery && !state.onlyOwnBrand) {
    params.set('tab', state.activeTab);
  }
  if (state.sort !== 'default') params.set('sort', state.sort);

  const data = await UM.api('api/products.php?' + params.toString());
  state.products = data.products || [];
  renderActiveFilterChip();
  renderProducts();
}

function renderActiveFilterChip() {
  const slot = document.getElementById('active-filter-slot');
  const chips = [];
  if (state.activeCategory) {
    const cat = state.categories.find((c) => c.slug === state.activeCategory);
    chips.push(`Category: ${cat ? cat.name : state.activeCategory}`);
  }
  if (state.activeNavGroup) chips.push(`Group: ${state.activeNavGroup}`);
  if (state.onlyOwnBrand) chips.push('Zepto / Utilify Own Brand');
  if (state.searchQuery) chips.push(`Search: "${state.searchQuery}"`);

  if (!chips.length) {
    slot.innerHTML = '';
    return;
  }
  slot.innerHTML = `<span class="active-filter-chip">${UM.esc(chips.join(' • '))} <button type="button" onclick="resetCatalog()" title="Clear filter">&times;</button></span>`;
}

function renderProducts() {
  const grid = document.getElementById('product-grid');
  if (!state.products.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; background:#fff; border:1px solid var(--border); border-radius:10px; padding:42px 20px; text-align:center;">
        <h3 style="margin:0 0 8px;">No products found</h3>
        <p style="margin:0 0 16px; color:var(--muted);">Try clearing your active filter or searching another term.</p>
        <button class="btn-primary" type="button" onclick="resetCatalog()">Show All Products</button>
      </div>`;
    return;
  }

  grid.innerHTML = state.products
    .map((p) => {
      const isOwn = Number(p.is_own_brand) === 1;
      const inWish = state.wishlistIds.has(Number(p.id));
      const useViewBtn = p.card_style === 'view';

      return `
        <article class="product-card ${isOwn ? 'own-brand' : ''}">
          ${isOwn ? `<span class="own-brand-badge">OWN BRAND</span>` : ''}
          <button class="wish-circle-btn ${inWish ? 'active' : ''}" type="button" onclick="toggleWishlist(${p.id}, this)" title="Save to Wishlist">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${inWish ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </button>

          <div class="product-img-wrap" onclick="openProductModal(${p.id})">
            <img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" loading="lazy" />
          </div>

          <div class="product-body">
            <h3 class="product-title" onclick="openProductModal(${p.id})" title="${UM.esc(p.name)}">${UM.esc(p.name)}</h3>
            <div class="product-brand">${UM.esc(p.brand)}</div>
            <div class="product-price-row">
              ${
                p.price_max && Number(p.price_max) > Number(p.price_min)
                  ? `<span class="product-price">${UM.bdt(p.price_min)} – ${Number(p.price_max).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                     <span style="font-size:11px; color:var(--teal); font-weight:700;">${(p.variants || []).length} sizes</span>`
                  : `<span class="product-price">${UM.bdt(p.price)}</span>
                     ${p.original_price && Number(p.original_price) > Number(p.price) ? `<span class="product-old-price">${UM.bdt(p.original_price)}</span>` : ''}`
              }
            </div>

            ${
              useViewBtn
                ? `<div class="product-actions single">
                     <button class="btn-outline" type="button" onclick="openProductModal(${p.id})">View</button>
                   </div>`
                : `<div class="product-actions">
                     <button class="btn-add-cart" type="button" onclick="addToCart(${p.id}, 1)">Add to Cart</button>
                     <button class="btn-outline" type="button" onclick="buyNow(${p.id})">Buy Now</button>
                   </div>`
            }
          </div>
        </article>`;
    })
    .join('');
}

function switchTab(tab) {
  state.activeTab = tab;
  state.activeCategory = '';
  state.activeNavGroup = '';
  state.onlyOwnBrand = false;
  syncTabUI();
  renderCategoryGrid();
  renderNavPills();
  fetchFilteredProducts();
}

function syncTabUI() {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === state.activeTab && !state.activeCategory && !state.activeNavGroup && !state.onlyOwnBrand);
  });
}

function filterByCategory(slug) {
  state.activeCategory = state.activeCategory === slug ? '' : slug;
  state.activeNavGroup = '';
  state.onlyOwnBrand = false;
  state.searchQuery = '';
  document.getElementById('search-input').value = '';
  syncTabUI();
  renderCategoryGrid();
  renderNavPills();
  fetchFilteredProducts();
  document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
}

function filterByNavGroup(group) {
  state.activeNavGroup = state.activeNavGroup === group ? '' : group;
  state.activeCategory = '';
  state.onlyOwnBrand = false;
  syncTabUI();
  renderCategoryGrid();
  renderNavPills();
  fetchFilteredProducts();
  document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
}

function filterByOwnBrand() {
  state.onlyOwnBrand = true;
  state.activeCategory = '';
  state.activeNavGroup = '';
  syncTabUI();
  fetchFilteredProducts();
  document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth' });
}

function resetCatalog(e) {
  if (e) e.preventDefault();
  state.activeCategory = '';
  state.activeNavGroup = '';
  state.onlyOwnBrand = false;
  state.searchQuery = '';
  state.activeTab = 'top_sales';
  document.getElementById('search-input').value = '';
  syncTabUI();
  renderCategoryGrid();
  renderNavPills();
  fetchFilteredProducts();
}

function openProductBySlug(slug) {
  const p = state.allProductsCache.find((x) => x.slug === slug);
  if (p) openProductModal(p.id);
}

/* ---------- Wishlist ---------- */
async function toggleWishlist(productId, btn) {
  if (state.user) {
    try {
      const res = await UM.api('api/cart.php?action=toggle_wishlist', {
        method: 'POST',
        body: { product_id: productId },
      });
      if (res.in_wishlist) state.wishlistIds.add(productId);
      else state.wishlistIds.delete(productId);
    } catch (err) {
      UM.toast(err.message, 'error');
      return;
    }
  } else {
    if (state.wishlistIds.has(productId)) state.wishlistIds.delete(productId);
    else state.wishlistIds.add(productId);
    localStorage.setItem('um_guest_wish', JSON.stringify([...state.wishlistIds]));
  }
  updateWishlistBadge();
  renderProducts();
  UM.toast(state.wishlistIds.has(productId) ? 'Saved to Wishlist' : 'Removed from Wishlist');
}

function updateWishlistBadge() {
  const badge = document.getElementById('wishlist-badge');
  const n = state.wishlistIds.size;
  badge.textContent = String(n);
  badge.style.display = n > 0 ? 'inline-flex' : 'none';
}

/* ---------- Cart (MySQL + Guest Sync) ---------- */
async function loadCart() {
  updateWishlistBadge();
  if (state.user) {
    try {
      const data = await UM.api('api/cart.php');
      state.cartItems = data.items || [];
    } catch {
      state.cartItems = [];
    }
  } else {
    const guest = UM.getGuestCart();
    state.cartItems = guest
      .map((g) => {
        const p = state.allProductsCache.find((x) => Number(x.id) === Number(g.product_id));
        if (!p) return null;
        const varObj = (p.variants || []).find((v) => v.label === (g.variant || '')) || null;
        return {
          id: null,
          product_id: Number(p.id),
          variant: g.variant || (varObj ? varObj.label : ''),
          quantity: g.quantity,
          name: p.name,
          price: varObj ? varObj.price : p.price,
          image_url: p.image_url,
          brand: p.brand,
          stock: p.stock,
        };
      })
      .filter(Boolean);
  }
  renderCartUI();
}

async function addToCart(productId, quantity = 1, variant = '') {
  if (state.user) {
    try {
      const res = await UM.api('api/cart.php?action=add', {
        method: 'POST',
        body: { product_id: productId, quantity, variant },
      });
      await loadCart();
      UM.toast(res.message || 'Added to cart', 'success');
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  } else {
    const guest = UM.getGuestCart();
    const idx = guest.findIndex((i) => Number(i.product_id) === Number(productId) && (i.variant || '') === variant);
    if (idx >= 0) guest[idx].quantity += quantity;
    else guest.push({ product_id: Number(productId), quantity, variant });
    UM.setGuestCart(guest);
    await loadCart();
    UM.toast('Added to cart', 'success');
  }
}

async function updateCartQty(productId, variant, newQty) {
  if (state.user) {
    await UM.api('api/cart.php?action=update', {
      method: 'POST',
      body: { product_id: productId, variant, quantity: newQty },
    });
  } else {
    let guest = UM.getGuestCart();
    if (newQty <= 0) {
      guest = guest.filter((i) => !(Number(i.product_id) === Number(productId) && (i.variant || '') === variant));
    } else {
      const item = guest.find((i) => Number(i.product_id) === Number(productId) && (i.variant || '') === variant);
      if (item) item.quantity = newQty;
    }
    UM.setGuestCart(guest);
  }
  await loadCart();
}

function calcDelivery(city, subtotal) {
  if (subtotal <= 0) return 0;
  const isDhaka = city.toLowerCase().includes('dhaka');
  if (isDhaka) return subtotal >= 3000 ? 0 : 60;
  return subtotal >= 5000 ? 0 : 120;
}

function renderCartUI() {
  const count = state.cartItems.reduce((sum, i) => sum + Number(i.quantity), 0);
  document.getElementById('cart-badge').textContent = String(count);
  document.getElementById('drawer-cart-count').textContent = String(count);

  const list = document.getElementById('cart-drawer-items');
  if (!state.cartItems.length) {
    list.innerHTML = `
      <div style="text-align:center; padding:48px 14px; color:#64748b;">
        <div style="font-size:34px; margin-bottom:8px;">&#128722;</div>
        <div style="font-weight:700; color:var(--navy); margin-bottom:4px;">Your Utilify cart is empty</div>
        <div style="font-size:13px;">Add tools, Zepto cleaners, or car care kits to get started.</div>
      </div>`;
  } else {
    list.innerHTML = state.cartItems
      .map(
        (item) => `
        <div class="cart-item-row">
          <img src="${UM.esc(item.image_url)}" alt="${UM.esc(item.name)}" />
          <div>
            <div style="font-size:13.5px; font-weight:700; color:var(--navy);">${UM.esc(item.name)}</div>
            ${item.variant ? `<div style="font-size:11.5px; color:var(--teal); font-weight:600;">${UM.esc(item.variant)}</div>` : ''}
            <div style="font-size:12.5px; font-weight:700; color:var(--orange); margin-top:2px;">${UM.bdt(item.price)}</div>
            <div class="qty-stepper">
              <button type="button" onclick="updateCartQty(${item.product_id}, '${UM.esc(item.variant || '')}', ${Number(item.quantity) - 1})">-</button>
              <span>${item.quantity}</span>
              <button type="button" onclick="updateCartQty(${item.product_id}, '${UM.esc(item.variant || '')}', ${Number(item.quantity) + 1})">+</button>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:800; font-size:13.5px;">${UM.bdt(Number(item.price) * Number(item.quantity))}</div>
            <button type="button" onclick="updateCartQty(${item.product_id}, '${UM.esc(item.variant || '')}', 0)" style="background:none;border:0;color:#ef4444;font-size:11.5px;cursor:pointer;margin-top:8px;">Remove</button>
          </div>
        </div>`
      )
      .join('');
  }

  const subtotal = state.cartItems.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
  let discount = 0;
  if (state.appliedCoupon && subtotal >= Number(state.appliedCoupon.min_order_amount)) {
    discount =
      state.appliedCoupon.discount_type === 'percent'
        ? Math.round(subtotal * (Number(state.appliedCoupon.discount_value) / 100))
        : Math.min(subtotal, Number(state.appliedCoupon.discount_value));
  }
  const delivery = calcDelivery(state.city, subtotal);
  const grandTotal = Math.max(0, subtotal - discount + delivery);

  document.getElementById('cart-city-span').textContent = state.city;
  document.getElementById('cart-subtotal').textContent = UM.bdt(subtotal);
  document.getElementById('cart-discount').textContent = '-' + UM.bdt(discount);
  document.getElementById('cart-discount-row').style.display = discount > 0 ? 'flex' : 'none';
  document.getElementById('cart-delivery-fee').textContent = delivery === 0 && subtotal > 0 ? 'FREE' : UM.bdt(delivery);
  document.getElementById('cart-grand-total').textContent = UM.bdt(grandTotal);
}

function toggleCartDrawer(open) {
  document.getElementById('cart-drawer-backdrop').classList.toggle('open', open);
}

async function applyCouponCode() {
  const code = document.getElementById('cart-coupon-input').value.trim().toUpperCase();
  const subtotal = state.cartItems.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
  const fb = document.getElementById('coupon-feedback');
  try {
    const res = await UM.api('api/cart.php?action=validate_coupon', {
      method: 'POST',
      body: { code, subtotal },
    });
    state.appliedCoupon = res.coupon;
    fb.innerHTML = `<span style="color:#0d9488; font-weight:600;">${UM.esc(res.message)}</span>`;
    renderCartUI();
  } catch (err) {
    state.appliedCoupon = null;
    fb.innerHTML = `<span style="color:#dc2626;">${UM.esc(err.message)}</span>`;
    renderCartUI();
  }
}

async function buyNow(productId, variant = '', quantity = 1) {
  await addToCart(productId, quantity, variant);
  openCheckoutModal();
}

/* ---------- Product Detail Modal ---------- */
async function openProductModal(productId) {
  openModal('Product Details', '<div style="padding:36px; text-align:center;">Loading product...</div>');
  try {
    const data = await UM.api(`api/products.php?id=${productId}`);
    const p = data.product;
    const variants = (p.variants || []).map((v) =>
      typeof v === 'object' ? v : { label: String(v), price: Number(p.price), original_price: p.original_price ? Number(p.original_price) : null }
    );
    let selectedVar = variants[0] || { label: '', price: Number(p.price), original_price: p.original_price ? Number(p.original_price) : null };

    const renderStars = (n) => '&#9733;'.repeat(Math.round(n)) + '&#9734;'.repeat(Math.max(0, 5 - Math.round(n)));

    const body = `
      <div class="pd-grid">
        <div class="pd-img-box">
          <img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" />
        </div>
        <div>
          <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px;">
            ${Number(p.is_own_brand) ? '<span style="background:var(--teal);color:#fff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:5px;">OWN BRAND</span>' : ''}
            <span style="background:#f1f5f9;color:#475569;font-size:11px;font-weight:700;padding:3px 9px;border-radius:5px;">${UM.esc(p.category_name)}</span>
            <span style="font-size:12px;color:#64748b;">SKU: ${UM.esc(p.sku)}</span>
          </div>
          <h2 style="margin:0 0 6px; font-size:21px; color:var(--navy);">${UM.esc(p.name)}</h2>
          <div style="display:flex; align-items:center; gap:10px; font-size:13px; color:#64748b; margin-bottom:12px;">
            <span>Brand: <strong style="color:var(--navy);">${UM.esc(p.brand)}</strong></span>
            <span>&bull;</span>
            <span style="color:#f59e0b; font-weight:700;">${renderStars(p.rating_avg)} (${p.rating_avg})</span>
            <span>&bull;</span>
            <span style="color:${Number(p.stock) > 0 ? '#16a34a' : '#dc2626'}; font-weight:700;">${Number(p.stock) > 0 ? `In Stock (${p.stock})` : 'Out of Stock'}</span>
          </div>

          <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px; flex-wrap:wrap;">
            <span id="pd-price-main" style="font-size:26px; font-weight:800; color:var(--orange);">${UM.bdt(selectedVar.price)}</span>
            <span id="pd-price-orig" style="font-size:15px; color:#94a3b8; text-decoration:line-through; ${selectedVar.original_price && Number(selectedVar.original_price) > Number(selectedVar.price) ? '' : 'display:none;'}">${selectedVar.original_price ? UM.bdt(selectedVar.original_price) : ''}</span>
            <span id="pd-price-save" style="background:#dcfce7; color:#15803d; font-size:11px; font-weight:800; padding:3px 8px; border-radius:99px; ${selectedVar.original_price && Number(selectedVar.original_price) > Number(selectedVar.price) ? '' : 'display:none;'}"></span>
          </div>

          <p style="font-size:13.5px; color:#334155; margin:0 0 14px;">${UM.esc(p.description || p.short_description)}</p>

          ${
            variants.length
              ? `<div>
                  <div style="font-size:12.5px; font-weight:700; color:var(--navy);">Select Size / Quality Variant:</div>
                  <div class="variant-chips" id="pd-variants">
                    ${variants
                      .map(
                        (v, idx) => `
                      <button type="button" class="variant-chip ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
                        <span>${UM.esc(v.label)}</span>
                        <span style="font-size:11px; opacity:0.82; margin-left:4px;">(${UM.bdt(v.price)})</span>
                      </button>`
                      )
                      .join('')}
                  </div>
                 </div>`
              : ''
          }

          <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin:16px 0; background:#f8fafc; padding:10px 12px; border-radius:8px; border:1px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:10px;">
              <label style="font-size:13px; font-weight:700;">Quantity:</label>
              <input type="number" id="pd-qty" value="1" min="1" max="${Math.max(1, Number(p.stock))}" class="form-control" style="width:78px; text-align:center;" />
            </div>
            <div style="font-size:13px; color:#475569;">
              Total: <strong id="pd-qty-total" style="color:var(--navy); font-size:15px;">${UM.bdt(selectedVar.price)}</strong>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <button type="button" class="btn-add-cart" id="pd-add-btn" style="padding:12px; font-size:14px;">Add to Cart</button>
            <button type="button" class="btn-outline" id="pd-buy-btn" style="padding:12px; font-size:14px;">Buy Now</button>
          </div>

          <div style="margin-top:14px; padding:10px 12px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; font-size:12.5px; color:#166534; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span>Need bulk pricing or quick help?</span>
            <a href="https://wa.me/8801940538340?text=${encodeURIComponent('Hi Utilify, I want to inquire about ' + p.name)}" target="_blank" rel="noopener" style="font-weight:700; color:#15803d; text-decoration:underline;">WhatsApp 01940538340</a>
          </div>
        </div>
      </div>

      <hr style="border:0; border-top:1px solid var(--border); margin:22px 0;" />
      <div>
        <h4 style="margin:0 0 12px; color:var(--navy);">Customer Reviews (${(p.reviews || []).length})</h4>
        <div id="pd-reviews-list" style="display:grid; gap:10px; margin-bottom:16px;">
          ${
            (p.reviews || []).length
              ? p.reviews
                  .map(
                    (r) => `
                  <div style="background:#f8fafc; padding:10px 14px; border-radius:8px; border:1px solid #e2e8f0;">
                    <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
                      <strong>${UM.esc(r.full_name)}</strong>
                      <span style="color:#f59e0b;">${renderStars(r.rating)}</span>
                    </div>
                    <div style="font-size:13px; color:#334155;">${UM.esc(r.comment)}</div>
                  </div>`
                  )
                  .join('')
              : '<div style="font-size:13px; color:#64748b;">No reviews yet. Be the first to review!</div>'
          }
        </div>
        ${
          state.user
            ? `<form id="pd-review-form" style="display:flex; gap:8px; flex-wrap:wrap;">
                <select id="pd-rev-rating" class="form-control" style="width:120px;">
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                </select>
                <input type="text" id="pd-rev-comment" class="form-control" placeholder="Share your experience with this product..." style="flex:1; min-width:200px;" required />
                <button type="submit" class="btn-navy">Post Review</button>
              </form>`
            : `<div style="font-size:12.5px; color:#64748b;"><button type="button" onclick="openAuthModal('login')" style="color:var(--orange); background:none; border:0; font-weight:700; cursor:pointer; padding:0;">Log in</button> to leave a product review.</div>`
        }
      </div>`;

    openModal(p.name, body);

    const refreshModalPrices = () => {
      const priceEl = document.getElementById('pd-price-main');
      const origEl = document.getElementById('pd-price-orig');
      const saveEl = document.getElementById('pd-price-save');
      const qtyTotalEl = document.getElementById('pd-qty-total');
      const qty = Math.max(1, Number(document.getElementById('pd-qty').value || 1));

      priceEl.textContent = UM.bdt(selectedVar.price);
      if (selectedVar.original_price && Number(selectedVar.original_price) > Number(selectedVar.price)) {
        const pct = Math.round(((Number(selectedVar.original_price) - Number(selectedVar.price)) / Number(selectedVar.original_price)) * 100);
        origEl.textContent = UM.bdt(selectedVar.original_price);
        origEl.style.display = 'inline';
        saveEl.textContent = `Save ${pct}%`;
        saveEl.style.display = 'inline-block';
      } else {
        origEl.style.display = 'none';
        saveEl.style.display = 'none';
      }
      qtyTotalEl.textContent = UM.bdt(Number(selectedVar.price) * qty);
    };

    refreshModalPrices();
    document.getElementById('pd-qty').addEventListener('input', refreshModalPrices);

    document.querySelectorAll('#pd-variants .variant-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#pd-variants .variant-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        selectedVar = variants[Number(chip.dataset.idx)] || selectedVar;
        refreshModalPrices();
      });
    });

    document.getElementById('pd-add-btn').addEventListener('click', () => {
      const qty = Math.max(1, Number(document.getElementById('pd-qty').value || 1));
      addToCart(p.id, qty, selectedVar.label);
    });
    document.getElementById('pd-buy-btn').addEventListener('click', () => {
      const qty = Math.max(1, Number(document.getElementById('pd-qty').value || 1));
      buyNow(p.id, selectedVar.label, qty);
    });

    const revForm = document.getElementById('pd-review-form');
    if (revForm) {
      revForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await UM.api('api/products.php?action=add_review', {
            method: 'POST',
            body: {
              product_id: p.id,
              rating: Number(document.getElementById('pd-rev-rating').value),
              comment: document.getElementById('pd-rev-comment').value.trim(),
            },
          });
          UM.toast('Thank you for your review!', 'success');
          openProductModal(p.id);
        } catch (err) {
          UM.toast(err.message, 'error');
        }
      });
    }
  } catch (err) {
    openModal('Error', `<p style="color:#dc2626;">${UM.esc(err.message)}</p>`);
  }
}

/* ---------- Wishlist Modal ---------- */
function openWishlistModal() {
  const wishProds = state.allProductsCache.filter((p) => state.wishlistIds.has(Number(p.id)));
  const html = wishProds.length
    ? `<div style="display:grid; gap:12px;">
        ${wishProds
          .map(
            (p) => `
          <div style="display:flex; align-items:center; gap:12px; border:1px solid var(--border); border-radius:8px; padding:10px;">
            <img src="${UM.esc(p.image_url)}" alt="${UM.esc(p.name)}" style="width:56px;height:56px;object-fit:contain;" />
            <div style="flex:1;">
              <div style="font-weight:700; font-size:14px;">${UM.esc(p.name)}</div>
              <div style="font-size:13px; color:var(--orange); font-weight:700;">${UM.bdt(p.price)}</div>
            </div>
            <button class="btn-primary" type="button" onclick="addToCart(${p.id}, 1); closeModal(); toggleCartDrawer(true);">Add to Cart</button>
          </div>`
          )
          .join('')}
      </div>`
    : '<p style="text-align:center; color:#64748b; padding:24px 0;">Your wishlist is empty. Click the heart icon on any product to save it here.</p>';
  openModal('Saved Wishlist', html, true);
}

/* ---------- City / Location Modal ---------- */
function openCityModal() {
  const cities = ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh'];
  const html = `
    <p style="font-size:13.5px; color:#475569; margin-top:0;">Select your delivery district for accurate shipping charges (Dhaka: BDT 60, Free &ge; BDT 3,000 | Outside Dhaka: BDT 120).</p>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
      ${cities
        .map(
          (c) => `
        <button type="button" onclick="selectCity('${c}')" style="padding:11px; border-radius:8px; border:1.5px solid ${state.city === c ? 'var(--orange)' : '#cbd5e1'}; background:${state.city === c ? '#fff7ed' : '#fff'}; font-weight:700; cursor:pointer; color:var(--navy);">
          ${c} ${c === 'Dhaka' ? '<span style="font-size:11px;color:#0d9488;">(Same/Next Day)</span>' : ''}
        </button>`
        )
        .join('')}
    </div>`;
  openModal('Select Delivery Location', html, true);
}

function selectCity(city) {
  state.city = city;
  localStorage.setItem('um_city', city);
  document.getElementById('current-city-label').textContent = city;
  renderCartUI();
  closeModal();
  UM.toast(`Delivery location set to ${city}`, 'success');
}

/* ---------- Request a Call Modal (01940538340) ---------- */
function openCallbackModal() {
  const html = `
    <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:12px 14px; border-radius:8px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <div>
        <div style="font-size:12px; color:#166534; font-weight:700;">DIRECT HOTLINE &amp; WHATSAPP</div>
        <div style="font-size:16px; font-weight:800; color:#0f172a;">01940538340</div>
      </div>
      <div style="display:flex; gap:8px;">
        <a href="tel:+8801940538340" class="btn-navy" style="padding:7px 12px; font-size:12px;">Call Now</a>
        <a href="https://wa.me/8801940538340" target="_blank" rel="noopener" class="btn-primary" style="background:#25d366; padding:7px 12px; font-size:12px;">WhatsApp</a>
      </div>
    </div>
    <form id="callback-form">
      <div class="form-group">
        <label>Your Name</label>
        <input type="text" id="cb-name" class="form-control" value="${UM.esc(state.user?.full_name || '')}" placeholder="Enter your full name" required />
      </div>
      <div class="form-group">
        <label>Phone Number</label>
        <input type="text" id="cb-phone" class="form-control" value="${UM.esc(state.user?.phone || '')}" placeholder="e.g. +880 17XX-XXXXXX" required />
      </div>
      <div class="form-group">
        <label>Topic / Inquiry</label>
        <select id="cb-topic" class="form-control">
          <option>Product Inquiry / Price Quote</option>
          <option>Order Status &amp; Delivery Support</option>
          <option>Bulk / Corporate Order Inquiry</option>
          <option>Return or Technical Help</option>
        </select>
      </div>
      <div class="form-group">
        <label>Preferred Time</label>
        <select id="cb-time" class="form-control">
          <option>Call Immediately</option>
          <option>10:00 AM - 1:00 PM</option>
          <option>2:00 PM - 6:00 PM</option>
          <option>6:00 PM - 9:00 PM</option>
        </select>
      </div>
      <div class="form-group">
        <label>Notes (Optional)</label>
        <textarea id="cb-notes" class="form-control" rows="2" placeholder="Mention product name or order ID..."></textarea>
      </div>
      <button type="submit" class="btn-primary" style="width:100%;">Submit Call Back Request</button>
    </form>`;
  openModal('Request a Call Back', html, true);

  document.getElementById('callback-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await UM.api('api/support.php?action=request_call', {
        method: 'POST',
        body: {
          name: document.getElementById('cb-name').value.trim(),
          phone: document.getElementById('cb-phone').value.trim(),
          topic: document.getElementById('cb-topic').value,
          preferred_time: document.getElementById('cb-time').value,
          notes: document.getElementById('cb-notes').value.trim(),
        },
      });
      closeModal();
      UM.toast(res.message, 'success');
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });
}

/* ---------- Auth Modal (Customer & Rider Sign In / Registration with Photo Upload) ---------- */
function openAuthModal(mode = 'login') {
  let modalAvatarFile = null;
  const html = `
    <div style="text-align:center; margin-bottom:12px;">
      <img src="assets/img/utilify-logo.png" alt="Utilify" style="height:64px; width:auto; margin:0 auto;" />
    </div>
    <div style="display:flex; gap:8px; margin-bottom:16px; border-bottom:1px solid var(--border); padding-bottom:10px;">
      <button type="button" class="${mode === 'login' ? 'btn-primary' : 'btn-outline'}" style="flex:1;" onclick="openAuthModal('login')">Sign In</button>
      <button type="button" class="${mode === 'register' ? 'btn-primary' : 'btn-outline'}" style="flex:1;" onclick="openAuthModal('register')">Register</button>
    </div>

    ${
      mode === 'login'
        ? `<form id="modal-login-form">
            <div class="form-group">
              <label>Email or Phone</label>
              <input type="text" id="ml-email" class="form-control" placeholder="Enter your registered email or phone" required />
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" id="ml-pass" class="form-control" placeholder="Enter your password" required />
            </div>
            <button type="submit" class="btn-primary" style="width:100%; padding:11px;">Log In</button>
          </form>
          <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border); display:flex; justify-content:space-between; font-size:12px; color:#64748b;">
            <a href="verify-rider.html" style="color:#0d9488; font-weight:700;">Verify Rider License</a>
            <a href="admin-login.html" style="color:#475569; text-decoration:underline;">Operations Admin Login</a>
          </div>`
        : `<form id="modal-reg-form">
            <div class="form-group">
              <label>Account Type</label>
              <select id="mr-role" class="form-control">
                <option value="customer">Customer (Shop &amp; Track Orders)</option>
                <option value="delivery">Delivery Man (Get Official Company License)</option>
              </select>
            </div>
            <div style="display:flex; align-items:center; gap:12px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; padding:10px; margin-bottom:12px;">
              <img id="mr-avatar-preview" src="assets/img/avatars/customer-1.jpg" alt="" style="width:50px;height:50px;border-radius:50%;object-fit:cover;border:2px solid #0d9488;" />
              <div style="flex:1;">
                <label style="display:block; font-size:11.5px; font-weight:700; margin-bottom:3px;">Upload Profile Picture</label>
                <input type="file" id="mr-avatar" accept="image/*" style="font-size:11.5px; width:100%;" />
              </div>
            </div>
            <div class="form-group"><label>Full Name</label><input type="text" id="mr-name" class="form-control" required /></div>
            <div class="form-group"><label>Email</label><input type="email" id="mr-email" class="form-control" required /></div>
            <div class="form-group"><label>Phone</label><input type="text" id="mr-phone" class="form-control" placeholder="+880 1XXX-XXXXXX" required /></div>
            <div id="mr-rider-extra" style="display:none; background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; padding:10px; margin-bottom:12px;">
              <div class="form-group"><label>Vehicle Type</label><input type="text" id="mr-vehicle" class="form-control" placeholder="e.g. Motorbike / Bicycle / Van" /></div>
              <div class="form-group" style="margin-bottom:0;"><label>NID / Driving License Number</label><input type="text" id="mr-nid" class="form-control" placeholder="Required for Company Rider License" /></div>
            </div>
            <div class="form-group"><label>Address</label><input type="text" id="mr-address" class="form-control" placeholder="House, Road, Area, Dhaka" /></div>
            <div class="form-group"><label>Password (min 6 chars)</label><input type="password" id="mr-pass" class="form-control" minlength="6" required /></div>
            <button type="submit" class="btn-primary" style="width:100%; padding:11px;">Create Account</button>
          </form>`
    }`;

  openModal(mode === 'login' ? 'Sign In to Utilify' : 'Create Utilify Account', html, true);

  const loginForm = document.getElementById('modal-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await performLogin(document.getElementById('ml-email').value.trim(), document.getElementById('ml-pass').value);
    });
  }

  const roleSel = document.getElementById('mr-role');
  if (roleSel) {
    roleSel.addEventListener('change', () => {
      const isRider = roleSel.value === 'delivery';
      document.getElementById('mr-rider-extra').style.display = isRider ? 'block' : 'none';
      document.getElementById('mr-vehicle').required = isRider;
      document.getElementById('mr-nid').required = isRider;
      if (!modalAvatarFile) {
        document.getElementById('mr-avatar-preview').src = isRider ? 'assets/img/avatars/rider-1.jpg' : 'assets/img/avatars/customer-1.jpg';
      }
    });
  }

  const avatarInput = document.getElementById('mr-avatar');
  if (avatarInput) {
    avatarInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        modalAvatarFile = await UM.prepareAvatarFile(file, 400);
        document.getElementById('mr-avatar-preview').src = URL.createObjectURL(modalAvatarFile);
      } catch (err) {
        UM.toast(err.message, 'error');
      }
    });
  }

  const regForm = document.getElementById('modal-reg-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const fd = new FormData();
        fd.append('role', document.getElementById('mr-role').value);
        fd.append('full_name', document.getElementById('mr-name').value.trim());
        fd.append('email', document.getElementById('mr-email').value.trim());
        fd.append('phone', document.getElementById('mr-phone').value.trim());
        fd.append('vehicle_type', document.getElementById('mr-vehicle')?.value.trim() || '');
        fd.append('nid_or_dl_number', document.getElementById('mr-nid')?.value.trim() || '');
        fd.append('address', document.getElementById('mr-address').value.trim());
        fd.append('city', state.city);
        fd.append('password', document.getElementById('mr-pass').value);
        if (modalAvatarFile) {
          fd.append('avatar', modalAvatarFile);
        }
        const res = await UM.api('api/auth.php?action=register', {
          method: 'POST',
          body: fd,
        });
        state.user = res.user;
        localStorage.removeItem('um_guest_cart');
        closeModal();
        renderAuthUI();
        await loadCart();
        UM.toast(res.message, 'success');
        if (res.user.role === 'delivery') {
          window.location.href = 'delivery-dashboard.html';
        }
      } catch (err) {
        UM.toast(err.message, 'error');
      }
    });
  }
}

async function performLogin(email, password) {
  try {
    const res = await UM.api('api/auth.php?action=login', {
      method: 'POST',
      body: { email, password, portal: 'user', guest_cart: UM.getGuestCart() },
    });
    state.user = res.user;
    localStorage.removeItem('um_guest_cart');
    closeModal();
    renderAuthUI();
    await loadSession();
    await loadCart();
    renderProducts();
    UM.toast(res.message, 'success');
    if (res.user.role !== 'customer') {
      window.location.href = res.redirect;
    }
  } catch (err) {
    UM.toast(err.message, 'error');
  }
}

/* ---------- Checkout Modal ---------- */
function openCheckoutModal() {
  toggleCartDrawer(false);
  if (!state.cartItems.length) {
    UM.toast('Your cart is empty! Add items first.', 'error');
    return;
  }
  if (!state.user) {
    UM.toast('Please sign in or create an account to place & track your order.', 'info');
    openAuthModal('login');
    return;
  }

  const subtotal = state.cartItems.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
  let discount = 0;
  if (state.appliedCoupon && subtotal >= Number(state.appliedCoupon.min_order_amount)) {
    discount =
      state.appliedCoupon.discount_type === 'percent'
        ? Math.round(subtotal * (Number(state.appliedCoupon.discount_value) / 100))
        : Math.min(subtotal, Number(state.appliedCoupon.discount_value));
  }
  const delivery = calcDelivery(state.city, subtotal);
  const grandTotal = Math.max(0, subtotal - discount + delivery);

  const html = `
    <div style="display:grid; grid-template-columns:1.2fr 1fr; gap:20px;">
      <form id="checkout-form">
        <div class="form-group">
          <label>Receiver Full Name</label>
          <input type="text" id="co-name" class="form-control" value="${UM.esc(state.user.full_name)}" required />
        </div>
        <div class="form-group">
          <label>Phone Number (For Rider &amp; OTP Updates)</label>
          <input type="text" id="co-phone" class="form-control" value="${UM.esc(state.user.phone)}" required />
        </div>
        <div class="form-group">
          <label>City / District</label>
          <select id="co-city" class="form-control">
            ${['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh']
              .map((c) => `<option value="${c}" ${state.city === c ? 'selected' : ''}>${c}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Full Delivery Address</label>
          <textarea id="co-address" class="form-control" rows="2" required placeholder="House, Road, Block, Area...">${UM.esc(state.user.address || '')}</textarea>
        </div>
        <div class="form-group">
          <label>Payment Method</label>
          <select id="co-payment" class="form-control">
            <option value="COD">Cash on Delivery (COD)</option>
            <option value="bKash">bKash Mobile Banking</option>
            <option value="Nagad">Nagad Mobile Banking</option>
            <option value="Card">Debit / Credit Card</option>
          </select>
        </div>
        <div class="form-group">
          <label>Delivery Note to Admin &amp; Rider (Optional)</label>
          <input type="text" id="co-notes" class="form-control" placeholder="e.g. Call at main gate, fragile items" />
        </div>
        <button type="submit" class="btn-primary" style="width:100%; padding:12px; font-size:14.5px;">Confirm &amp; Place Order (${UM.bdt(grandTotal)})</button>
      </form>

      <div style="background:#f8fafc; border:1px solid var(--border); border-radius:10px; padding:16px;">
        <h4 style="margin:0 0 12px; color:var(--navy);">Order Summary (${state.cartItems.length} items)</h4>
        <div style="display:grid; gap:8px; max-height:210px; overflow-y:auto; margin-bottom:14px;">
          ${state.cartItems
            .map(
              (i) => `
            <div style="display:flex; justify-content:space-between; font-size:12.5px;">
              <span>${UM.esc(i.name)} ${i.variant ? `(${UM.esc(i.variant)})` : ''} &times; ${i.quantity}</span>
              <strong>${UM.bdt(Number(i.price) * Number(i.quantity))}</strong>
            </div>`
            )
            .join('')}
        </div>
        <div style="border-top:1px solid #cbd5e1; padding-top:10px; display:grid; gap:6px; font-size:13px;">
          <div style="display:flex; justify-content:space-between;"><span>Subtotal</span><span>${UM.bdt(subtotal)}</span></div>
          ${discount > 0 ? `<div style="display:flex; justify-content:space-between; color:var(--teal);"><span>Coupon (${UM.esc(state.appliedCoupon.code)})</span><span>-${UM.bdt(discount)}</span></div>` : ''}
          <div style="display:flex; justify-content:space-between;"><span>Delivery Fee</span><span id="co-fee-txt">${delivery === 0 ? 'FREE' : UM.bdt(delivery)}</span></div>
          <div style="display:flex; justify-content:space-between; font-size:16px; border-top:1px solid #cbd5e1; padding-top:8px;">
            <strong>Grand Total</strong><strong style="color:var(--orange);" id="co-total-txt">${UM.bdt(grandTotal)}</strong>
          </div>
        </div>
        <div style="margin-top:14px; font-size:11.5px; color:#475569; background:#fff; padding:9px 11px; border-radius:7px; border:1px dashed #cbd5e1;">
          You will receive a <strong>4-digit Delivery OTP</strong> immediately. Share it only with the assigned Utilify Delivery Rider upon receiving your parcel.
        </div>
      </div>
    </div>`;

  openModal('Secure Checkout', html);

  document.getElementById('co-city').addEventListener('change', (e) => {
    const newFee = calcDelivery(e.target.value, subtotal);
    const newTotal = Math.max(0, subtotal - discount + newFee);
    document.getElementById('co-fee-txt').textContent = newFee === 0 ? 'FREE' : UM.bdt(newFee);
    document.getElementById('co-total-txt').textContent = UM.bdt(newTotal);
  });

  document.getElementById('checkout-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await UM.api('api/orders.php?action=place_order', {
        method: 'POST',
        body: {
          customer_name: document.getElementById('co-name').value.trim(),
          customer_phone: document.getElementById('co-phone').value.trim(),
          delivery_city: document.getElementById('co-city').value,
          delivery_address: document.getElementById('co-address').value.trim(),
          payment_method: document.getElementById('co-payment').value,
          order_notes: document.getElementById('co-notes').value.trim(),
          coupon_code: state.appliedCoupon ? state.appliedCoupon.code : '',
        },
      });
      state.appliedCoupon = null;
      await loadCart();
      openModal(
        'Order Confirmed!',
        `
        <div style="text-align:center; padding:14px 10px;">
          <img src="assets/img/utilify-logo.png" alt="Utilify" style="height:56px; width:auto; margin:0 auto 8px;" />
          <div style="width:52px;height:52px;border-radius:50%;background:#dcfce7;color:#16a34a;display:inline-flex;align-items:center;justify-content:center;font-size:26px;margin-bottom:10px;">&#10003;</div>
          <h2 style="margin:0 0 6px; color:var(--navy);">Thank You! Order ${UM.esc(res.order_code)} Placed</h2>
          <p style="margin:0 0 14px; color:#475569;">Admin has been notified and will confirm &amp; assign a Delivery Man shortly.</p>
          <div style="display:inline-block; background:#fff7ed; border:2px dashed var(--orange); padding:10px 24px; border-radius:10px; margin-bottom:18px;">
            <div style="font-size:11.5px; font-weight:700; color:#9a3412;">YOUR 4-DIGIT DELIVERY OTP</div>
            <div style="font-size:28px; font-weight:900; letter-spacing:6px; color:var(--navy);">${UM.esc(res.delivery_otp)}</div>
          </div>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <a href="api/receipt.php?id=${res.order_id}&download=1" class="btn-primary" style="background:#0d9488; display:inline-flex; align-items:center; gap:6px;">
              &#128196; Download PDF Receipt
            </a>
            <a href="api/receipt.php?id=${res.order_id}&download=0" target="_blank" class="btn-navy" style="display:inline-flex; align-items:center; gap:6px;">
              Preview Receipt
            </a>
            <a href="customer-dashboard.html" class="btn-primary">Track Live in Portal</a>
            <button type="button" class="btn-outline" onclick="closeModal()">Continue Shopping</button>
          </div>
        </div>`,
        false
      );
    } catch (err) {
      UM.toast(err.message, 'error');
    }
  });
}

/* ---------- Generic Modal Helpers ---------- */
function openModal(title, html, small = false) {
  document.getElementById('um-modal-title').textContent = title;
  document.getElementById('um-modal-body').innerHTML = html;
  document.getElementById('um-modal-card').classList.toggle('sm', small);
  document.getElementById('um-modal-backdrop').classList.add('open');
}

function closeModal() {
  document.getElementById('um-modal-backdrop').classList.remove('open');
}
