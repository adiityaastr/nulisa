/* Gerak situs Caldera. Tanpa pustaka. Halaman tetap utuh bila berkas ini tidak berjalan. */
(function () {
  "use strict";
  var akar = document.documentElement;
  var sistemGelap = matchMedia("(prefers-color-scheme: dark)");
  var gelap = function () { return akar.dataset.tema ? akar.dataset.tema === "gelap" : sistemGelap.matches; };
  var ubahTema = [];

  // Tema
  var tombolTema = document.getElementById("tema");
  function labelTema() { tombolTema.setAttribute("aria-label", gelap() ? "Ganti ke tema terang" : "Ganti ke tema gelap"); }
  labelTema();
  tombolTema.addEventListener("click", function () {
    var baru = gelap() ? "terang" : "gelap";
    function terap() {
      akar.dataset.tema = baru;
      labelTema();
      ubahTema.forEach(function (f) { f(); });
    }
    try { localStorage.setItem("tema", baru); } catch (e) { /* penyimpanan ditutup: tema berlaku di halaman ini saja */ }
    if (document.startViewTransition) document.startViewTransition(terap); else terap();
  });
  sistemGelap.addEventListener("change", function () { labelTema(); ubahTema.forEach(function (f) { f(); }); });

  var menu = document.getElementById("menu");
  menu.addEventListener("click", function (e) { if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover(); });

  // Logo Caldera: digambar ulang saat disorot, memantul saat ditekan
  document.querySelectorAll(".merek,.ikon-app,.inti").forEach(function (l) {
    var selesai;
    function main(kelas, lama) {
      clearTimeout(selesai);
      l.classList.remove("gambar", "tekan");
      void l.offsetWidth; // mulai lagi dari awal
      l.classList.add(kelas);
      selesai = setTimeout(function () { l.classList.remove(kelas); }, lama);
    }
    l.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") main("gambar", 850); });
    l.addEventListener("focus", function () { if (l.matches(":focus-visible")) main("gambar", 850); });
    l.addEventListener("pointerdown", function () { main("tekan", 500); });
    // Di halaman depan, logo kembali ke atas tanpa memuat ulang supaya geraknya tidak terpotong
    l.addEventListener("click", function (e) {
      var ini = function (p) { return p.replace(/index\.html$/, ""); };
      if (!l.href || e.ctrlKey || e.metaKey || e.shiftKey || ini(l.pathname) !== ini(location.pathname)) return;
      e.preventDefault();
      history.replaceState(null, "", location.pathname);
      scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Salin kode
  document.querySelectorAll("[data-salin]").forEach(function (b) {
    b.addEventListener("click", function () {
      var kabar = document.getElementById("kabar");
      var kode = b.parentNode.querySelector("code");
      function gagal() {
        getSelection().selectAllChildren(kode);
        kabar.textContent = "Belum tersalin. Teksnya sudah dipilih, tekan Ctrl+C.";
        kabar.classList.remove("sembunyi");
      }
      if (!navigator.clipboard) return gagal();
      navigator.clipboard.writeText(kode.textContent).then(function () {
        kabar.textContent = "Tersalin.";
        kabar.classList.remove("sembunyi");
      }, gagal);
    });
  });

  // Peraga yang bergerak sekali saat terlihat
  if ("IntersectionObserver" in window) {
    var lihat = new IntersectionObserver(function (L) {
      L.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("tampak"); lihat.unobserve(e.target); } });
    }, { threshold: 0.35 });
    akar.classList.add("js");
    document.querySelectorAll("[data-lihat]").forEach(function (e) { lihat.observe(e); });
  }

  // Video: diunduh dan diputar hanya saat terlihat. Tombol pemutar muncul bila tidak bisa berjalan sendiri.
  var hemat = navigator.connection && navigator.connection.saveData;
  var sempit = matchMedia("(max-width:680px)");
  document.querySelectorAll("video.putar").forEach(function (v) {
    var awalan = v.dataset.temaVideo, terlihat = false, sendiri = !hemat && "IntersectionObserver" in window;
    function main() {
      var p = v.play();
      if (p) p.catch(function (e) { if (e.name !== "AbortError") v.controls = true; });
    }
    // Video pembuka punya versi terang dan gelap; pergantiannya melanjutkan dari detik yang sama
    function pilih() {
      var baru = awalan + (gelap() ? "-gelap-" : "-terang-") + (sempit.matches ? "ponsel" : "1600") + ".mp4";
      if (v.getAttribute("src") === baru) return;
      var detik = v.currentTime;
      v.src = baru;
      if (detik) v.addEventListener("loadedmetadata", function () { v.currentTime = detik; }, { once: true });
      if (terlihat) main();
    }
    if (awalan) { pilih(); ubahTema.push(pilih); sempit.addEventListener("change", pilih); }
    if (!sendiri) return;
    v.muted = true;
    v.controls = false;
    function amati() {
      new IntersectionObserver(function (L) {
        terlihat = L[L.length - 1].isIntersecting;
        if (terlihat) main(); else v.pause();
      }, { threshold: 0.2 }).observe(v);
    }
    // Halaman tampil lebih dulu, video menyusul
    if (document.readyState === "complete") amati(); else addEventListener("load", amati);
  });

  // Adegan gulir dimuat paling akhir, dan tidak dimuat bila pengunjung menghemat data
  function muatAdegan() {
    if (hemat || window.gsap) return;
    var s = document.createElement("script");
    s.src = "aset/adegan.js";
    document.head.append(s);
  }
  function setelahTampil() { if ("requestIdleCallback" in window) requestIdleCallback(muatAdegan, { timeout: 1200 }); else setTimeout(muatAdegan, 300); }
  if (document.readyState === "complete") setelahTampil(); else addEventListener("load", setelahTampil);

  // Kawah: shader di belakang pembuka
  var tempat = document.querySelector("[data-kawah]");
  if (!tempat) return;
  var kanvas = tempat.querySelector("canvas"), cincin = tempat.querySelector(".cincin");
  var gl = !hemat && kanvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return;

  var V = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var F = [
    "precision mediump float;",
    "uniform vec2 pusat,arah;uniform float jari,waktu,luap,skala;uniform vec3 a,b,c,api;uniform float kuat;",
    "float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "void main(){",
    // satuan: jari-jari luar cincin = 1, y ke atas
    "vec2 q=(gl_FragCoord.xy*skala-pusat)/jari;float r=length(q);",
    // jarak ke busur; celahnya di kanan atas seperti logo
    "float d=(q.x>0.&&q.y>0.)?min(length(q-vec2(.826,0.)),length(q-vec2(0.,.826))):abs(r-.826);",
    "vec2 u=q*3.2;float g=n(u+vec2(waktu*.10,-waktu*.16));g=n(u*1.4+g*2.2+vec2(-waktu*.07,waktu*.12));",
    "float tepi=.174+(g-.5)*(.012+.10*luap);",
    "float isi=smoothstep(tepi+.006,tepi-.006,d);",
    "vec3 w=mix(c,b,smoothstep(-1.,0.,q.y));w=mix(w,a,smoothstep(0.,1.,q.y));",
    // urat bara mengalir di badan cincin, lebih terang di dekat penunjuk
    "float urat=pow(1.-abs(g-.5)*2.,5.);float dekat=exp(-dot(q-arah,q-arah)*9.);",
    "float nyala=urat*(.30+.7*luap+.55*dekat)*kuat*smoothstep(-.95,.2,q.y);",
    "w=mix(w,api,clamp(nyala,0.,.85));",
    // pijar lembut di sekitar tepi
    "float pijar=exp(-max(d-tepi,0.)*7.)*(.16+.35*luap)*kuat*(1.-isi);",
    // percikan yang naik saat meluap
    "vec2 s=vec2(q.x*16.,q.y*16.-waktu*1.6);vec2 k=floor(s);float z=h(k);vec2 t=fract(s)-.5-vec2(z-.5,h(k+7.)-.5)*.6;",
    "float bara=step(.93,z)*smoothstep(.10,.0,length(t))*luap*smoothstep(.75,.2,d);",
    "float al=clamp(isi*.88+pijar+bara,0.,1.);",
    "vec3 o=w*isi*.88+a*pijar+api*bara;",
    // butiran halus supaya gradasinya tidak bergaris
    "float butir=(h(gl_FragCoord.xy)-.5)/128.;",
    "gl_FragColor=vec4(o+butir,al+butir);}"
  ].join("\n");

  function buat(jenis, teks) { var s = gl.createShader(jenis); gl.shaderSource(s, teks); gl.compileShader(s); return s; }
  var prog, U = {};
  // Penyusunan shader diserahkan ke latar belakang bila browser bisa, supaya halaman tidak tersendat
  function susun(lanjut) {
    var ext = gl.getExtension("KHR_parallel_shader_compile");
    prog = gl.createProgram();
    gl.attachShader(prog, buat(gl.VERTEX_SHADER, V));
    gl.attachShader(prog, buat(gl.FRAGMENT_SHADER, F));
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    (function tunggu() {
      if (gl.isContextLost()) return;
      if (ext && !gl.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR)) return setTimeout(tunggu, 30);
      lanjut();
    })();
  }
  function siap() {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ["pusat", "arah", "jari", "waktu", "luap", "skala", "a", "b", "c", "api", "kuat"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    return true;
  }

  var kualitas = 0.7, lebar = 0, tinggi = 0, geo = null;
  function ukur() {
    var k = kanvas.getBoundingClientRect(), c = cincin.getBoundingClientRect();
    if (!k.width) return;
    lebar = k.width; tinggi = k.height;
    var skala = Math.min(kualitas, 1100 / lebar);
    var w = Math.round(lebar * skala), t = Math.round(tinggi * skala);
    if (kanvas.width !== w || kanvas.height !== t) { kanvas.width = w; kanvas.height = t; gl.viewport(0, 0, w, t); }
    geo = { x: c.left - k.left + c.width / 2, y: k.bottom - (c.top + c.height / 2), r: c.width / 2 };
    gl.uniform2f(U.pusat, geo.x, geo.y);
    gl.uniform1f(U.jari, geo.r);
    gl.uniform1f(U.skala, lebar / w);
  }
  function warna() {
    var g = gelap();
    function v(u, h) { gl.uniform3f(u, parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4), 16) / 255); }
    v(U.a, g ? "7A58E4" : "C9B8FA"); v(U.b, g ? "3A2580" : "DDD2FC"); v(U.c, g ? "120D22" : "F1ECFE");
    v(U.api, g ? "C4B0FF" : "A184F2");
    // di layar sempit teks berada di atas cincin, jadi nyalanya diredupkan
    gl.uniform1f(U.kuat, (g ? 0.85 : 0.6) * (lebar < 700 ? 0.45 : 1));
  }

  var waktu = 0, lalu = 0, id = 0, terlihat = true, px = 0, py = 0.9, tx = 0, ty = 0.9, contoh = [];
  function gambar() {
    gl.uniform1f(U.waktu, waktu);
    gl.uniform1f(U.luap, Math.exp(-waktu * 0.75)); // meluap di awal, lalu tenang
    gl.uniform2f(U.arah, px, py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function putar(t) {
    id = 0;
    var beda = lalu ? t - lalu : 16;
    lalu = t;
    waktu += Math.min(beda, 50) / 1000;
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    gambar();
    // Komputer yang kewalahan mendapat resolusi lebih rendah
    if (contoh && contoh.push(beda) >= 50) {
      var tengah = contoh.sort(function (m, n) { return m - n; })[25];
      contoh = [];
      if (tengah > 24) {
        if (kualitas > 0.4) { kualitas = 0.35; ukur(); } else contoh = null;
      } else contoh = null;
    }
    jalan();
  }
  function jalan() { if (geo && !id && terlihat && !document.hidden) id = requestAnimationFrame(putar); }
  function henti() { if (id) cancelAnimationFrame(id); id = 0; lalu = 0; }
  function mulai() { susun(tampilkan); }
  function tampilkan() {
    if (!siap()) { tempat.classList.remove("hidup"); return; }
    ukur(); warna(); gambar();
    tempat.classList.add("hidup");
    jalan();
  }

  document.addEventListener("visibilitychange", function () { if (document.hidden) henti(); else jalan(); });
  new IntersectionObserver(function (L) { terlihat = L[L.length - 1].isIntersecting; if (terlihat) jalan(); else henti(); }).observe(kanvas);
  new ResizeObserver(function () { if (geo && !gl.isContextLost()) { ukur(); gambar(); } }).observe(kanvas);
  ubahTema.push(function () { if (geo && !gl.isContextLost()) { warna(); gambar(); } });
  tempat.addEventListener("pointermove", function (e) {
    if (!geo || e.pointerType === "touch") return;
    tx = (e.pageX - geo.x) / geo.r; ty = (tinggi - e.pageY - geo.y) / geo.r;
  }, { passive: true });
  kanvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); henti(); tempat.classList.remove("hidup"); });
  kanvas.addEventListener("webglcontextrestored", mulai);
  // Halaman tampil dulu, shader menyusul
  if ("requestIdleCallback" in window) requestIdleCallback(mulai, { timeout: 600 }); else setTimeout(mulai, 100);
})();
