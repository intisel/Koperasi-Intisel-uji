var pkBisaVerif = false;
// Dashboard Pengurus & Pimpinan: login (kode email / password), keputusan, angsuran & pelunasan, riwayat
let pkToken = sessionStorage.getItem('pk_token') || '', pkEmailAktif = '', pkBisaCatat = false, pkHariIni = '';
const pkRp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const pkIc = v => v === 'Y' ? '✅' : v === 'N' ? '❌' : '⏳';
const pkTgl = s => s ? String(s).split('-').reverse().join('/') : '-';
const pkLabel = {REVIEW_PENGURUS:'⏳ Direview Pengurus', MENUNGGU_PIMPINAN:'⏳ Menunggu Pimpinan', MENUNGGU_PENCAIRAN:'💸 Menunggu Pencairan', DISETUJUI:'✅ Disetujui (berjalan)', LUNAS:'🎉 Lunas', DITOLAK:'❌ Ditolak'};
const pkBadge = j => j === 'KASBON' ? '<span class="badge" style="background:var(--kb-fff3cd,#fff3cd);color:var(--kf-8a6100,#8a6100)">KASBON</span> ' : '';
/* SUPER ADMIN: sesi SA bertindak sebagai salah satu peran (Pimpinan bawaan). "sbg" dikirim di tiap permintaan; server yang memutuskan (hanya sesi SA yang diindahkan). */
let pkSa = sessionStorage.getItem('pk_sa') === '1', pkSbg = sessionStorage.getItem('pk_sbg') || 'PIM';
const PK_SBG = {PIM:'Pimpinan', P1:'Penasehat', P2:'Ketua', P3:'Bendahara'};
function pkSaHapus(){ pkSa = false; pkSbg = 'PIM'; try{ sessionStorage.removeItem('pk_sa'); sessionStorage.removeItem('pk_sbg'); }catch(e){} }
const pkApi = async body => { if(pkSa && pkToken && !body.sbg) body = Object.assign({sbg: pkSbg}, body); return (await fetch(API_URL, {method:'POST', body:JSON.stringify(body)})).json(); };
function pkSbgTampil(r){ // pilihan "Bertindak sebagai" di dasbor (hanya Super Admin)
  const b = $('pkSbgBar'); if(!b) return; b.classList.toggle('hidden', !(r && r.sa !== undefined && pkSa)); if(!pkSa) return;
  const sel = $('pkSbgSel'); if(sel) sel.value = pkSbg;
}
function pkSbgGanti(v){
  if(!PK_SBG[v]) return; pkSbg = v; try{ sessionStorage.setItem('pk_sbg', v); }catch(e){}
  if(currentRoute !== 'pengurus-dashboard') goReplace('pengurus-dashboard'); else pkMuat();
}
const pkPesan = (m, err, el) => { $(el || 'pkPesan').innerHTML = m ? `<div class="${err ? 'err' : 'ok'}">${esc(m)}</div>` : ''; };
const pkEmailVal = () => $('pkEmail').value.trim().toLowerCase();
const pkEmailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const pkPwErr = p => p.length < 8 ? 'Password minimal 8 karakter.' : (!/[A-Za-z]/.test(p) || !/\d/.test(p)) ? 'Password harus berisi huruf dan angka.' : '';
function pkLihat(ids, on){ ids.forEach(i => $(i).type = on ? 'text' : 'password'); }

// dipanggil router: 'pengurus' = layar login (sesi lama dibersihkan), 'pengurus-dashboard' = dasbor
function pengurusRender(name){
  if(name === 'pengurus'){
    if(pkToken) pkApi({a:'keluar', token:pkToken}).catch(() => {});
    pkToken = ''; sessionStorage.removeItem('pk_token'); pkSaHapus();
    $('pkLogin').classList.remove('hidden'); $('pkDash').classList.add('hidden'); pkTab('pw');
  } else {
    $('pkLogin').classList.add('hidden'); $('pkDash').classList.remove('hidden');
    const v = PK_VIEW[name] || 'pkvMenu';
    document.querySelectorAll('#pkDash .pkv').forEach(e => e.classList.toggle('hidden', e.id !== v));
    if(name === 'pengurus-g3'){ pkMuat(); lpTab('D'); }
    else if(name === 'pengurus-anggota'){ agTab('D'); agMuat(); ubMuat(true); }
    else if(name === 'pengurus-info') infoMuat();
    else if(name === 'pengurus-perangkat') plMuat();
    else if(name === 'pengurus-budget') bdMuat();
    else if(name === 'pengurus-kas') kasInit();
    else if(name === 'pengurus-kbp') kbpMuat();
    else if(name === 'pengurus-selesai') skMuat();
    else if(name === 'pengurus-dispensasi') dsMuat();
    else pkMuat();
  }
}
const PK_VIEW = {'pengurus-dashboard':'pkvMenu', 'pengurus-validasi':'pkvValidasi', 'pengurus-cair':'pkvCair', 'pengurus-berjalan':'pkvBerjalan', 'pengurus-anggota':'pkvAnggota', 'pengurus-info':'pkvInfo', 'pengurus-perangkat':'pkvPL',  'pengurus-budget':'pkvBudget', 'pengurus-kas':'pkvKas', 'pengurus-kbp':'pkvKbp', 'pengurus-selesai':'pkvSelesai', 'pengurus-dispensasi':'pkvDispensasi', 'pengurus-g1':'pkvG1', 'pengurus-g2':'pkvG2', 'pengurus-g3':'pkvG3', 'pengurus-g4':'pkvG4'};
function pkTab(t){
  $('pkBoxKode').classList.toggle('hidden', t !== 'kode'); $('pkBoxPw').classList.toggle('hidden', t !== 'pw'); $('pkBoxAtur').classList.toggle('hidden', t !== 'atur');
  $('pkTabKode').classList.toggle('on', t === 'kode'); $('pkTabPw').classList.toggle('on', t === 'pw');
  pkPesan('');
}
function pkMasuk(r){ // sesi berhasil dibuat
  pkToken = r.token; sessionStorage.setItem('pk_token', pkToken);
  pkSa = r.jabatan === 'Super Admin'; pkSbg = 'PIM'; try{ sessionStorage.setItem('pk_sa', pkSa ? '1' : '0'); sessionStorage.setItem('pk_sbg', pkSbg); }catch(e){}
  ['pkKode','pkPw','pkAturKode','pkBaru','pkBaru2'].forEach(i => $(i).value = ''); $('pkKodeWrap').classList.add('hidden');
  goReplace('pengurus-dashboard'); // ganti layar login di riwayat: tombol back dari dasbor langsung ke halaman depan
}
function pkSesiHapus(){ // dipanggil saat berpindah ke Anggota: sesi pengurus dihapus
  if(pkToken){ pkApi({a:'keluar', token:pkToken}).catch(() => {}); }
  pkToken = ''; sessionStorage.removeItem('pk_token'); pkSaHapus();
}
function pengurusBuka(){ // tombol Pengurus di halaman depan: sesi aktif -> langsung ke dasbor; sesi anggota dihapus
  if(typeof anggotaSesiHapus === 'function') anggotaSesiHapus();
  if(pkToken) go('pengurus-dashboard');
  else{ go('pengurus'); if(typeof bioPkBaca === 'function' && bioPkBaca() && bioDidukung()) bioPkMasuk(); } // sidik jari pengurus aktif: langsung minta sidik jari (gagal -> tetap di layar login)
}

/* --- login kode email --- */
async function pkMinta(){
  const email = pkEmailVal();
  if(!pkEmailOk(email)){ pkPesan('Format email tidak valid.', true); return; }
  const b = $('pkBtnMinta'); b.disabled = true; b.innerText = 'Mengirim...';
  try{
    const r = await pkApi({a:'otp_req', email});
    pkPesan(r.msg, !r.ok);
    if(r.ok){ pkEmailAktif = email; $('pkKodeWrap').classList.remove('hidden'); $('pkKode').focus(); }
  }catch(e){ pkPesan('Gagal terhubung ke server.', true); }
  b.disabled = false; b.innerText = 'Kirim Kode';
}
async function pkVerifikasi(){
  const kode = $('pkKode').value.replace(/\D/g, '');
  if(kode.length !== 6){ pkPesan('Masukkan 6 angka kode.', true); return; }
  const b = $('pkBtnVer'); b.disabled = true; b.innerText = 'Memeriksa...';
  try{
    const r = await pkApi({a:'otp_ver', email:pkEmailAktif || pkEmailVal(), kode});
    if(r.ok) pkMasuk(r); else pkPesan(r.msg, true);
  }catch(e){ pkPesan('Gagal terhubung ke server.', true); }
  b.disabled = false; b.innerText = 'Masuk';
}

/* --- login password, aktivasi, lupa password --- */
function pkTampilAtur(info){
  pkEmailAktif = pkEmailVal(); pkTab('atur');
  $('pkAturInfo').innerText = info; $('pkAturKode').focus();
}
async function pkLoginPw(){
  const email = pkEmailVal(), password = $('pkPw').value;
  if(!pkEmailOk(email)){ pkPesan('Isi email dengan benar.', true); return; }
  if(!password){ pkPesan('Isi password.', true); return; }
  const b = $('pkBtnPw'); b.disabled = true; b.innerText = 'Memeriksa...';
  try{
    const r = await pkApi({a:'pw_login', email, password});
    if(r.ok) pkMasuk(r);
    else if(r.aktivasi){ pkTampilAtur(r.msg); }
    else pkPesan(r.msg, true);
  }catch(e){ pkPesan('Gagal terhubung ke server.', true); }
  b.disabled = false; b.innerText = 'Masuk';
}
async function pkLupa(){
  const email = pkEmailVal();
  if(!pkEmailOk(email)){ pkPesan('Isi email Anda di kolom atas terlebih dulu.', true); return; }
  try{
    const r = await pkApi({a:'otp_req', email});
    if(r.ok) pkTampilAtur('Jika email terdaftar, kode 6 angka telah dikirim. Masukkan kode dan buat password baru.');
    else pkPesan(r.msg, true);
  }catch(e){ pkPesan('Gagal terhubung ke server.', true); }
}
async function pkAtur(){
  const kode = $('pkAturKode').value.replace(/\D/g, ''), baru = $('pkBaru').value, baru2 = $('pkBaru2').value;
  if(kode.length !== 6){ pkPesan('Masukkan 6 angka kode.', true); return; }
  const e = pkPwErr(baru); if(e){ pkPesan(e, true); return; }
  if(baru !== baru2){ pkPesan('Ulangi password tidak sama.', true); return; }
  const b = $('pkBtnAtur'); b.disabled = true; b.innerText = 'Menyimpan...';
  try{
    const r = await pkApi({a:'pw_atur', email:pkEmailAktif || pkEmailVal(), kode, baru});
    if(r.ok) pkMasuk(r); else pkPesan(r.msg, true);
  }catch(e){ pkPesan('Gagal terhubung ke server.', true); }
  b.disabled = false; b.innerText = 'Simpan & Masuk';
}
function pkGantiTampil(on){
  const el = $('pkGanti'), tampil = on === undefined ? el.classList.contains('hidden') : on;
  el.classList.toggle('hidden', !tampil); pkPesan('', false, 'pkGantiPesan');
  ['pkLama','pkGBaru','pkGBaru2'].forEach(i => $(i).value = '');
}
async function pkGantiSimpan(){
  const lama = $('pkLama').value, baru = $('pkGBaru').value;
  if(!lama){ pkPesan('Isi password lama.', true, 'pkGantiPesan'); return; }
  const e = pkPwErr(baru); if(e){ pkPesan(e, true, 'pkGantiPesan'); return; }
  if(baru !== $('pkGBaru2').value){ pkPesan('Ulangi password tidak sama.', true, 'pkGantiPesan'); return; }
  try{
    const r = await pkApi({a:'pw_ganti', token:pkToken, lama, baru});
    if(r.expired){ pkExpired(); return; }
    pkPesan(r.msg, !r.ok, 'pkGantiPesan');
    if(r.ok) ['pkLama','pkGBaru','pkGBaru2'].forEach(i => $(i).value = '');
  }catch(e){ pkPesan('Gagal terhubung ke server.', true, 'pkGantiPesan'); }
}
async function pkKeluar(){
  if(typeof pkAsliToken !== 'undefined' && pkAsliToken){ pkLihatKeluar(); return; }
  if(!await dialogKonfirmasi('Apakah Anda yakin ingin keluar?')) return;
  try{ await pkApi({a:'keluar', token:pkToken}); }catch(e){}
  pkToken = ''; sessionStorage.removeItem('pk_token'); pkSaHapus();
  const lv = ROUTE_LEVEL[currentRoute] || 0;
  if(lv > 0) history.go(-lv); else goReplace('pengurus');
}
function pkExpired(){ if(typeof pkAsliToken !== 'undefined' && pkAsliToken){ pkLihatKeluar(true); return; } pkToken = ''; sessionStorage.removeItem('pk_token'); pkSaHapus(); goReplace('pengurus'); pkPesan('Sesi berakhir. Silakan masuk lagi.', true); }

/* --- dasbor --- */
/* Pemuatan data pengurus: animasi tower tampil pada pemuatan pertama setiap login (tidak untuk 'Muat ulang' / pindah menu berikutnya) dan hilang setelah data terbaca */
let pkDataToken = '';
async function pkMuat(){
  const pertama = !!pkToken && pkDataToken !== pkToken;
  if(pertama && typeof muatLayar === 'function') muatLayar(true, 'Memuat data pengurus...');
  try{ await pkMuatIsi(); }
  finally{ if(pertama){ pkDataToken = pkToken; if(typeof muatLayar === 'function') muatLayar(false); if(typeof bioPkTawarkan === 'function') setTimeout(bioPkTawarkan, 400); } }
}
async function pkMuatIsi(){
  $('pkMenunggu').innerHTML = '<p class="small">Memuat...</p>';
  try{
    const r = await pkApi({a:'dasbor', token:pkToken});
    if(!r.ok){ if(r.expired) pkExpired(); else $('pkMenunggu').innerHTML = `<div class="err">${esc(r.msg)}</div>`; return; }
    pkBisaCatat = r.bisaCatat; pkKetua = !!r.ketua; if($('pkLihatBtn')) $('pkLihatBtn').classList.toggle('hidden', !pkKetua || !!pkAsliToken); if($('agTabBtnT')) $('agTabBtnT').classList.toggle('hidden', !r.bisaCatat); pkBisaVerif = !!r.bisaVerif; pkHariIni = r.hariIni; plLokasiBoleh = !!(r.lokasi !== undefined ? r.lokasi : r.ketua); $('plTabBtnL').classList.toggle('hidden', !plLokasiBoleh);
    if(!(typeof pkAsliToken !== 'undefined' && pkAsliToken)){ try{ localStorage.setItem('pk_terakhir', JSON.stringify({nama: r.nama, jabatan: r.jabatan || r.peran || ''})); }catch(e){} } // diingat untuk beranda (bukan saat Ketua 'lihat sebagai pengurus lain')
    $('pkNama').innerText = r.nama; $('pkPeran').innerText = r.jabatan || r.peran; jbHeader(r); pkSbgTampil(r); profilBarPk(r); if(!$('avPk').dataset.foto) fotoTerapkan($('avPk'), fotoCache.pk, r.nama); fotoMuatPk();
    const bj = r.rekap.berjalan;
    r.menunggu.sort((x, y) => ((y.disiplin && y.disiplin.tingkat === 'A+') ? 1 : 0) - ((x.disiplin && x.disiplin.tingkat === 'A+') ? 1 : 0)); // anggota teladan (A+) didahulukan, urutan lain tetap
    $('pkMenunggu').innerHTML = r.menunggu.length ? r.menunggu.map(pkKartu).join('') : '<p class="small">Tidak ada pengajuan yang menunggu keputusan Anda. ✅</p>';
    $('pkMenungguPimpinan').innerHTML = pkMenungguPimpinan(r.menungguPimpinan);
    fotoMuatPelamar(r.menunggu);
    ubBadge(r.ubahMenunggu || 0);
    pkBadge2('pbValidasi', r.menunggu.length); pkBadge2('pbCair', r.pencairan.length); pkLapBase = r.laporan.length + bj.terlambat; pkBadge2('pbBerjalan', pkLapBase);
    $('byTabNV').innerText = r.laporan.length ? '(' + r.laporan.length + ')' : ''; $('byTabNP').innerText = bj.terlambat ? '(⚠️' + bj.terlambat + ')' : ''; pkTabNotif('V', r.laporan.length); pkTabNotif('P', bj.terlambat);
    if(!pkBayarTabSet){ pkBayarTabSet = true; pkBayarTab(r.laporan.length ? 'V' : 'P'); }
    $('pkPencairan').innerHTML = r.pencairan.length ? r.pencairan.map(pkCairKartu).join('') : '<p class="small">Tidak ada pinjaman yang menunggu pencairan.</p>';
    $('pkLaporan').innerHTML = r.laporan.length ? r.laporan.map(pkLaporanKartu).join('') : '<p class="small">Tidak ada laporan pembayaran yang menunggu verifikasi.</p>';
    $('pkPinjaman').innerHTML = r.pinjaman.length ? r.pinjaman.map(pkPinjamanKartu).join('') : '<p class="small">Tidak ada pinjaman yang sedang berjalan.</p>'; pkCari();
    $('pkRiwayat').innerHTML = r.riwayat.length ? r.riwayat.map(pkBaris).join('') : '<p class="small">Belum ada pengajuan.</p>';
    pkKrMuat();
  }catch(e){ $('pkMenunggu').innerHTML = '<div class="err">Gagal memuat data. Coba ↻ Muat ulang.</div>'; }
}
let pkBayarTabSet = false, pkLapBase = 0;
function pkTabNotif(k, n){ const b = $('byTabBtn' + k); if(b) b.classList.toggle('notif', n > 0); } // tab bermerah bila ada yang perlu ditindak
function pkBayarTab(t){ ['V','P','K'].forEach(k => { $('byTab' + k).classList.toggle('hidden', t !== k); $('byTabBtn' + k).classList.toggle('on', t === k); }); }
function pkBadge2(id, n){ const e = $(id); e.innerText = n; e.style.display = n > 0 ? 'block' : 'none'; if(id === 'pbValidasi' || id === 'pbCair' || id === 'pbBerjalan' || id === 'pbSelesai' || id === 'pbDispensasi') pkBadgeGrup(); }
function pkBadgeGrup(){ // angka merah di tile Administrasi Pinjaman = jumlah angka di submenunya
  const t = ['pbValidasi', 'pbCair', 'pbBerjalan', 'pbSelesai', 'pbDispensasi'].reduce((s, i) => s + (parseInt($(i).innerText, 10) || 0), 0), g = $('pbG1'); g.innerText = t; g.style.display = t > 0 ? 'block' : 'none';
}
function pkVotes(p){
  const k = x => `<div>${pkIc(x.v)} ${jbNama(x.nama, x.jabatan)}${x.jabatan ? ' ' + jbBadge(x.jabatan) : ''}</div>` + (x.a ? `<div style="margin:0 0 4px 22px"><i>“${esc(x.a)}”</i></div>` : '');
  return p.pengurus.map(k).join('') + (p.status !== 'REVIEW_PENGURUS' ? k(p.pimpinan) : '');
}
const pkNm = {}; const pkNama = id => pkNm[id] || id; // nama karyawan per id (untuk teks konfirmasi)
function pkKartu(p){
  pkNm[p.id] = p.nama + ' (' + pkRp(p.nominal) + (p.jenis === 'KASBON' ? ', kasbon' : ' / ' + p.tenor + ' bln') + ')';
  const d = p.detail, kas = p.jenis === 'KASBON', row = (a, b) => `<tr><td style="padding:2px 10px 2px 0;color:var(--kf-5a7aa0,#5a7aa0);vertical-align:top">${a}</td><td><b>${esc(b)}</b></td></tr>`;
  const rows = kas
    ? row('Jenis', 'KASBON (30 hari)') + row('Jabatan', d.posisi) + row('Masa kerja', d.masaKerja) + row('Kasbon', pkRp(p.nominal)) + row('Alasan', d.alasan) +
      row('Gaji terakhir', pkRp(d.gaji1)) + row('Kontak darurat', d.namaDarurat + ' (' + d.hubungan + ') ' + d.hpDarurat)
    : row('Jabatan', d.posisi) + row('Masa kerja', d.masaKerja) + row('Pinjaman', pkRp(p.nominal) + ' / ' + p.tenor + ' bln') + row('Angsuran', pkRp(Math.round(p.nominal / p.tenor)) + '/bln') +
      row('Infaq', pkRp(d.infaq)) + row('Alasan', d.alasan) + row('Pinjaman sebelumnya', d.pernahPinjam + (d.tglLunas ? ' (lunas ' + d.tglLunas + ')' : '')) + row('Gaji ditahan', d.gajiDitahan) +
      row('Gaji 3 bulan', pkRp(d.gaji1) + ' | ' + pkRp(d.gaji2) + ' | ' + pkRp(d.gaji3)) + row('Kontak darurat', d.namaDarurat + ' (' + d.hubungan + ') ' + d.hpDarurat);
  return `<div class="ok" style="background:var(--kb-ffffff,#fff);margin-bottom:12px" id="pk-${esc(p.id)}">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><span class="av sm" data-nik="${esc(p.nik)}" data-nama="${esc(p.nama)}">${esc(fotoInisial(p.nama))}</span><div>${pkBadge(p.jenis)}<b>${esc(p.nama)}</b> <span class="small">(${esc(p.id)} • ${esc(p.waktu)})</span></div></div>
    <table class="small" style="margin:6px 0;border-collapse:collapse">${rows}</table>
    <div class="small" style="margin-bottom:6px">${pkVotes(p)}</div>
    ${d.dispensasi ? `<div class="small" style="background:var(--kb-fff7ed,#fff7ed);border:1px solid var(--kd-fdba74,#fdba74);border-radius:8px;padding:6px 8px;margin:6px 0">${d.dispensasi.jenis === 'LIMIT' ? `🎟️ <b>Dispensasi limit pinjaman</b>: limit naik satu tingkat ${pkRp(d.dispensasi.limitAsli)} → ${pkRp(d.dispensasi.limitBaru)} (tenor maks ${d.dispensasi.tenorAsli} → ${d.dispensasi.tenorBaru} bulan).` : `🎟️ <b>Dispensasi masa tunggu</b>: limit dipotong ${d.dispensasi.bulan} bulan × Rp 500.000 = ${pkRp(d.dispensasi.potongan)} (limit normal ${pkRp(d.dispensasi.limitAsli)}).`}</div>` : ''}
    ${typeof disiplinHtml === 'function' ? disiplinHtml(d.disiplin) : ''}
    ${pkRencana(p)}
    ${pilihanCair(p)}
    <textarea id="pkA-${esc(p.id)}" rows="2" placeholder="Komentar (wajib bila menolak). Komentar tampil di status anggota."></textarea>
    <div style="display:flex;gap:8px">
      <button class="btn" style="background:#16a34a" onclick="pkVote('${esc(p.id)}','Y')">✔ Setuju</button>
      <button class="btn" style="background:#dc2626" onclick="pkVote('${esc(p.id)}','N')">✖ Tolak</button>
    </div></div>`;
}
function pkBudgetBaris(b){ // info budget untuk satu pilihan pencairan (mode manual lama; mode otomatis memakai pkDanaKas)
  if(!b || b.auto) return '';
  return b.cukup
    ? `<br><span class="small" style="color:var(--kf-1b5e20,#1b5e20)">✅ Budget ${esc(b.label)}: sisa ${pkRp(b.sisa)}${b.sisa === 0 ? ' (pas habis)' : ''}</span>`
    : `<br><span class="small" style="color:var(--kf-c0392b,#c0392b);font-weight:700">⚠️ Budget ${esc(b.label)} habis: terlampaui ${pkRp(b.lebih)}</span>`;
}
function pkDanaKas(bo){ // mode otomatis: dana tersedia = saldo kas − cadangan − pinjaman yang belum cair
  const b = bo && (bo.REGULER || bo.URGEN); if(!b || !b.auto) return '';
  return b.cukup
    ? `<div class="small" style="color:var(--kf-1b5e20,#1b5e20);margin:2px 0 6px">✅ <b>Dana kas tersedia: ${pkRp(b.sisa)}</b>${b.sisa === 0 ? ' (pas habis)' : ''}<br>Saldo kas ${pkRp(b.saldo)} dikurangi cadangan ${pkRp(b.cadangan)} dan pinjaman lain yang belum cair.</div>`
    : `<div class="warn" style="margin:2px 0 6px">⚠️ <b>Dana kas kurang ${pkRp(b.lebih)}</b> bila pengajuan ini disetujui.<br><span class="small">Saldo kas ${pkRp(b.saldo)} dikurangi cadangan ${pkRp(b.cadangan)} dan pinjaman lain yang belum cair. Anda tetap dapat menyetujui; pencairan menunggu dana tersedia.</span></div>`;
}
function pkRencana(p){ // permintaan pencairan dari anggota (bulan, jenis, alasan + bukti urgen) - bahan pertimbangan
  const r = p.detail.rencana; if(!r || !r.bulan) return '';
  const urgen = r.jenis === 'URGEN';
  return `<div class="warn" style="margin:8px 0;${urgen ? 'background:var(--kb-fff3e0,#fff3e0);border-color:#fb8c00;color:var(--kf-7a4300,#7a4300)' : ''}"><b>📅 Permintaan anggota:</b> pencairan <b>${urgen ? 'URGEN' : 'Reguler'}</b> bulan <b>${esc(r.bulan)}</b>${r.antre ? ' <span class="small">(dijadwalkan ke depan)</span>' : ''}
    ${urgen ? `<div style="margin-top:4px">Alasan: <i>“${esc(r.alasan)}”</i></div>${r.adaBukti ? `<button class="btn" style="margin-top:6px;padding:8px;font-size:13px;background:#b45309" onclick="pkUrgenBukti('${esc(p.id)}')">📎 Lihat bukti urgen</button><div id="ug-${esc(p.id)}"></div>` : ''}` : ''}
    <div class="small" style="margin-top:4px">Keputusan jenis dan jadwal pencairan tetap pada pimpinan.</div></div>`;
}
async function pkUrgenBukti(id){
  const box = $('ug-' + id); if(!box) return; box.innerHTML = '<span class="small">Memuat foto...</span>';
  try{
    const r = await pkApi({a:'urgen_foto', token:pkToken, id});
    if(r.expired){ pkExpired(); return; }
    if(!r.ok){ box.innerHTML = `<div class="err">${esc(r.msg)}</div>`; return; }
    const img = document.createElement('img'); img.src = r.data; img.alt = 'Bukti urgen';
    img.style.cssText = 'max-width:100%;border-radius:10px;margin-top:6px;border:1px solid #fb8c00';
    box.innerHTML = ''; box.appendChild(img);
  }catch(e){ box.innerHTML = '<div class="err">Gagal memuat foto.</div>'; }
}
function pilihanCair(p){ // hanya muncul untuk pimpinan; kasbon otomatis urgen. Menampilkan dana kas tersedia
  const o = p.detail.opsiPencairan; if(!o) return '';
  const minta = p.detail.rencana ? p.detail.rencana.jenis : 'REGULER', bo = p.detail.budgetOpsi || {}, ada = Object.keys(bo).some(k => !bo[k].cukup && !bo[k].auto);
  if(p.jenis === 'KASBON') return `<div class="ok" style="margin:8px 0"><b>💸 Pencairan:</b> urgen, maksimal 2 hari kerja (paling lambat ${pkTgl(o.URGEN)}).${pkBudgetBaris(bo.URGEN)}${pkDanaKas(bo)}</div>`;
  return `<div class="ok" style="margin:8px 0">${pkDanaKas(bo)}<b>💸 Jadwal pencairan (bila disetujui)</b>
    <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="pc-${esc(p.id)}" value="REGULER" ${minta === 'URGEN' ? '' : 'checked'} style="width:auto;margin-top:3px"><span>Reguler - tanggal 6 (<b>${pkTgl(o.REGULER)}</b>)${pkBudgetBaris(bo.REGULER)}</span></label>
    <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="pc-${esc(p.id)}" value="URGEN" ${minta === 'URGEN' ? 'checked' : ''} style="width:auto;margin-top:3px"><span>Urgen - maksimal 2 hari kerja (paling lambat <b>${pkTgl(o.URGEN)}</b>)${pkBudgetBaris(bo.URGEN)}</span></label>
    ${ada ? '<div class="warn" style="margin-top:6px">Budget bulan pencairan tidak mencukupi. Anda tetap dapat menyetujui.</div>' : ''}</div>`;
}
const pkCairFoto = {}; // id pinjaman -> foto bukti transfer (data URL JPEG) yang sudah dikompres
function pkKompres(file){ // kecilkan foto di HP (maks 1280px, JPEG) supaya ringan dikirim
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const sc = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = 0.72, out = c.toDataURL('image/jpeg', q);
      while(out.length > 1.4e6 && q > 0.35){ q -= 0.1; out = c.toDataURL('image/jpeg', q); }
      res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Foto tidak dapat dibaca. Gunakan format JPG atau PNG.')); };
    img.src = url;
  });
}
async function pkCairPilih(id, input){
  const f = input.files && input.files[0]; if(!f) return;
  try{
    pkCairFoto[id] = await pkKompres(f);
    $('pkCP-' + id).src = pkCairFoto[id]; $('pkCPW-' + id).style.display = 'block';
    $('pkCI-' + id).innerText = 'Ukuran terkirim ±' + Math.round(pkCairFoto[id].length * 0.75 / 1024) + ' KB';
  }catch(e){ alert(e.message); }
  input.value = '';
}
function pkCairHapusFoto(id){ delete pkCairFoto[id]; $('pkCPW-' + id).style.display = 'none'; $('pkCP-' + id).removeAttribute('src'); }
function pkCairKartu(p){
  pkNm[p.id] = p.nama;
  const jenis = p.pencairanJenis === 'REGULER' ? 'Reguler (tgl 6)' : 'Urgen (maks 2 hari kerja)';
  const aksi = pkBisaCatat ? `<label class="small" style="margin:6px 0 0">Tanggal dana ditransfer</label>
    <input type="date" id="pkC-${esc(p.id)}" value="${esc(pkHariIni)}" min="${esc(p.setujuTgl)}" max="${esc(pkHariIni)}" style="margin-bottom:8px">
    <label class="small" style="margin:6px 0 4px;display:block"><b>Bukti transfer</b> (wajib) — foto/screenshot transfer ke rekening anggota</label>
    <input type="file" accept="image/*" id="pkCF-${esc(p.id)}" onchange="pkCairPilih('${esc(p.id)}', this)" style="margin-bottom:6px">
    <div id="pkCPW-${esc(p.id)}" style="display:${pkCairFoto[p.id] ? 'block' : 'none'};margin-bottom:8px">
      <img id="pkCP-${esc(p.id)}" alt="Bukti transfer" ${pkCairFoto[p.id] ? 'src="' + pkCairFoto[p.id] + '"' : ''} style="max-width:100%;max-height:220px;border-radius:10px;border:1px solid var(--kd-b9d2f0,#b9d2f0)"><br>
      <span class="small" id="pkCI-${esc(p.id)}"></span> <a href="#" class="small" onclick="pkCairHapusFoto('${esc(p.id)}');return false" style="color:var(--kf-c0392b,#c0392b)">Hapus foto</a>
    </div>
    <button class="btn" style="background:#0f766e;padding:12px;font-size:14px" onclick="pkCairkan('${esc(p.id)}')">✔ Sudah dicairkan</button>` : '<p class="small">Pencairan dicatat oleh pengurus.</p>';
  return `<div class="ok" style="background:var(--kb-ffffff,#fff);margin-bottom:12px${p.telat ? ';border-color:#e74c3c' : ''}" id="pc-${esc(p.id)}">
    ${pkBadge(p.jenis)}<b>${esc(p.nama)}</b> <span class="small">(${esc(p.id)})</span>${p.telat ? ' <span style="color:var(--kf-c0392b,#c0392b);font-weight:800">⚠️ WAKTUNYA / TERLEWAT</span>' : ''}<br>
    <span class="small">${pkRp(p.nominal)} / ${p.jenis === 'KASBON' ? '30 hari' : p.tenor + ' bln'} • Rek. ${esc(p.rek)}</span><br>
    <span class="small">${jenis} • target <b>${pkTgl(p.target)}</b></span>${aksi}</div>`;
}
async function pkCairkan(id){
  const tgl = $('pkC-' + id).value, foto = pkCairFoto[id] || '';
  if(!foto){ alert('Lampirkan foto bukti transfer dulu (ambil foto atau pilih dari galeri).'); return; }
  if(!await dialogKonfirmasi('Tandai pinjaman ' + pkNama(id) + ' sudah dicairkan pada ' + pkTgl(tgl) + '? Bukti transfer akan disimpan. Jadwal angsuran akan dibuat sejak tanggal ini.')) return;
  document.querySelectorAll('#pc-' + id + ' button').forEach(b => b.disabled = true);
  try{
    let r = await pkApi({a:'cairkan', token:pkToken, id, tgl, foto});
    if(r.expired){ pkExpired(); return; }
    if(r.kurang && await dialogKonfirmasi('⚠️ ' + r.msg + '\n\nTetap catat pencairan ini? Pengurus lain akan diberi tahu.')) r = await pkApi({a:'cairkan', token:pkToken, id, tgl, foto, lanjut:true});
    if(r.expired){ pkExpired(); return; }
    if(r.ok) delete pkCairFoto[id];
    alert(r.ok ? r.msg : '❌ ' + r.msg);
  }catch(e){ alert('Gagal mengunggah. Periksa koneksi lalu coba lagi.'); }
  pkMuat();
}
async function pkLihatBuktiCair(id){ // pengurus/pimpinan melihat bukti transfer pencairan
  const box = $('bc-' + id); if(!box) return; box.innerHTML = '<span class="small">Memuat foto...</span>';
  try{
    const r = await pkApi({a:'bukti_cair', token:pkToken, id});
    if(r.expired){ pkExpired(); return; }
    if(!r.ok){ box.innerHTML = `<div class="err">${esc(r.msg)}</div>`; return; }
    const img = document.createElement('img'); img.src = r.data; img.alt = 'Bukti transfer pencairan';
    img.style.cssText = 'max-width:100%;border-radius:10px;margin-top:8px;border:1px solid var(--kd-b9d2f0,#b9d2f0)';
    box.innerHTML = ''; box.appendChild(img);
  }catch(e){ box.innerHTML = '<div class="err">Gagal memuat foto.</div>'; }
}
function pkBaris(p){
  return `<div style="border-bottom:1px solid var(--kd-d6e6f8,#d6e6f8);padding:8px 0">${pkBadge(p.jenis)}<b>${esc(p.nama)}</b> <span class="small">${esc(p.id)} • ${esc(p.waktu)}</span><br>
    <span class="small">${pkRp(p.nominal)} / ${p.jenis === 'KASBON' ? '30 hari' : p.tenor + ' bln'}</span> • <b>${pkLabel[p.status] || esc(p.status)}</b>
    <div class="small" style="margin-top:4px">${pkVotes(p)}</div></div>`;
}
async function pkVote(id, v){
  const a = $('pkA-' + id).value.trim(), rd = document.querySelector(`input[name="pc-${id}"]:checked`), pencairan = rd ? rd.value : '';
  if(v === 'N' && !a){ alert('Alasan penolakan wajib diisi.'); $('pkA-' + id).focus(); return; }
  if(!await dialogKonfirmasi((v === 'Y' ? 'SETUJU' : 'TOLAK') + ' pengajuan ' + pkNama(id) + '?')) return;
  document.querySelectorAll('#pk-' + id + ' button').forEach(b => b.disabled = true);
  try{
    const r = await pkApi({a:'vote', token:pkToken, id, v, komentar:a, pencairan});
    if(r.expired){ pkExpired(); return; }
    alert(r.ok ? r.msg : '❌ ' + r.msg);
  }catch(e){ alert('Gagal terhubung ke server.'); }
  pkMuat();
}

/* --- pinjaman berjalan: catat angsuran / pelunasan --- */
function pkPinjamanKartu(p){
  pkNm[p.id] = p.nama;
  if(!p.total) return `<div class="ok" style="background:var(--kb-ffffff,#fff);margin-bottom:12px"><b>${esc(p.nama)}</b> <span class="small">(${esc(p.id)})</span><br><span class="small">Jadwal angsuran belum dibuat. Hubungi admin sistem.</span></div>`;
  const persen = Math.round(p.lunas / p.total * 100), telat = p.terlambat > 0;
  const baris = p.jadwal.map(j => {
    const lewat = j.status !== 'LUNAS' && j.due < pkHariIni;
    return `<tr><td style="padding:2px 8px 2px 0">${j.ke}</td><td style="padding:2px 8px 2px 0">${pkTgl(j.due)}</td><td style="padding:2px 8px 2px 0">${pkRp(j.jumlah)}</td>
      <td>${j.status === 'LUNAS' ? (j.asli === 0 ? '⏸ ditunda' : '✅ ' + pkTgl(j.tglBayar)) : j.status === 'SEBAGIAN' ? '<span style="color:var(--kf-b45309,#b45309)">🟡 sebagian (sudah ' + pkRp(j.terbayar) + ')</span>' + (lewat ? ' <span style="color:var(--kf-c0392b,#c0392b)">⚠️</span>' : '') : (lewat ? '<span style="color:var(--kf-c0392b,#c0392b)">⚠️ terlambat</span>' : '⏳')}</td></tr>`;
  }).join('');
  const id = esc(p.id), belum = p.jadwal.filter(j => j.status !== 'LUNAS'), ik = p.infaq || {target:0, terbayar:0, sisa:0, riwayat:[]};
  const aksi = !pkBisaVerif ? '<p class="small">Pencatatan pembayaran hanya dapat dilakukan oleh Ketua dan Bendahara.</p>' : !belum.length && !ik.sisa ? '' : `
    <button class="btn" style="padding:12px;font-size:14px;margin-top:8px" onclick="pkPanel('${id}')">✔ Tandai Lunas Angsuran Ke</button>
    <div id="pkP-${id}" style="display:${pkPanelBuka[p.id] ? 'block' : 'none'};margin-top:8px;padding:10px;border:1px solid var(--kd-b9d2f0,#b9d2f0);border-radius:10px;background:var(--kb-f4f9ff,#f4f9ff)">
      <div class="small"><b>Pilih angsuran yang dibayar</b> (boleh lebih dari satu)</div>
      ${belum.map(j => { const lewat = j.due < pkHariIni;
        return `<label style="display:flex;gap:8px;align-items:center;margin:6px 0;font-size:14px"><input type="checkbox" class="pkK-${id}" value="${j.ke}" data-nom="${j.jumlah}" onchange="pkHitung('${id}')" style="width:auto">
        <span>Ke-${j.ke} • ${pkTgl(j.due)} • ${j.status === 'SEBAGIAN' ? 'kurang ' : ''}<b>${pkRp(j.jumlah)}</b>${lewat ? ' <span style="color:var(--kf-c0392b,#c0392b)">⚠️</span>' : ''}</span></label>`; }).join('')}
      ${ik.target > 0 ? `<label style="display:flex;gap:8px;align-items:center;margin:6px 0;font-size:14px"><input type="checkbox" id="pkIQ-${id}" data-sisa="${ik.sisa}" onchange="pkInfaqToggle('${id}')" style="width:auto">
        <span>${ik.sisa > 0 ? 'Infaq • sisa <b>' + pkRp(ik.sisa) + '</b>' : 'Infaq / sedekah tambahan <b>(infaq perjanjian sudah lunas)</b>'} <span class="small">(perjanjian ${pkRp(ik.target)}, terbayar ${pkRp(ik.terbayar)})</span></span></label>
        <div id="pkIN-${id}" class="small" style="display:none;margin:0 0 6px 26px;padding:6px 8px;border-radius:8px;background:var(--kb-fff7e6,#fff7e6);color:var(--kf-8a5200,#8a5200);font-weight:700"></div>
        <div id="pkIW-${id}" style="display:none;margin:0 0 6px 26px"><label class="small" style="margin:0">Jumlah infaq dibayar (Rp) — boleh dicicil, boleh lebih, total akhir tidak boleh kurang</label>
        <input type="text" inputmode="numeric" id="pkIJ-${id}" oninput="this.value=fmtMoney(this.value);pkHitung('${id}')"></div>` : ''}
      <label class="small" style="margin:8px 0 0">Tanggal pembayaran</label>
      <input type="date" id="pkT-${id}" value="${esc(pkHariIni)}" max="${esc(pkHariIni)}" style="margin-bottom:8px">
      <label class="small" style="margin:0">Jumlah uang diterima (Rp)</label>
      <input type="text" inputmode="numeric" id="pkJ-${id}" placeholder="Terisi otomatis sesuai angsuran yang dipilih" oninput="pkJumlahUbah('${id}')" style="margin-bottom:8px">
      <label class="small" style="margin:0 0 4px;display:block"><b>Foto bukti pembayaran (wajib)</b></label>
      <input type="file" accept="image/*" onchange="pkBayarPilih('${id}', this)" style="margin-bottom:6px">
      <div id="pkBW-${id}" style="display:${pkBayarFoto[p.id] ? 'block' : 'none'};margin-bottom:8px">
        <img id="pkBP-${id}" alt="Bukti pembayaran" ${pkBayarFoto[p.id] ? 'src="' + pkBayarFoto[p.id] + '"' : ''} style="max-width:100%;max-height:200px;border-radius:10px;border:1px solid var(--kd-b9d2f0,#b9d2f0)"><br>
        <a href="#" class="small" onclick="pkBayarHapusFoto('${id}');return false" style="color:var(--kf-c0392b,#c0392b)">Hapus foto</a>
      </div>
      <label class="small" style="margin:0">Catatan <b>(wajib bila jumlah kurang dari angsuran)</b></label>
      <textarea id="pkN-${id}" rows="2" maxlength="300" placeholder="Mis. dibayar tunai / transfer lewat WA. Bila kurang dari angsuran: tulis alasannya." style="margin-bottom:8px"></textarea>
      <button class="btn" style="background:#0f766e;padding:12px;font-size:14px" onclick="pkSimpanBayar('${id}')">💾 Simpan pembayaran</button>
    </div>`;
  const rwy = (p.pembayaran || []).slice().reverse().map(x => `<div style="border-top:1px solid var(--kd-d6e6f8,#d6e6f8);padding:6px 0">
      <b>${x.alok ? x.alok.map(a => 'Ke-' + a.ke + (a.lunas ? '' : ' (sebagian ' + pkRp(a.jml) + ')')).join(', ') : x.kes.length ? 'Ke-' + x.kes.join(', ') : ''}${x.infaq ? (x.kes.length ? ' + ' : '') + 'Infaq ' + pkRp(x.infaq) : ''}</b> • ${pkTgl(x.tgl)} • ${pkRp(x.jumlah)}${x.jumlah !== x.wajib ? ' <span style="color:var(--kf-b45309,#b45309)">(tagihan ' + pkRp(x.wajib) + ')</span>' : ''}<br>
      <span class="small">oleh ${esc(x.oleh)}${x.catatan ? ' — “' + esc(x.catatan) + '”' : ''}</span>
      ${x.kw ? ` <a href="#" class="small" onclick="pkUnduhKuitansi('${id}',${x.i});return false">🧾 ${esc(x.kw)}</a>` : ''}${x.adaBukti ? ` <a href="#" class="small" onclick="pkLihatBuktiBayar('${id}',${x.i});return false">📎 Lihat bukti</a><div id="bb-${id}-${x.i}"></div>` : ''}</div>`).join('');
  return `<div class="ok" style="background:var(--kb-ffffff,#fff);margin-bottom:12px${telat ? ';border-color:#e74c3c' : ''}" id="pj-${esc(p.id)}" data-cari="${esc((p.nama + ' ' + p.id).toLowerCase())}">
    ${pkBadge(p.jenis)}<b>${esc(p.nama)}</b> <span class="small">(${esc(p.id)})</span>${telat ? ' <span style="color:var(--kf-c0392b,#c0392b);font-weight:800">⚠️ TERLAMBAT</span>' : ''}<br>
    <span class="small">${pkRp(p.nominal)} / ${p.jenis === 'KASBON' ? '30 hari' : p.tenor + ' bln'} • angsuran ${pkRp(p.angsuran)}</span>${ik.target ? `<br><span class="small">Infaq: ${pkRp(ik.terbayar)} / ${pkRp(ik.target)} ${ik.sisa ? '• <b style="color:var(--kf-b45309,#b45309)">sisa ' + pkRp(ik.sisa) + '</b>' : '✅ lunas'}</span>` : ''}
    <div style="background:var(--kb-d6e6f8,#d6e6f8);border-radius:8px;height:10px;margin:8px 0 4px;overflow:hidden"><div style="width:${persen}%;height:100%;background:#16a34a"></div></div>
    <div class="small"><b>${p.lunas}/${p.total} lunas</b> • sisa ${pkRp(p.sisa)}${p.berikut ? '<br>Berikutnya: ke-' + p.berikut.ke + ', jatuh tempo ' + pkTgl(p.berikut.due) + ' (' + pkRp(p.berikut.jumlah) + ')' : ''}</div>
    ${pkIngatkan(p)}
    ${aksi}
    ${p.adaBuktiCair ? `<div style="margin-top:8px"><button class="btn" style="padding:10px;font-size:13px;background:#6b7f99" onclick="pkLihatBuktiCair('${esc(p.id)}')">🧾 Lihat bukti transfer pencairan</button><div id="bc-${esc(p.id)}"></div></div>` : ''}
    <details style="margin-top:8px"><summary class="small" style="cursor:pointer;color:var(--kf-134e8a,#134e8a);font-weight:700">Jadwal angsuran</summary>
      <table class="small" style="margin-top:6px;border-collapse:collapse"><tr style="color:var(--kf-5a7aa0,#5a7aa0)"><td>Ke</td><td>Jatuh tempo</td><td>Jumlah</td><td>Status</td></tr>${baris}</table>
      ${rwy ? '<div class="small" style="margin-top:10px"><b>Riwayat pencatatan</b>' + rwy + '</div>' : ''}
      ${pkBisaVerif && (p.lunas > 0 || (p.pembayaran || []).length) ? `<button class="btn" style="margin-top:8px;padding:8px;font-size:13px;background:#6b7f99" onclick="pkBatalBayar('${esc(p.id)}')">↩ Batalkan pencatatan terakhir (salah input)</button>` : ''}
    </details></div>`;
}
async function pkKirimAng(body, konfirmasi){
  if(konfirmasi && !await dialogKonfirmasi(konfirmasi)) return;
  document.querySelectorAll('#pj-' + body.id + ' button').forEach(b => b.disabled = true);
  try{
    const r = await pkApi(Object.assign({token:pkToken}, body));
    if(r.expired){ pkExpired(); return; }
    alert(r.ok ? r.msg : '❌ ' + r.msg);
  }catch(e){ alert('Gagal terhubung ke server.'); }
  pkMuat();
}
const pkPanelBuka = {}, pkBayarFoto = {};
function pkPanel(id){ const e = $('pkP-' + id); if(!e) return; const b = e.style.display === 'none'; e.style.display = b ? 'block' : 'none'; pkPanelBuka[id] = b; }
function pkHitung(id){ // isi otomatis jumlah = angsuran terpilih + infaq (selama belum diubah manual)
  const all = Array.from(document.querySelectorAll('.pkK-' + id)), pil = all.filter(c => c.checked), iq = $('pkIQ-' + id);
  const wajibInf = !!(iq && all.length && pil.length === all.length && +iq.dataset.sisa > 0);
  if(wajibInf && !iq.checked){ iq.checked = true; pkInfaqToggle(id, true); } // angsuran terakhir: infaq harus lunas
  const nt = $('pkIN-' + id); if(nt){ nt.style.display = wajibInf ? 'block' : 'none'; nt.innerText = wajibInf ? 'Wajib dicentang: ini angsuran terakhir, jadi infaq perjanjian harus lunas bersamanya (sisa ' + pkRp(+iq.dataset.sisa) + '). Bila anggota belum bisa membayar infaq, hilangkan centang angsuran terakhir dan catat infaq / angsuran lainnya dulu.' : ''; }
  const j = $('pkJ-' + id); if(j.dataset.manual) return;
  const inf = iq && iq.checked ? parseInt(onlyDigits($('pkIJ-' + id).value) || '0', 10) : 0;
  const t = pil.reduce((a, c) => a + (+c.dataset.nom || 0), 0) + inf;
  j.value = t ? fmtMoney(String(t)) : '';
}
function pkInfaqToggle(id, tanpaHitung){
  const iq = $('pkIQ-' + id), w = $('pkIW-' + id), f = $('pkIJ-' + id);
  w.style.display = iq.checked ? 'block' : 'none';
  if(iq.checked && !f.value && +iq.dataset.sisa > 0) f.value = fmtMoney(iq.dataset.sisa); // bawaan: sisa infaq (bisa diubah)
  if(!iq.checked) f.value = '';
  if(!tanpaHitung) pkHitung(id);
}
function pkJumlahUbah(id){ const j = $('pkJ-' + id); j.value = fmtMoney(j.value); j.dataset.manual = j.value ? '1' : ''; if(!j.value) pkHitung(id); }
async function pkBayarPilih(id, input){
  const f = input.files && input.files[0]; if(!f) return;
  try{
    pkBayarFoto[id] = await pkKompres(f);
    $('pkBP-' + id).src = pkBayarFoto[id]; $('pkBW-' + id).style.display = 'block';
  }catch(e){ alert(e.message); }
  input.value = '';
}
function pkBayarHapusFoto(id){ delete pkBayarFoto[id]; $('pkBW-' + id).style.display = 'none'; $('pkBP-' + id).removeAttribute('src'); }
async function pkSimpanBayar(id){
  const kes = Array.from(document.querySelectorAll('.pkK-' + id + ':checked')).map(c => +c.value), semua = document.querySelectorAll('.pkK-' + id).length;
  const iq = $('pkIQ-' + id), infaq = iq && iq.checked ? parseInt(onlyDigits($('pkIJ-' + id).value) || '0', 10) : 0, sisaInf = iq ? +iq.dataset.sisa : 0;
  if(iq && iq.checked && !infaq){ alert('Isi jumlah infaq yang dibayar.'); return; }
  if(!kes.length && !infaq){ alert('Pilih dulu angsuran atau infaq yang dibayar.'); return; }
  const nomPil = Array.from(document.querySelectorAll('.pkK-' + id + ':checked')).reduce((a, c) => a + (+c.dataset.nom || 0), 0);
  const uangJ = parseInt(onlyDigits($('pkJ-' + id).value) || '0', 10) - infaq, sebagian = kes.length > 0 && uangJ < nomPil;
  if(kes.length && !(uangJ > 0)){ alert('Jumlah untuk angsuran harus lebih dari Rp 0 (jumlah diterima dikurangi infaq).'); return; }
  if(kes.length && uangJ > nomPil){ alert('Jumlah melebihi angsuran yang dipilih (' + pkRp(nomPil) + (infaq ? ' + infaq ' + pkRp(infaq) : '') + '). Pilih angsuran berikutnya juga atau kurangi jumlahnya.'); return; }
  if(sebagian && !$('pkN-' + id).value.trim()){ alert('Jumlah kurang dari angsuran (kurang ' + pkRp(nomPil - uangJ) + '). Isi catatan alasan pembayaran sebagian.'); $('pkN-' + id).focus(); return; }
  if(kes.length && kes.length === semua && sisaInf > infaq && !sebagian){ alert('Ini angsuran terakhir. Infaq harus lunas bersamanya: isi infaq minimal ' + pkRp(sisaInf) + ' (boleh lebih).'); return; }
  const tgl = $('pkT-' + id).value; if(!tgl){ alert('Isi tanggal pembayaran.'); return; }
  const jumlah = parseInt(onlyDigits($('pkJ-' + id).value) || '0', 10); if(!jumlah){ alert('Isi jumlah uang yang diterima.'); return; }
  const catatan = $('pkN-' + id).value.trim(), foto = pkBayarFoto[id] || '';
  if(!foto){ alert('Foto bukti pembayaran wajib dilampirkan (ambil foto atau pilih dari galeri).'); return; }
  if(!await dialogKonfirmasi('Catat pembayaran ' + pkNama(id) + (kes.length ? (sebagian ? '\nPEMBAYARAN SEBAGIAN angsuran ke-' + kes.join(', ') + ' (kurang ' + pkRp(nomPil - uangJ) + ')' : '\nTandai LUNAS angsuran ke-' + kes.join(', ')) : '') + (infaq ? '\nInfaq: ' + pkRp(infaq) : '') + '\nTanggal: ' + pkTgl(tgl) + '\nJumlah diterima: ' + pkRp(jumlah) + '\n\nLanjutkan?')) return;
  document.querySelectorAll('#pj-' + id + ' button').forEach(b => b.disabled = true);
  try{
    const r = await pkApi({a:'bayar', token:pkToken, id, kes, infaq, tgl, jumlah, catatan, foto});
    if(r.expired){ pkExpired(); return; }
    if(r.ok){ delete pkBayarFoto[id]; delete pkPanelBuka[id]; }
    alert(r.ok ? r.msg : '❌ ' + r.msg);
  }catch(e){ alert('Gagal terhubung ke server. Periksa koneksi lalu coba lagi.'); }
  pkMuat();
}
async function pkUnduhKuitansi(id, i){
  try{ const r = await pkApi({a:'kuitansi', token:pkToken, id, i}); if(r.expired){ pkExpired(); return; } kwBuka(r); }
  catch(e){ alert('Gagal mengunduh kuitansi. Periksa koneksi lalu coba lagi.'); }
}
async function pkLihatBuktiBayar(id, i){
  const box = $('bb-' + id + '-' + i); if(!box) return; box.innerHTML = '<span class="small">Memuat foto...</span>';
  try{
    const r = await pkApi({a:'bukti_bayar', token:pkToken, id, i});
    if(r.expired){ pkExpired(); return; }
    if(!r.ok){ box.innerHTML = `<div class="err">${esc(r.msg)}</div>`; return; }
    const img = document.createElement('img'); img.src = r.data; img.alt = 'Bukti pembayaran';
    img.style.cssText = 'max-width:100%;border-radius:10px;margin-top:6px;border:1px solid var(--kd-b9d2f0,#b9d2f0)';
    box.innerHTML = ''; box.appendChild(img);
  }catch(e){ box.innerHTML = '<div class="err">Gagal memuat foto.</div>'; }
}
function pkCari(){ // saring kartu pinjaman berjalan menurut nama / nomor pengajuan
  const q = ($('pkCari') ? $('pkCari').value : '').trim().toLowerCase(); let n = 0;
  document.querySelectorAll('#pkPinjaman [data-cari]').forEach(e => { const ok = !q || e.dataset.cari.indexOf(q) >= 0; e.style.display = ok ? '' : 'none'; if(ok) n++; });
  const k = $('pkCariInfo'); if(k) k.innerText = q ? (n ? n + ' pinjaman ditemukan' : 'Tidak ada peminjam dengan nama tersebut.') : '';
}
function pkBatalBayar(id){ pkKirimAng({a:'batal_bayar', id}, 'Batalkan pencatatan pembayaran terakhir (angsuran dan infaq di dalamnya) untuk ' + id + '?'); }

/* --- laporan pembayaran dari anggota: lihat bukti, verifikasi --- */
function pkLaporanKartu(l){
  pkNm[l.lid] = l.nama;
  const aksi = pkBisaVerif ? `
    <textarea id="pkLA-${esc(l.lid)}" rows="2" placeholder="Komentar (wajib bila menolak)"></textarea>
    <div style="display:flex;gap:8px">
      <button class="btn" style="background:#16a34a;padding:12px;font-size:14px" onclick="pkVerif('${esc(l.lid)}','Y')">✔ Verifikasi</button>
      <button class="btn" style="background:#dc2626;padding:12px;font-size:14px" onclick="pkVerif('${esc(l.lid)}','N')">✖ Tolak</button>
    </div>` : '<p class="small">Verifikasi pembayaran hanya dapat dilakukan oleh Ketua dan Bendahara.</p>';
  return `<div class="ok" style="background:var(--kb-ffffff,#fff);margin-bottom:12px" id="lp-${esc(l.lid)}">
    <b>${esc(l.nama)}</b> <span class="small">(${esc(l.id)})</span><br>
    <span class="small">${(l.kes && l.kes.length) || l.ke ? 'Angsuran ke-' + ((l.kes && l.kes.length) ? l.kes.join(', ') : l.ke) : 'Infaq saja'}${l.infaq ? (l.ke || (l.kes && l.kes.length) ? ' + infaq ' : ' ') + pkRp(l.infaq) : ''} • <b>${pkRp(l.jumlah)}</b> • dibayar ${pkTgl(l.tgl)} • dilaporkan ${esc(l.waktu)}${l.catatan ? '<br>Catatan: ' + esc(l.catatan) : ''}</span>
    <div style="margin:8px 0"><button class="btn" style="padding:10px;font-size:13px;background:#6b7f99" onclick="pkBukti('${esc(l.lid)}')">🖼️ Lihat foto bukti</button><div id="bk-${esc(l.lid)}"></div></div>
    ${pkBisaVerif ? pkKoreksiBlok(l) : ''}${aksi}</div>`;
}
function pkKoreksiBlok(l){ // koreksi jumlah sesuai foto bukti (opsional) sebelum memverifikasi
  const s = esc(l.lid), ada = (l.kes && l.kes.length) || l.ke;
  return `<div style="margin:0 0 8px"><a href="#" class="small" style="color:var(--kf-134e8a,#134e8a);font-weight:700" onclick="pkKorBuka('${s}');return false">✏️ Koreksi jumlah sesuai bukti transfer</a>
    <div id="pkKR-${s}" style="display:none;margin-top:6px;padding:8px;border:1px dashed var(--kd-b9d2f0,#b9d2f0);border-radius:10px;background:var(--kb-f8fbff,#f8fbff)">
      <div class="small">Bila angka di foto bukti berbeda dari laporan anggota, ubah di sini lalu tekan Verifikasi. Alasan wajib diisi di kolom komentar.</div>
      <label class="small" style="margin:6px 0 0">${ada ? 'Total uang yang ditransfer = angsuran + infaq (Rp)' : 'Jumlah infaq yang ditransfer (Rp)'}</label><input type="text" inputmode="numeric" id="pkKJ-${s}" value="${fmtMoney(String(l.jumlah || 0))}" oninput="this.value=fmtMoney(this.value);pkKorHitung('${s}')" data-awal="${+l.jumlah || 0}">
      ${ada ? `<label class="small" style="margin:6px 0 0">Bagian infaq di dalamnya (Rp, boleh 0) — sudah termasuk dalam total di atas</label><input type="text" inputmode="numeric" id="pkKI-${s}" value="${fmtMoney(String(l.infaq || 0))}" oninput="this.value=fmtMoney(this.value);pkKorHitung('${s}')" data-awal="${+l.infaq || 0}">
      <div class="small" id="pkKS-${s}" style="margin-top:6px"></div>` : ''}
    </div></div>`;
}
function pkKorBuka(lid){ const e = $('pkKR-' + lid); if(e) e.style.display = e.style.display === 'none' ? 'block' : 'none'; pkKorHitung(lid); }
function pkKorUang(lid){ // -> {j, i, uang, awalUang} bagian ANGSURAN = total - infaq; awalUang = angka laporan anggota
  const kj = $('pkKJ-' + lid), ki = $('pkKI-' + lid); if(!kj || !ki) return null;
  const j = parseInt(onlyDigits(kj.value) || '0', 10), i = parseInt(onlyDigits(ki.value) || '0', 10);
  return {j, i, uang: j - i, awalUang: (+kj.dataset.awal || 0) - (+ki.dataset.awal || 0)};
}
function pkKorHitung(lid){ // ringkasan langsung: angsuran + infaq = total, dan peringatan bila angsuran yang masuk lebih kecil dari laporan
  const e = $('pkKS-' + lid), x = pkKorUang(lid); if(!e || !x) return;
  e.innerHTML = `Angsuran yang masuk: <b>${pkRp(Math.max(0, x.uang))}</b> + infaq <b>${pkRp(x.i)}</b> = total <b>${pkRp(x.j)}</b>` + (x.uang < x.awalUang ? `<div style="margin-top:4px;padding:6px 8px;border-radius:8px;background:var(--kb-fff1f0,#fff1f0);color:var(--kf-b42318,#b42318);font-weight:700">⚠️ Angsuran yang masuk ${pkRp(Math.max(0, x.uang))}, KURANG ${pkRp(x.awalUang - x.uang)} dari laporan anggota (${pkRp(x.awalUang)}). Bila total transfer di foto lebih besar, naikkan kolom TOTAL (total = angsuran + infaq), jangan hanya mengisi infaq.</div>` : '');
}
async function pkBukti(lid){
  const box = $('bk-' + lid); box.innerHTML = '<span class="small">Memuat foto...</span>';
  try{
    const r = await pkApi({a:'bukti', token:pkToken, lid});
    if(r.expired){ pkExpired(); return; }
    if(!r.ok){ box.innerHTML = `<div class="err">${esc(r.msg)}</div>`; return; }
    const img = document.createElement('img'); img.src = r.data; img.alt = 'Bukti transaksi';
    img.style.cssText = 'max-width:100%;border-radius:10px;margin-top:8px;border:1px solid var(--kd-b9d2f0,#b9d2f0)';
    box.innerHTML = ''; box.appendChild(img);
  }catch(e){ box.innerHTML = '<div class="err">Gagal memuat foto.</div>'; }
}
async function pkVerif(lid, v){
  const k = $('pkLA-' + lid).value.trim();
  if(v === 'N' && !k){ alert('Alasan penolakan wajib diisi.'); $('pkLA-' + lid).focus(); return; }
  let kor = {}, ketKor = '';
  const kr = $('pkKR-' + lid);
  if(v === 'Y' && kr && kr.style.display !== 'none'){ // koreksi jumlah dibuka: kirim bila ada yang berubah
    const kj = $('pkKJ-' + lid), ki = $('pkKI-' + lid), j = parseInt(onlyDigits(kj.value) || '0', 10), i = ki ? parseInt(onlyDigits(ki.value) || '0', 10) : j;
    if(!(j > 0)){ alert('Isi jumlah yang ditransfer.'); kj.focus(); return; }
    if(i > j){ alert('Infaq tidak boleh lebih besar dari total transfer.'); return; }
    if(j !== +kj.dataset.awal || (ki && i !== +ki.dataset.awal)){
      if(k.length < 3){ alert('Isi alasan koreksi di kolom komentar (misalnya: "sesuai bukti transfer").'); $('pkLA-' + lid).focus(); return; }
      const kx = pkKorUang(lid); if(kx && kx.uang < kx.awalUang && !await dialogKonfirmasi('⚠️ PERHATIAN: angsuran yang masuk hanya ' + pkRp(Math.max(0, kx.uang)) + ', kurang ' + pkRp(kx.awalUang - kx.uang) + ' dari laporan anggota (' + pkRp(kx.awalUang) + '). Angsuran akan tercatat SEBAGIAN.\n\nBila total transfer di foto ' + pkRp(kx.awalUang + kx.i) + ' (angsuran + infaq), batalkan lalu naikkan kolom TOTAL.\n\nTetap lanjutkan?')) return;
      kor = {jumlah: j, infaq: i}; ketKor = '\n\nJUMLAH DIKOREKSI: total ' + pkRp(j) + (ki ? ' (infaq ' + pkRp(i) + ')' : '') + ' (laporan anggota: ' + pkRp(+kj.dataset.awal) + ').';
    }
  }
  if(!await dialogKonfirmasi((v === 'Y' ? 'VERIFIKASI & catat pembayaran' : 'TOLAK laporan') + ' ' + pkNama(lid) + '?' + ketKor)) return;
  document.querySelectorAll('#lp-' + lid + ' button').forEach(b => b.disabled = true);
  try{
    const r = await pkApi(Object.assign({a:'verif_lapor', token:pkToken, lid, v, komentar:k}, kor));
    if(r.expired){ pkExpired(); return; }
    alert(r.ok ? r.msg : '❌ ' + r.msg);
  }catch(e){ alert('Gagal terhubung ke server.'); }
  pkMuat();
}

