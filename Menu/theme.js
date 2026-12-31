// Each cafe's own name, logo, colours and background, on the dashboard and the customer menu
let cafeDesign = null;
const defaultLogos = new Map();

function applyAccent(hex) {
  const root = document.documentElement.style;
  const names = ['--accent', '--accent-dark', '--accent-light'];
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return names.forEach(n => root.removeProperty(n));
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = [v => v, v => Math.round(v * 0.88), v => Math.round(v + (255 - v) * 0.4)];
  names.forEach((n, i) => root.setProperty(n, rgb.map(mix[i]).join(' ')));
}

function applyLook(design) {
  applyAccent(design.accent);
  const page = document.querySelector('.app-shell') || document.body;
  const shade = 'linear-gradient(rgba(0,0,0,.65), rgba(0,0,0,.65))';
  page.style.background = design.bg_url
    ? `${shade}, url(${JSON.stringify(design.bg_url)}) center / cover fixed`
    : design.bg_color || '';
  document.querySelectorAll('.owner-brand-mark, .brand-mark').forEach(mark => {
    if (!defaultLogos.has(mark)) defaultLogos.set(mark, mark.innerHTML);
    if (!design.logo_url) { mark.innerHTML = defaultLogos.get(mark); return; }
    const img = document.createElement('img');
    img.src = design.logo_url;
    img.alt = '';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:inherit';
    mark.replaceChildren(img);
  });
}

function resetCafeDesign() {
  cafeDesign = null;
  applyLook({});
  const form = document.getElementById('profile-form');
  if (form) form.reset();
}

async function loadCafeDesign(slug, titleId) {
  const { data, error } = await db.rpc('get_cafe_design', { p_slug: slug });
  const design = data && data[0];
  if (error || !design) return;
  cafeDesign = design;
  applyLook(design);
  document.getElementById(titleId).textContent = design.cafe_name;
  if (document.getElementById('profile-form')) fillProfileForm(design);
}

function fillProfileForm(design) {
  document.getElementById('profile-form').reset();
  document.getElementById('design-name').value = design.cafe_name;
  document.getElementById('design-accent').value = design.accent.toLowerCase();
  document.getElementById('design-bg').value = (design.bg_color || '#091310').toLowerCase();
  document.getElementById('design-bg-default').checked = !design.bg_color;
  document.getElementById('design-bg').oninput = () => { document.getElementById('design-bg-default').checked = false; };
}

// Shrink a photo in the browser, then store it in this owner's own folder
async function uploadImage(file, kind, size) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const type = kind === 'logo' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise(done => canvas.toBlob(done, type, 0.8));
  const { data } = await db.auth.getUser();
  const path = `${data.user.id}/${kind}-${Date.now()}.${kind === 'logo' ? 'png' : 'jpg'}`;
  const { error } = await db.storage.from('cafe-media').upload(path, blob, { contentType: type });
  if (error) throw error;
  return db.storage.from('cafe-media').getPublicUrl(path).data.publicUrl;
}

async function saveCafeProfile(event) {
  event.preventDefault();
  const field = id => document.getElementById(id);
  const status = text => { field('design-status').textContent = text; };
  if (!cafeDesign) return status('Profile did not load. Reload the page.');
  const color = field('design-bg-default').checked ? '' : field('design-bg').value;
  const brightness = [1, 3, 5].reduce((sum, i, n) => sum + parseInt(color.slice(i, i + 2) || '0', 16) * [0.299, 0.587, 0.114][n], 0);
  if (brightness > 90) return status('Choose a darker background so the text stays readable.');
  field('design-save').disabled = true;
  status('Saving...');
  try {
    const next = {
      cafe_name: field('design-name').value.trim(),
      accent: field('design-accent').value,
      bg_color: color,
      logo_url: field('design-logo-remove').checked ? '' : cafeDesign.logo_url,
      bg_url: field('design-bgimage-remove').checked ? '' : cafeDesign.bg_url
    };
    const logo = field('design-logo').files[0];
    const photo = field('design-bgimage').files[0];
    if (logo) next.logo_url = await uploadImage(logo, 'logo', 400);
    if (photo) next.bg_url = await uploadImage(photo, 'background', 1600);
    const { error } = await db.rpc('save_my_profile', {
      p_name: next.cafe_name, p_accent: next.accent, p_bg_color: next.bg_color,
      p_logo_url: next.logo_url, p_bg_url: next.bg_url
    });
    if (error) throw error;
    cafeDesign = next;
    applyLook(next);
    fillProfileForm(next);
    field('owner-cafe-name').textContent = next.cafe_name;
    status('Saved');
  } catch (error) {
    status(`Not saved: ${error.message}`);
  } finally {
    field('design-save').disabled = false;
  }
}
