// Pengganti Google Form: kirim pengajuan ke Apps Script + tampilkan status
const API_URL = 'https://script.google.com/macros/s/AKfycbwuBNxy2l1jlKwTyANiqEr9F0nyee2aQl_fDFOpFXCWlRAwWyggO4Dj0ojI0T-IGmD3/exec';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function togglePernah(){ $('tglLunasWrap').style.display = $('pernahPinjam').value === 'Ya' ? 'block' : 'none'; }

/* ===== FORMAT & VALIDASI INPUT ===== */
const onlyDigits = s => String(s || '').replace(/\D/g, '');
const hpDigits = v => onlyDigits(String(v || '').replace(/^\s*\+?62/, '')).replace(/^0+/, '');
function fmtHp(raw){            // +62 897-1521-2487
  const d = hpDigits(raw).slice(0, 12);
  if(!d) return '';
  const g = [d.slice(0, 3)];
  for(let i = 3; i < d.length; i += 4) g.push(d.slice(i, i + 4));
  return '+62 ' + g.join('-');
}
function fmtMoney(raw){         // 2.500.000
  const d = onlyDigits(raw).replace(/^0+(?=\d)/, '');
  return d.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
const moneyVal = id => parseInt(onlyDigits($(id).value) || '0', 10);

function validate(el){
  const v = el.value.trim(), t = el.dataset.fmt;
  if(!v) return el.dataset.opt ? '' : 'Wajib diisi';
  if(t === 'hp')     return /^8\d{8,11}$/.test(hpDigits(v)) ? '' : 'Nomor HP tidak valid. Contoh: +62 897-1521-2487';
  if(t === 'email')  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Format email tidak valid. Contoh: nama@gmail.com';
  if(t === 'digits') return /^\d{8,16}$/.test(v) ? '' : 'Nomor rekening hanya angka (8-16 digit)';
  return '';
}
function showErr(el, msg){
  let e = el.nextElementSibling;
  if(!e || !e.classList.contains('ferr')){
    e = document.createElement('div'); e.className = 'ferr small'; e.style.color = '#c0392b'; el.after(e);
  }
  e.textContent = msg; el.style.borderColor = msg ? '#c0392b' : '';
}
function initFmt(){
  document.querySelectorAll('[data-fmt]').forEach(el => {
    const t = el.dataset.fmt;
    el.addEventListener('input', () => {
      if(t === 'hp') el.value = fmtHp(el.value);
      else if(t === 'money') el.value = fmtMoney(el.value);
      else if(t === 'digits') el.value = onlyDigits(el.value).slice(0, 16);
      if(el.dataset.touched) showErr(el, validate(el));
    });
    el.addEventListener('blur', () => { el.dataset.touched = '1'; showErr(el, validate(el)); });
  });
}
document.addEventListener('DOMContentLoaded', () => { initFmt(); });

function validasiForm(box){ // validasi semua kolom berformat di dalam satu formulir
  let first = null;
  box.querySelectorAll('[data-fmt]').forEach(el => {
    const m = validate(el); el.dataset.touched = '1'; showErr(el, m);
    if(m && !first) first = el;
  });
  if(first){ first.scrollIntoView({behavior:'smooth', block:'center'}); first.focus(); alert('Periksa kolom yang berwarna merah.'); return false; }
  return true;
}
async function kirimPengajuan(){
  if(!anggotaAktif){ alert('Cek NIK dulu'); return; }
  if(API_URL.startsWith('GANTI')){ alert('API_URL belum diisi'); return; }
  // validasi semua kolom berformat
  const mb = blokir('KOPERASI'); if(mb){ alert(mb); return; }
  if(!validasiForm($('formPinjam'))) return;
  const g = id => $(id).value.trim();
  const d = {
    a:'ajukan', jenis:'KOPERASI', nik:anggotaAktif.nik, atoken:anggotaAktif.atoken, nominal:g('nomRange'), tenor:g('tenor'),
    alasan:g('tujuan'), alamat:g('alamat'), hp:g('hp'), email:g('email'), rek:onlyDigits(g('rek')), gajiUnder:g('gajiUnder'),
    infaq:moneyVal('infaq'), pernahPinjam:g('pernahPinjam'), tglLunas:g('tglLunas'),
    jmlDitahan:g('jmlDitahan'), gajiDitahan:g('gajiDitahan')||(g('jmlDitahan')==='0'?'Tidak ada':''),
    gaji1:moneyVal('gaji1'), gaji2:moneyVal('gaji2'), gaji3:moneyVal('gaji3'),
    namaDarurat:g('namaDarurat'), hpDarurat:g('hpDarurat'), hubungan:g('hubungan')
  };
  if(!$('setuju').checked){ alert('Centang pernyataan persetujuan dulu'); return; }
  const rc = rcAmbil(); if(!rc) return;
  kuotaBulanPilih.KOPERASI = rc.bulanBudget;
  const nomKuota = await kuotaPastikan('KOPERASI', parseInt(d.nominal, 10), (sisa, terapkan) => { let n = Math.floor(sisa / 100000) * 100000; if(n < 500000) return 0; if(terapkan){ $('nomRange').value = n; updateNominal(); } return n; });
  if(!nomKuota) return;
  d.nominal = String(nomKuota); Object.assign(d, rc); d.bulanBudget = kuotaBulanPilih.KOPERASI || rc.bulanBudget;
  const lok = await lokasiMinta(); // lokasi WAJIB untuk pengajuan
  if(!lok || lok.err){ alert('Lokasi wajib dibagikan untuk mengirim pengajuan.\n\n' + (lok && lok.err === 'ditolak' ? 'Izin lokasi ditolak. Buka pengaturan browser/HP, izinkan lokasi untuk situs ini, lalu coba lagi.' : 'Lokasi tidak dapat dibaca. Aktifkan GPS / layanan lokasi di HP, lalu coba lagi.')); return; }
  const png = await ttdMinta({nama:anggotaAktif.nama, jenis:'KOPERASI', nominal:parseInt(d.nominal, 10), tenor:parseInt(d.tenor, 10), infaq:d.infaq});
  if(!png) return; // dibatalkan
  d.ttd = png; d.setuju = true; d.lok = lok;
  const btn = $('btnKirim'); btn.disabled = true; btn.innerText = 'Mengirim...';
  let sukses = false, pesan = '';
  try{
    const r = await (await fetch(API_URL, {method:'POST', body:JSON.stringify(d)})).json();
    if(r.ok){ sukses = true; pesan = '✅ Pengajuan terkirim. No: ' + r.id; await muatData(); }
    else pesan = '❌ ' + r.msg;
  }catch(e){ pesan = 'Gagal terhubung ke server. Coba lagi.'; }
  ttdTutup(sukses ? 'anggota-approval' : null);
  alert(pesan);
  btn.innerText = 'Kirim Pengajuan'; if(typeof terapkanBlokir === 'function') terapkanBlokir(); else btn.disabled = false;
}



// Isi otomatis data kontak dari pengajuan sebelumnya (tersimpan di tab Anggota). Anggota tetap bisa mengubahnya.
const PROFIL_ID = { hp:['hp','kbHp'], email:['email','kbEmail'], rek:['rek','kbRek'], alamat:['alamat','kbAlamat'],
  namaDarurat:['namaDarurat','kbNamaD'], hpDarurat:['hpDarurat','kbHpD'], hubungan:['hubungan','kbHub'] };
function prefillProfil(p){
  let terisi = 0;
  Object.keys(PROFIL_ID).forEach(k => {
    const val = String((p || {})[k] || '').trim(); if(!val) return;
    PROFIL_ID[k].forEach(id => {
      const el = $(id); if(!el) return;
      el.value = val; terisi++;
      el.dispatchEvent(new Event('input', {bubbles:true})); // jalankan pemformat (HP, angka)
    });
  });
  const hasil = $('hasilCek');
  if(terisi && hasil) hasil.insertAdjacentHTML('beforeend', '<div class="small" style="margin-top:6px;color:var(--kf-2e7d32,#2e7d32)">✔ Data kontak Anda terisi otomatis dari pengajuan sebelumnya. Periksa dan ubah bila ada perubahan.</div>');
}
