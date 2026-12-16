/* Vẽ lại hình chuẩn (25/11/2026) – ngôn ngữ vẽ đơn giản, GV gõ tay được, AI cũng trả về đúng dạng này.
   Dùng chung trình duyệt (xem + kéo điểm) – không phụ thuộc thư viện ngoài.

   A(0,0) B(6,0) C(2,4)      điểm (có thể nhiều điểm trên 1 dòng)
   doan AB BC CA             đoạn thẳng          dut AH            đoạn nét đứt
   thang AB                  đường thẳng kéo dài  tia AB            tia gốc A
   tron O A | tron O 3       đường tròn tâm O qua A / bán kính 3
   vuong AHC                 dấu góc vuông tại H  goc ABC           cung đánh dấu góc tại B
   nhan A tren|duoi|trai|phai  vị trí nhãn       an M              điểm phụ (ẩn)
   truc -4 4 -1 6            hệ trục Oxy          luoi              lưới ô
   ham y = x^2/2 [-3,3]      đồ thị hàm số        chieu A           gióng A xuống hai trục */

export type Diem = { x: number; y: number };
export interface MoHinh {
  diem: Record<string, Diem>; thu_tu: string[];
  doan: [string, string][]; dut: [string, string][]; thang: [string, string][]; tia: [string, string][];
  tron: { tam: string; qua?: string; r?: number }[]; vuong: [string, string, string][]; goc: [string, string, string][];
  nhan: Record<string, 'tren' | 'duoi' | 'trai' | 'phai'>; an: Set<string>;
  truc: { x0: number; x1: number; y0: number; y1: number } | null; luoi: boolean;
  ham: { nguon: string; f: (x: number) => number; tu?: number; den?: number }[]; chieu: string[];
  loi: string[];
}

// ---------- Biểu thức hàm số: số, x, + - * / ^, (), sqrt, abs; nhân ngầm "2x", "3(x+1)" ----------
type Nut = (x: number) => number;
export function phanTichHam(s: string): Nut {
  const t = s.replace(/\s+/g, '').replace(/,/g, '.').replace(/·|×/g, '*').replace(/−/g, '-').toLowerCase();
  let i = 0;
  const nhin = () => t[i];
  const loi = (m: string) => { throw new Error(`${m} (vị trí ${i + 1} trong "${s}")`); };
  function soHang(): Nut {
    const c = nhin();
    if (c === '+') { i++; return soHang(); }
    if (c === '-') { i++; const a = luyThua(); return (x) => -a(x); }
    return luyThua();
  }
  function coBan(): Nut {
    const c = nhin();
    if (c === '(') { i++; const a = tong(); if (nhin() !== ')') loi('Thiếu ")"'); i++; return a; }
    if (c && /[0-9.]/.test(c)) { const m = t.slice(i).match(/^\d*\.?\d+/); if (!m) loi('Số sai'); i += m![0].length; const v = Number(m![0]); return () => v; }
    if (c === 'x') { i++; return (x) => x; }
    for (const [ten, f] of [['sqrt', Math.sqrt], ['abs', Math.abs]] as const) {
      if (t.startsWith(ten, i)) { i += ten.length; if (nhin() !== '(') loi(`Sau ${ten} cần "("`); i++; const a = tong(); if (nhin() !== ')') loi('Thiếu ")"'); i++; return (x) => f(a(x)); }
    }
    return loi(`Không hiểu ký tự "${c ?? 'hết chuỗi'}"`);
  }
  function luyThua(): Nut {
    const a = coBan();
    if (nhin() === '^') { i++; const b = soHang(); return (x) => Math.pow(a(x), b(x)); }
    return a;
  }
  function tich(): Nut {
    let a = soHang();
    for (;;) {
      const c = nhin();
      if (c === '*' || c === '/') { i++; const b = soHang(), a0 = a; a = c === '*' ? (x) => a0(x) * b(x) : (x) => a0(x) / b(x); }
      else if (c === '(' || c === 'x' || (c && /[0-9.]/.test(c)) || t.startsWith('sqrt', i) || t.startsWith('abs', i)) { const b = luyThua(), a0 = a; a = (x) => a0(x) * b(x); }
      else return a;
    }
  }
  function tong(): Nut {
    let a = tich();
    for (;;) {
      const c = nhin();
      if (c === '+' || c === '-') { i++; const b = tich(), a0 = a; a = c === '+' ? (x) => a0(x) + b(x) : (x) => a0(x) - b(x); }
      else return a;
    }
  }
  const kq = tong();
  if (i < t.length) loi(`Thừa "${t.slice(i)}"`);
  return kq;
}

const RE_DIEM = /([A-Z][a-z]?'*\d?)\(\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*\)/g;
const tenDiem = (s: string): string[] => s.match(/[A-Z][a-z]?'*\d?/g) ?? [];
const soChuan = (s: string) => Number(s.replace(',', '.'));

export function docMa(ma: string): MoHinh {
  const m: MoHinh = { diem: {}, thu_tu: [], doan: [], dut: [], thang: [], tia: [], tron: [], vuong: [], goc: [], nhan: {}, an: new Set(), truc: null, luoi: false, ham: [], chieu: [], loi: [] };
  const lines = ma.replace(/\r/g, '').split('\n');
  lines.forEach((raw, so) => {
    const d = raw.replace(/#.*$/, '').replace(/\/\/.*$/, '').trim();
    if (!d) return;
    const vt = `Dòng ${so + 1}`;
    const [lenh, ...con] = d.split(/\s+/); const sau = d.slice(lenh.length).trim(); const l = lenh.toLowerCase();
    const cap = (s: string): [string, string] | null => { const p = tenDiem(s); return p.length === 2 ? [p[0], p[1]] : null; };
    try {
      if (l === 'doan' || l === 'dut' || l === 'thang' || l === 'tia') {
        for (const w of con) { const c = cap(w); if (!c) { m.loi.push(`${vt}: "${w}" phải gồm 2 tên điểm`); continue; } m[l].push(c); }
      } else if (l === 'tron') {
        const tam = con[0]; const thu = con[1];
        if (!tam || !thu) m.loi.push(`${vt}: viết "tron O A" hoặc "tron O 3"`);
        else if (/^\d/.test(thu)) m.tron.push({ tam, r: soChuan(thu) }); else m.tron.push({ tam, qua: thu });
      } else if (l === 'vuong' || l === 'goc') {
        for (const w of con) { const p = tenDiem(w); if (p.length !== 3) { m.loi.push(`${vt}: "${w}" phải gồm 3 tên điểm, đỉnh ở giữa`); continue; } m[l].push([p[0], p[1], p[2]]); }
      } else if (l === 'nhan') {
        const vtr = con[1] as MoHinh['nhan'][string];
        if (!['tren', 'duoi', 'trai', 'phai'].includes(vtr)) m.loi.push(`${vt}: vị trí nhãn là tren / duoi / trai / phai`); else m.nhan[con[0]] = vtr;
      } else if (l === 'an') { for (const w of con) m.an.add(w); }
      else if (l === 'truc') {
        const s = con.map(soChuan); if (s.length !== 4 || s.some((x) => !Number.isFinite(x)) || s[0] >= s[1] || s[2] >= s[3]) m.loi.push(`${vt}: "truc x_min x_max y_min y_max"`);
        else m.truc = { x0: s[0], x1: s[1], y0: s[2], y1: s[3] };
      } else if (l === 'luoi') m.luoi = true;
      else if (l === 'ham') {
        const mm = sau.match(/^y\s*=\s*(.+?)\s*(?:\[\s*(-?[\d.,]+)\s*[;,]\s*(-?[\d.,]+)\s*\])?$/i);
        if (!mm) m.loi.push(`${vt}: viết "ham y = …"`);
        else m.ham.push({ nguon: mm[1], f: phanTichHam(mm[1]), tu: mm[2] ? soChuan(mm[2]) : undefined, den: mm[3] ? soChuan(mm[3]) : undefined });
      } else if (l === 'chieu') m.chieu.push(...con);
      else {
        const ds = [...d.matchAll(RE_DIEM)];
        if (!ds.length) m.loi.push(`${vt}: không hiểu lệnh "${lenh}"`);
        for (const x of ds) { if (!m.diem[x[1]]) m.thu_tu.push(x[1]); m.diem[x[1]] = { x: soChuan(x[2]), y: soChuan(x[3]) }; }
      }
    } catch (e) { m.loi.push(`${vt}: ${(e as Error).message}`); }
  });
  const thieu = new Set<string>();
  const can = (n: string) => { if (!m.diem[n]) thieu.add(n); };
  [...m.doan, ...m.dut, ...m.thang, ...m.tia].forEach(([a, b]) => { can(a); can(b); });
  m.tron.forEach((c) => { can(c.tam); if (c.qua) can(c.qua); }); [...m.vuong, ...m.goc].forEach((g) => g.forEach(can)); m.chieu.forEach(can);
  if (thieu.size) m.loi.push(`Chưa khai báo tọa độ: ${[...thieu].join(', ')}`);
  return m;
}

/** Đổi tọa độ 1 điểm trong mã (sau khi kéo điểm) – giữ nguyên các dòng khác. */
export function doiDiemTrongMa(ma: string, ten: string, p: Diem): string {
  const f = (v: number) => String(Math.round(v * 10) / 10);
  const re = new RegExp(`(^|[^A-Za-z'])${ten.replace(/'/g, "\\'")}\\(\\s*-?\\d+(?:[.,]\\d+)?\\s*[,;]\\s*-?\\d+(?:[.,]\\d+)?\\s*\\)`, 'm');
  return re.test(ma) ? ma.replace(re, `$1${ten}(${f(p.x)},${f(p.y)})`) : `${ma.trimEnd()}\n${ten}(${f(p.x)},${f(p.y)})`;
}

// ---------- Hình học ----------
const tru = (a: Diem, b: Diem) => ({ x: a.x - b.x, y: a.y - b.y });
const dai = (v: Diem) => Math.hypot(v.x, v.y) || 1;
const donVi = (v: Diem) => { const l = dai(v); return { x: v.x / l, y: v.y / l }; };
const banKinh = (m: MoHinh, c: MoHinh['tron'][number]) => c.r ?? (c.qua && m.diem[c.qua] && m.diem[c.tam] ? dai(tru(m.diem[c.qua], m.diem[c.tam])) : 1);

export interface KhungVe { minX: number; maxX: number; minY: number; maxY: number; ty: number; rong: number; cao: number; le: number }

/** Khung vẽ: bao hết điểm, đường tròn, trục; tỉ lệ 1:1; rộng tối đa `rong` px. */
export function tinhKhung(m: MoHinh, rong = 420): KhungVe {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const mo = (x: number, y: number) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
  for (const p of Object.values(m.diem)) mo(p.x, p.y);
  for (const c of m.tron) { const o = m.diem[c.tam]; if (!o) continue; const r = banKinh(m, c); mo(o.x - r, o.y - r); mo(o.x + r, o.y + r); }
  if (m.truc) { mo(m.truc.x0, m.truc.y0); mo(m.truc.x1, m.truc.y1); }
  if (!Number.isFinite(minX)) { minX = 0; maxX = 4; minY = 0; maxY = 3; }
  const w = Math.max(maxX - minX, 1), h = Math.max(maxY - minY, 1);
  const le = 26; const ty = Math.min((rong - 2 * le) / w, 360 / h, 70);
  return { minX, maxX, minY, maxY, ty, rong: Math.round(w * ty + 2 * le), cao: Math.round(h * ty + 2 * le), le };
}

const thoat = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function nhanSvg(ten: string) {
  const m = ten.match(/^([A-Z][a-z]?)('*)(\d?)$/);
  if (!m) return thoat(ten);
  return `${m[1]}${m[2]}${m[3] ? `<tspan baseline-shift="sub" font-size="11">${m[3]}</tspan>` : ''}`;
}

/** SVG hoàn chỉnh (nền trắng, nét đen) – dùng để xem, xuất SVG và đổi sang PNG gắn vào đề. */
export function veSvg(m: MoHinh, k: KhungVe = tinhKhung(m)): string {
  const X = (x: number) => +(k.le + (x - k.minX) * k.ty).toFixed(2), Y = (y: number) => +(k.cao - k.le - (y - k.minY) * k.ty).toFixed(2);
  const o: string[] = [];
  const netW = (w: number, them = '') => `stroke="#111" stroke-width="${w}" fill="none" stroke-linecap="round"${them}`;
  const net = netW(1.6);
  if (m.truc) {
    const t = m.truc;
    if (m.luoi) for (let x = Math.ceil(t.x0); x <= t.x1; x++) o.push(`<line x1="${X(x)}" y1="${Y(t.y0)}" x2="${X(x)}" y2="${Y(t.y1)}" stroke="#DDE3EE" stroke-width="1"/>`);
    if (m.luoi) for (let y = Math.ceil(t.y0); y <= t.y1; y++) o.push(`<line x1="${X(t.x0)}" y1="${Y(y)}" x2="${X(t.x1)}" y2="${Y(y)}" stroke="#DDE3EE" stroke-width="1"/>`);
    const muiten = (x1: number, y1: number, x2: number, y2: number) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="1.2" marker-end="url(#mt)"/>`);
    if (t.y0 <= 0 && t.y1 >= 0) muiten(X(t.x0), Y(0), X(t.x1) + 10, Y(0));
    if (t.x0 <= 0 && t.x1 >= 0) muiten(X(0), Y(t.y0), X(0), Y(t.y1) - 10);
    o.push(`<text x="${X(t.x1) + 6}" y="${Y(0) + 16}" font-style="italic">x</text><text x="${X(0) - 14}" y="${Y(t.y1) - 4}" font-style="italic">y</text><text x="${X(0) - 14}" y="${Y(0) + 16}" font-style="italic">O</text>`);
    for (let x = Math.ceil(t.x0); x <= t.x1; x++) if (x) o.push(`<line x1="${X(x)}" y1="${Y(0) - 3}" x2="${X(x)}" y2="${Y(0) + 3}" stroke="#111"/><text x="${X(x)}" y="${Y(0) + 16}" text-anchor="middle" font-size="12">${x < 0 ? '−' + -x : x}</text>`);
    for (let y = Math.ceil(t.y0); y <= t.y1; y++) if (y) o.push(`<line x1="${X(0) - 3}" y1="${Y(y)}" x2="${X(0) + 3}" y2="${Y(y)}" stroke="#111"/><text x="${X(0) - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="12">${y < 0 ? '−' + -y : y}</text>`);
    for (const h of m.ham) {
      const a = Math.max(h.tu ?? t.x0, t.x0), b = Math.min(h.den ?? t.x1, t.x1); const pts: string[] = []; let dt: string[] = [];
      for (let i = 0; i <= 240; i++) {
        const x = a + ((b - a) * i) / 240; const y = h.f(x);
        if (!Number.isFinite(y) || y < t.y0 - 0.5 || y > t.y1 + 0.5) { if (dt.length > 1) pts.push(dt.join(' ')); dt = []; continue; }
        dt.push(`${X(x)},${Y(y)}`);
      }
      if (dt.length > 1) pts.push(dt.join(' '));
      for (const p of pts) o.push(`<polyline points="${p}" ${netW(1.8)}/>`);
    }
    for (const n of m.chieu) { const p = m.diem[n]; if (!p) continue; o.push(`<path d="M${X(p.x)} ${Y(p.y)} V${Y(0)} M${X(p.x)} ${Y(p.y)} H${X(0)}" stroke="#111" stroke-width="1" stroke-dasharray="4 3" fill="none"/>`); }
  }
  const P = (n: string) => m.diem[n];
  for (const c of m.tron) { const t = P(c.tam); if (t) o.push(`<circle cx="${X(t.x)}" cy="${Y(t.y)}" r="${(banKinh(m, c) * k.ty).toFixed(2)}" ${net}/>`); }
  const keoDai = (a: Diem, b: Diem, haiPhia: boolean) => {
    const u = donVi(tru(b, a)); const L = Math.max(k.maxX - k.minX, k.maxY - k.minY) * 0.18 + 0.6;
    const s = haiPhia ? { x: a.x - u.x * L, y: a.y - u.y * L } : a; const e = { x: b.x + u.x * L, y: b.y + u.y * L };
    return `<line x1="${X(s.x)}" y1="${Y(s.y)}" x2="${X(e.x)}" y2="${Y(e.y)}" ${net}/>`;
  };
  for (const [a, b] of m.thang) if (P(a) && P(b)) o.push(keoDai(P(a), P(b), true));
  for (const [a, b] of m.tia) if (P(a) && P(b)) o.push(keoDai(P(a), P(b), false));
  for (const [a, b] of m.doan) if (P(a) && P(b)) o.push(`<line x1="${X(P(a).x)}" y1="${Y(P(a).y)}" x2="${X(P(b).x)}" y2="${Y(P(b).y)}" ${net}/>`);
  for (const [a, b] of m.dut) if (P(a) && P(b)) o.push(`<line x1="${X(P(a).x)}" y1="${Y(P(a).y)}" x2="${X(P(b).x)}" y2="${Y(P(b).y)}" ${netW(1.3, ' stroke-dasharray="5 4"')}/>`);
  for (const [a, h, b] of m.vuong) {
    if (!P(a) || !P(h) || !P(b)) continue; const s = 9 / k.ty; const u = donVi(tru(P(a), P(h))), v = donVi(tru(P(b), P(h)));
    const p1 = { x: P(h).x + u.x * s, y: P(h).y + u.y * s }, p2 = { x: p1.x + v.x * s, y: p1.y + v.y * s }, p3 = { x: P(h).x + v.x * s, y: P(h).y + v.y * s };
    o.push(`<polyline points="${X(p1.x)},${Y(p1.y)} ${X(p2.x)},${Y(p2.y)} ${X(p3.x)},${Y(p3.y)}" stroke="#111" stroke-width="1.1" fill="none"/>`);
  }
  for (const [a, b, c] of m.goc) {
    if (!P(a) || !P(b) || !P(c)) continue; const r = 15; const u = donVi(tru(P(a), P(b))), v = donVi(tru(P(c), P(b)));
    const s = { x: X(P(b).x) + u.x * r, y: Y(P(b).y) - u.y * r }, e = { x: X(P(b).x) + v.x * r, y: Y(P(b).y) - v.y * r };
    const cheo = u.x * v.y - u.y * v.x; o.push(`<path d="M${s.x.toFixed(2)} ${s.y.toFixed(2)} A${r} ${r} 0 0 ${cheo > 0 ? 0 : 1} ${e.x.toFixed(2)} ${e.y.toFixed(2)}" stroke="#111" stroke-width="1.1" fill="none"/>`);
  }
  // Nhãn: tự đặt ra xa trọng tâm hình (hoặc theo lệnh "nhan")
  const ds = m.thu_tu.filter((n) => !m.an.has(n));
  const tt = ds.length ? { x: ds.reduce((a, n) => a + m.diem[n].x, 0) / ds.length, y: ds.reduce((a, n) => a + m.diem[n].y, 0) / ds.length } : { x: 0, y: 0 };
  for (const n of ds) {
    const p = m.diem[n]; if (m.truc && n === 'O' && p.x === 0 && p.y === 0) continue;
    o.push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="2.4" fill="#111"/>`);
    const huong = m.nhan[n]; let dx: number, dy: number;
    if (huong) { dx = huong === 'trai' ? -1 : huong === 'phai' ? 1 : 0; dy = huong === 'tren' ? 1 : huong === 'duoi' ? -1 : 0; }
    else { const u = donVi(tru(p, tt)); dx = u.x; dy = u.y; if (Math.hypot(p.x - tt.x, p.y - tt.y) < 1e-6) { dx = 0.7; dy = 0.7; } }
    o.push(`<text x="${(X(p.x) + dx * 13).toFixed(1)}" y="${(Y(p.y) - dy * 13 + 5).toFixed(1)}" text-anchor="middle" font-style="italic">${nhanSvg(n)}</text>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${k.rong + (m.truc ? 14 : 0)}" height="${k.cao}" viewBox="0 0 ${k.rong + (m.truc ? 14 : 0)} ${k.cao}" font-family="'Times New Roman',serif" font-size="16" fill="#111">`
    + '<defs><marker id="mt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#111"/></marker></defs>'
    + `<rect width="100%" height="100%" fill="#fff"/>${o.join('')}</svg>`;
}

/** TikZ tương đương (cho kho LaTeX / in đề). */
export function sangTikz(m: MoHinh): string {
  const f = (v: number) => String(Math.round(v * 100) / 100);
  const ten = (n: string) => n.replace(/'/g, 'p');
  const L: string[] = ['\\begin{tikzpicture}[scale=0.8, line cap=round, line join=round, >=stealth]'];
  for (const n of m.thu_tu) L.push(`  \\coordinate (${ten(n)}) at (${f(m.diem[n].x)},${f(m.diem[n].y)});`);
  if (m.truc) {
    const t = m.truc;
    if (m.luoi) L.push(`  \\draw[gray!30] (${f(t.x0)},${f(t.y0)}) grid (${f(t.x1)},${f(t.y1)});`);
    L.push(`  \\draw[->] (${f(t.x0)},0) -- (${f(t.x1 + 0.4)},0) node[below] {$x$};`, `  \\draw[->] (0,${f(t.y0)}) -- (0,${f(t.y1 + 0.4)}) node[left] {$y$};`, '  \\node[below left] at (0,0) {$O$};');
    for (const h of m.ham) {
      const ex = h.nguon.replace(/\s+/g, '').replace(/(\d)(x|\()/g, '$1*$2').replace(/\)(x|\(|\d)/g, ')*$1').replace(/x/g, '(\\x)');
      L.push(`  \\draw[thick, smooth, samples=120, domain=${f(Math.max(h.tu ?? t.x0, t.x0))}:${f(Math.min(h.den ?? t.x1, t.x1))}] plot (\\x,{${ex}});`);
    }
    for (const n of m.chieu) L.push(`  \\draw[dashed] (${ten(n)}) -- (${ten(n)} |- 0,0) (${ten(n)}) -- (0,0 |- ${ten(n)});`);
  }
  for (const c of m.tron) L.push(`  \\draw (${ten(c.tam)}) circle (${f(banKinh(m, c))});`);
  for (const [a, b] of m.doan) L.push(`  \\draw (${ten(a)}) -- (${ten(b)});`);
  for (const [a, b] of m.dut) L.push(`  \\draw[dashed] (${ten(a)}) -- (${ten(b)});`);
  for (const [a, b] of m.thang) L.push(`  \\draw[shorten <=-1cm, shorten >=-1cm] (${ten(a)}) -- (${ten(b)});`);
  for (const [a, b] of m.tia) L.push(`  \\draw[shorten >=-1.2cm] (${ten(a)}) -- (${ten(b)});`);
  for (const [a, h, b] of m.vuong) L.push(`  \\draw ($(${ten(h)})!0.25cm!(${ten(a)})$) -- ($($(${ten(h)})!0.25cm!(${ten(a)})$)!1!90:(${ten(h)})$) -- ($(${ten(h)})!0.25cm!(${ten(b)})$);`);
  for (const [a, b, c] of m.goc) L.push(`  \\pic[draw, angle radius=0.45cm] {angle=${ten(a)}--${ten(b)}--${ten(c)}};`);
  const ds = m.thu_tu.filter((n) => !m.an.has(n));
  for (const n of ds) {
    if (m.truc && n === 'O') continue;
    const h = m.nhan[n] ?? 'above'; const pos = ({ tren: 'above', duoi: 'below', trai: 'left', phai: 'right' } as Record<string, string>)[h] ?? 'above';
    L.push(`  \\fill (${ten(n)}) circle (1.2pt) node[${pos}] {$${n.replace(/(\d)$/, '_$1')}$};`);
  }
  L.push('\\end{tikzpicture}');
  return `% Cần: \\usetikzlibrary{calc,angles}\n${L.join('\n')}`;
}

export const MA_MAU_HINH = `# Tam giác ABC nội tiếp (O), AB là đường kính, CH ⊥ AB
O(0,0) A(-3,0) B(3,0) C(-1.8,2.4) H(-1.8,0)
tron O A
doan AB BC CA
dut CH
vuong CHB
vuong ACB
nhan O duoi`;
export const MA_MAU_DO_THI = `truc -4 4 -1 8
ham y = x^2/2
ham y = x + 4 [-4,4]
A(-2,2) B(4,8)
chieu A`;
