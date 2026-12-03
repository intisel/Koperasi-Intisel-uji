/* Mode gelap: saklar di menu Profil (anggota dan pengurus). Pilihan disimpan di HP ini (localStorage 'tema_gelap').
   Cara kerja: tema sungguhan. Warna di CSS dan gaya inline memakai variabel var(--kb-xxxxxx,#xxxxxx) (kb = latar, kf = teks, kd = garis);
   nilai gelapnya ada di assets/css/tema-gelap.css (dibangkitkan oleh tema-gen.py) dan berlaku bila <html data-tema="gelap">.
   Foto tidak disentuh sama sekali. Aturan khusus gelap lainnya ada di bawah. */
const TEMA_KEY = 'tema_gelap';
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
  st.textContent =
    '.tema-baris{display:flex;align-items:center;gap:12px;padding:6px 0}.tema-baris .pfbd{flex:1;min-width:0}.tema-ket{font-size:12px;color:var(--kf-5a7aa0,#5a7aa0);line-height:1.35;margin-top:2px}'
    + '.tema-sw{flex:none;position:relative;width:54px;height:30px;border-radius:15px;border:none;background:#b9c6d8;cursor:pointer;padding:0;transition:background .2s}'
    + '.tema-sw i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .2s}'
    + '.tema-sw[aria-checked=true]{background:#134e8a}.tema-sw[aria-checked=true] i{transform:translateX(24px)}'
    + '@media screen{html[data-tema=gelap]{'
    + '--tg-isian:#202c3f;--tg-teks:#e6eefa;--tg-garis:#34455e}'
    + 'html[data-tema=gelap] :is(input,select,textarea){background:var(--tg-isian);color:var(--tg-teks);border-color:var(--tg-garis)}'
    + 'html[data-tema=gelap] ::placeholder{color:#7f93ad;opacity:1}'
    + 'html[data-tema=gelap] #landing{--nm-bg:#0f1722;--nm-hi:#222f42;--nm-lo:#070b12;--nm-ink:#e6eefa;--nm-mut:#9fb1c9;--nm-blue:#6ea8ff}'
    + 'html[data-tema=gelap] :is(.nm-card,#landing .card){border-color:rgba(255,255,255,.07)}'
    + 'html[data-tema=gelap] .nm-small{box-shadow:3px 3px 8px rgba(0,0,0,.45),-2px -2px 6px rgba(255,255,255,.04)}'
    + 'html[data-tema=gelap] .jbnm{color:color-mix(in srgb,var(--jw) 40%,#fff)!important}' // warna jabatan terlalu gelap untuk teks di latar gelap: dicampur putih, rona tetap
    + 'html[data-tema=gelap] :is(.npop,.kartu-modal,.infomodal,.dlg-bg,#jbProfil){background:rgba(0,0,0,.7)}'
    + '}';
  document.head.appendChild(st);
  temaTerapkan();
  document.addEventListener('DOMContentLoaded', temaTerapkan);
})();
