/* Mode gelap: saklar di menu Profil (anggota dan pengurus). Pilihan disimpan di HP ini (localStorage 'tema_gelap').
   Cara kerja: seluruh halaman dibalik warnanya (invert + hue-rotate 180°) sehingga semua layar, termasuk yang dibuat lewat JS,
   ikut gelap tanpa menulis ulang CSS. Foto, header, tombol berwarna, dan animasi memuat dibalik sekali lagi agar tampil seperti aslinya. */
const TEMA_KEY = 'tema_gelap', TEMA_FLIP = 'invert(1) hue-rotate(180deg)';
function temaGelap(){ try{ return localStorage.getItem(TEMA_KEY) === '1'; }catch(e){ return false; } }
function temaTerapkan(){
  const g = temaGelap();
  document.documentElement.dataset.tema = g ? 'gelap' : 'terang';
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', g ? '#0b1e33' : '#134e8a');
  document.querySelectorAll('.tema-sw').forEach(b => b.setAttribute('aria-checked', g ? 'true' : 'false'));
}
function temaUbah(){
  try{ localStorage.setItem(TEMA_KEY, temaGelap() ? '0' : '1'); }catch(e){}
  temaTerapkan();
}
function temaKartu(){ // kartu 'Tampilan' di menu Profil
  return '<div class="pfcard"><div class="pfjudul">Tampilan</div><div class="tema-baris"><span class="pfic">🌙</span><div class="pfbd"><div class="pflb">Mode gelap</div><div class="tema-ket">Warna layar lebih gelap, nyaman di tempat redup.</div></div>'
    + '<button type="button" class="tema-sw" role="switch" aria-label="Mode gelap" aria-checked="' + (temaGelap() ? 'true' : 'false') + '" onclick="temaUbah()"><i></i></button></div></div>';
}
(function(){
  const st = document.createElement('style'); st.id = 'temaCss';
  // Daftar elemen yang warnanya harus 'dibalik sekali lagi' agar tampil asli: foto (img, video, canvas, latar bergambar), header, tombol berwarna, ilustrasi.
  // Hanya elemen terluar yang dibalik: yang berada di dalam elemen daftar ini ikut kembali normal bersama induknya (kalau dibalik lagi, hasilnya negatif).
  const L = '.header,.btn,.pfhead,.jbhead,.hero,.slideshow,.av,.nm-avatar,.tema-sw,img,video,canvas,[style*="url("],#muatLayar svg';
  const BALIK = 'html[data-tema=gelap] :is(' + L + '):not(:is(' + L + ') *)';
  st.textContent =
    '.tema-baris{display:flex;align-items:center;gap:12px;padding:6px 0}.tema-baris .pfbd{flex:1;min-width:0}.tema-ket{font-size:12px;color:#5a7aa0;line-height:1.35;margin-top:2px}'
    + '.tema-sw{flex:none;position:relative;width:54px;height:30px;border-radius:15px;border:none;background:#b9c6d8;cursor:pointer;padding:0;transition:background .2s}'
    + '.tema-sw i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .2s}'
    + '.tema-sw[aria-checked=true]{background:#134e8a}.tema-sw[aria-checked=true] i{transform:translateX(24px)}'
    + 'html[data-tema=gelap]{filter:' + TEMA_FLIP + ';background:#e2eaf5}html[data-tema=gelap] body{background:#e2eaf5}'
    + 'html[data-tema=gelap] :is(.card,.pfcard,.jbkartu,.npopbox,.kbpHit){background:#d5deed}html[data-tema=gelap] :is(input,select,textarea){background:#c5d1e5}' // warna 'pra-balik': setelah dibalik menjadi abu kebiruan gelap (#0f1722 halaman, #1a2332 kartu, #243044 isian), bukan hitam pekat
    + BALIK + '{filter:' + TEMA_FLIP + '}'
    + 'html[data-tema=gelap] :is(.npop,.kartu-modal,.infomodal,.dlg-bg,#jbProfil,#pkLihatDlg){background:rgba(255,255,255,.6)!important}' // latar bayangan gelap ikut terbalik: dibuat putih agar hasilnya gelap
    + '@media print{html[data-tema=gelap],html[data-tema=gelap] *{filter:none!important}}';
  document.head.appendChild(st);
  temaTerapkan();
  document.addEventListener('DOMContentLoaded', temaTerapkan);
})();
