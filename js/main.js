/* ============================================================
   PORTFOLIO — main.js
   - hero: WebGL liquid pastel field / glass cards tilt /
           masked line reveal
   - scroll effects (reveal, parallax blobs, progress bar)
   ============================================================ */

(() => {
  "use strict";

  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = matchMedia("(pointer: fine)").matches;

  /* ==========================================================
     1. HERO — WebGL liquid pastel field
     domain-warped fbm noise, palette mapped mostly-white,
     pointer warps the flow locally.
     ========================================================== */

  // ローディング画面(index.html の <head> で出すかどうかを決めている)
  const root = document.documentElement;
  const introOn = root.classList.contains("is-loading");
  let siteShown = false;
  function showSite() {
    if (siteShown) return;
    siteShown = true;
    root.classList.remove("is-loading");
    history.scrollRestoration = "auto";
    setTimeout(() => document.body.classList.add("hero-in"), 80);
  }

  const glCanvas = document.getElementById("heroGL");
  const hero = document.querySelector(".hero");

  if (glCanvas && hero) {
    const gl = glCanvas.getContext("webgl", { antialias: false, depth: false, stencil: false, alpha: false });

    if (!gl) {
      glCanvas.remove(); // graceful fallback: pastel blobs behind still show
    } else {
      const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
      const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT;
uniform vec2 uMouse;
uniform vec2 uPan;
uniform sampler2D uImg;
uniform vec2 uImgSize;
uniform float uReady;
uniform sampler2D uImg0;   // ローディング画面の東京
uniform float uMix;        // 0=東京 → 1=未来の街

float bayer4(vec2 f){
  vec2 c = mod(floor(f), 4.0);
  float i = c.x + c.y * 4.0;
  if(i< 1.0) return  0.0/16.0; if(i< 2.0) return  8.0/16.0; if(i< 3.0) return  2.0/16.0; if(i< 4.0) return 10.0/16.0;
  if(i< 5.0) return 12.0/16.0; if(i< 6.0) return  4.0/16.0; if(i< 7.0) return 14.0/16.0; if(i< 8.0) return  6.0/16.0;
  if(i< 9.0) return  3.0/16.0; if(i<10.0) return 11.0/16.0; if(i<11.0) return  1.0/16.0; if(i<12.0) return  9.0/16.0;
  if(i<13.0) return 15.0/16.0; if(i<14.0) return  7.0/16.0; if(i<15.0) return 13.0/16.0; return 5.0/16.0;
}
float hash(float n){ return fract(sin(n * 91.3458) * 47453.5453); }

// 降ってくるドットの色(パステルを少しだけ濃くしたもの)
vec3 dotColor(float r){
  if(r < 0.40) return vec3(0.616, 0.722, 0.910);  // accent
  if(r < 0.70) return vec3(0.435, 0.796, 0.878);  // sky
  return vec3(0.722, 0.643, 0.906);               // lavender(ピンクは使わない)
}

// 2枚の画像は、中央のタワーと地平線が同じ位置に重なるようにそろえ、タワーを画面の左右中央に置く
const vec2 TOWER0 = vec2(0.4995, 0.4940);   // 東京タワー
const vec2 TOWER1 = vec2(0.5205, 0.5146);   // 未来の街の塔
// 画像を画面いっぱいに(はみ出す分は切る)。マウスでわずかに視差
vec2 coverUV(vec2 uv){
  float ra = uRes.x / uRes.y, ri = uImgSize.x / uImgSize.y;
  vec2 s = ra > ri ? vec2(1.0, ri / ra) : vec2(ra / ri, 1.0);
  s *= 0.87;                                   // 揺れても端が見えないよう少し拡大
  // 空を多く見せる: 画像を下にずらす。上にはみ出した分は画像の一番上の空の色が続く
  // 横長の画面では、タワーの足元まで入るように景色を少し持ち上げる
  float cy = min(0.65, 0.362 + s.y * 0.5);
  vec2 sway = vec2(sin(uT * 0.13), cos(uT * 0.09)) * vec2(0.004 * min(1.0, ra), 0.010);   // 何もしなくてもゆっくり漂う(タワーが中央から離れないよう横は小さく)
  return (uv - 0.5) * s + vec2(TOWER1.x, cy) + (uMouse - 0.5) * vec2(-0.06, 0.035) + sway + uPan;   // マウスで大きめに揺れる
}
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float gM = 1.0;                             // このドットがどちらの街か
vec3 img(vec2 uv){
  if(uMix >= 1.0) return texture2D(uImg, clamp(uv, 0.001, 0.999)).rgb;
  vec2 d = uv - TOWER1;
  // 東京はできるだけ引きで見せる(画像の端が見えないぎりぎりまで。縦長の画面ほど引ける)
  float wide = min(1.45, 0.497 / (0.036 + 0.435 * min(1.0, uRes.x / uRes.y)));
  vec2 ta = TOWER0 + d * wide;
  vec3 a = texture2D(uImg0, clamp(ta, 0.001, 0.999)).rgb;
  // 画像より上は一番上の空の色を続ける。縦すじが出ないよう、横方向だけならす
  float over = smoothstep(0.92, 1.0, ta.y);
  if(over > 0.0){
    vec2 t = vec2(ta.x, min(ta.y, 0.992));
    vec3 m = vec3(0.0);
    for(int i = -4; i <= 4; i++) m += texture2D(uImg0, clamp(t + vec2(float(i) * 0.021, 0.0), 0.001, 0.999)).rgb;
    a = mix(a, m / 9.0, over);
  }
  vec3 b = texture2D(uImg, clamp(uv, 0.001, 0.999)).rgb;
  return mix(a, b, gM);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 uv = fc / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);

  vec3 col;
  if(uReady > 0.5){
    // 背景画像を、参考画像のような「ドットのディザ + にじみ + 色ズレ」で描く
    vec2 tuv = coverUV(uv);
    vec2 px = 1.0 / uRes;
    if(uMix < 1.0){
      // 左から右へ、細い境目で東京が未来の街に置き換わる。境目は小さな四角のブロックで欠けていく
      // (一度変わったブロックは戻らないのでちらつかない)。幅は走る子の入れ替え(下の wipeWidth)とそろえる
      float w = max(0.045, 16.0 / uRes.x);
      float k = uMix * (1.0 + w) - uv.x;                     // 0〜w が境目
      vec2 cell = floor(fc / vec2(6.0, 3.0));
      gM = step(0.02 + 0.96 * h21(cell), k / w);
      // 境目のすぐ近くだけ、横の帯ごとに景色が少しずれる
      float slice = h21(vec2(floor(fc.y / 3.0), 7.0));
      tuv.x += (slice - 0.5) * 0.03 * step(0.5, slice) * step(abs(k / w - 0.5), 0.8);
    }
    float ca = 0.6 * px.x;                                   // 左右の色ズレ
    col = vec3(img(tuv + vec2(ca, 0.0)).r, img(tuv).g, img(tuv - vec2(ca, 0.0)).b);
    // 光のにじみ: 周りの明るいところをぼんやり足す
    vec3 bl = (img(tuv + px * vec2(4.0, 0.0)) + img(tuv - px * vec2(4.0, 0.0))
             + img(tuv + px * vec2(0.0, 4.0)) + img(tuv - px * vec2(0.0, 4.0))) * 0.25;
    // ここから「白っぽく淡くする」加工は未来の街だけ(gM=1)。東京は写真の色のまま、ドットだけかける
    col += max(bl - 0.62, 0.0) * 0.55 * gM;
    // サイトのパステルに少し寄せる
    col = mix(col, col * vec3(0.96, 0.95, 1.04) + vec3(0.02, 0.01, 0.04), 0.6 * gM);
    // コントラストを弱めて、白っぽく淡い背景にする
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(lum), col, mix(1.0, 0.8, gM));                           // 彩度を少し下げる
    col = mix(col, vec3(0.97, 0.97, 0.985), 0.28 * gM);            // 白を重ねて淡く
    // 右上の文字の後ろだけ、ほんのり明るくして読みやすく
    float wash = smoothstep(0.7, 0.05, distance(vec2(uv.x * asp, uv.y), vec2(0.90 * asp, 0.78)));
    col = mix(col, vec3(0.975, 0.975, 0.99), wash * 0.6 * gM);
    // 周辺減光
    col *= mix(0.94, 1.0, smoothstep(1.05, 0.35, distance(uv, vec2(0.5))));
    // 走査線(動かない)
    col *= 1.0 - 0.02 * mod(fc.y, 2.0);
    // ドットのディザで色数を減らす
    const float LVI = 14.0;
    col = floor(col * LVI + bayer4(fc)) / LVI;
  } else {
    vec3 top = vec3(0.835, 0.820, 0.945);
    vec3 mid = vec3(0.840, 0.910, 0.975);
    vec3 bot = vec3(0.992);
    float t = uv.y;
    col = t > 0.5 ? mix(mid, top, smoothstep(0.5, 1.0, t)) : mix(bot, mid, smoothstep(0.0, 0.5, t));
    const float LV = 40.0;
    col = floor(col * LV + bayer4(fc)) / LV;
  }

  // 画面に一粒だけ、上から降ってきて上半分で消えるドット。
  // 1粒が消えたら、別の場所・別の奥行きで次の1粒が降り始める。
  {
    const float P = 4.5;                               // 1粒の寿命(秒)
    float cyc = floor(uT / P);
    float ph = fract(uT / P);
    float z = h21(vec2(cyc, 2.7));                     // 奥行き(0=奥, 1=手前)
    float sz = z > 0.5 ? 4.0 : 3.0;                    // 手前は少し大きい(1マス=2px)
    vec2 par = floor((uMouse - 0.5) * uRes * mix(0.004, 0.07, z * z));
    float x = floor(mix(0.08, 0.92, h21(vec2(cyc, 1.3))) * uRes.x);
    float y = floor(uRes.y * (0.97 - ph * mix(0.35, 0.55, z)));   // 1マスずつカクッと落ちる
    vec2 d = fc + par - vec2(x, y);
    if(d.x >= 0.0 && d.x < sz && d.y >= 0.0 && d.y < sz){
      float life = floor(3.99 * (1.0 - smoothstep(0.55, 1.0, ph))) / 3.0;   // 段階的に消える
      float a = mix(0.8, 1.0, z) * life;
      col = mix(col, mix(dotColor(h21(vec2(cyc, 5.9))), vec3(1.0), 0.45), a);   // 空の上でも見えるよう明るめに
    }
  }

  gl_FragColor = vec4(min(col, vec3(0.992)), 1.0);
}`;

      function shader(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      }
      const prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aLoc = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(aLoc);
      gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);

      const uRes = gl.getUniformLocation(prog, "uRes");
      const uT = gl.getUniformLocation(prog, "uT");
      const uMouse = gl.getUniformLocation(prog, "uMouse");
      const uPan = gl.getUniformLocation(prog, "uPan");
      const uImgSize = gl.getUniformLocation(prog, "uImgSize");
      const uReady = gl.getUniformLocation(prog, "uReady");
      gl.uniform1i(gl.getUniformLocation(prog, "uImg"), 0);
      gl.uniform1f(uReady, 0);
      const uMix = gl.getUniformLocation(prog, "uMix");
      gl.uniform1i(gl.getUniformLocation(prog, "uImg0"), 1);
      gl.uniform1f(uMix, introOn ? 0 : 1);

      // 背景画像を読み込んでテクスチャにする
      const loaded = { tokyo: false, city: false, fonts: false };
      const toTexture = (image, unit) => {
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);   // 縮小時のギザギザ(モアレ)を防ぐ。画像は1024x1024
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform2f(uImgSize, image.naturalWidth, image.naturalHeight);   // 2枚とも正方形
      };
      const heroImg = new Image();
      heroImg.decoding = "async";
      heroImg.onload = () => {
        toTexture(heroImg, 0);
        loaded.city = true;
        if (!intro || intro.noTokyo) gl.uniform1f(uReady, 1);
        if (!running) frame(performance.now());
      };
      heroImg.src = "assets/hero_city.webp";   // Heroはトップページにだけある

      /* ---------- ローディング画面 → Hero ----------
         1. 今の東京の街を、Heroと同じドットの表現で見せる(数字は実際の読み込み具合)
         2. 読み込みが済んだら、タワーを起点にドット単位で未来の街に置き換わる
         3. 途中から名前とメニューが現れて、そのまま Hero になる */
      const MIN_SHOW = 3200, MAX_WAIT = 8000, MORPH = 2400;
      let intro = introOn ? { start: performance.now(), shown: 0, morph: 0, noTokyo: false } : null;
      if (intro) {
        window.introStarted = true;
        const tokyo = new Image();
        tokyo.onload = () => {
          toTexture(tokyo, 1);
          loaded.tokyo = true;
          if (intro) { intro.start = performance.now(); gl.uniform1f(uReady, 1); }
        };
        tokyo.onerror = () => { if (intro) { intro.noTokyo = loaded.tokyo = true; gl.uniform1f(uMix, 1); if (loaded.city) gl.uniform1f(uReady, 1); } };
        tokyo.src = "assets/loading_tokyo.webp?v=2";
        document.fonts.ready.then(() => { loaded.fonts = true; });
        // 読み込み中はスクロールさせない
        const hold = (e) => { if (root.classList.contains("is-loading")) e.preventDefault(); };
        window.addEventListener("wheel", hold, { passive: false });
        window.addEventListener("touchmove", hold, { passive: false });
        intro.release = () => { window.removeEventListener("wheel", hold); window.removeEventListener("touchmove", hold); };
        history.scrollRestoration = "manual";
        window.scrollTo(0, 0);
        // 万一描画が進まなくても、必ずサイトを表示する
        setTimeout(showSite, MAX_WAIT + MORPH + 1500);
      }
      const loaderNum = document.getElementById("loaderNum");
      const loaderBar = document.getElementById("loaderBar");

      // 走る子も、街の境目が通りすぎるのに合わせて左から右へ入れ替える
      const wipeWidth = () => Math.max(0.045, 16 / glCanvas.width);
      const runnerNow = document.querySelector(".runner-now");
      const runnerNext = document.querySelector(".marquee-runner");
      function swapRunner(e) {
        if (!root.classList.contains("is-swapping")) return;
        const a = runnerNow.getBoundingClientRect(), b = runnerNext.getBoundingClientRect();
        const w = wipeWidth();
        const dot = a.width / 72;   // ドット絵の1マスずつ進める
        const x = Math.round((e * (1 + w) - w / 2) * glCanvas.clientWidth / dot) * dot;
        const cut = (v, w) => Math.min(Math.max(v, 0), w);
        runnerNow.style.clipPath = `inset(0 0 0 ${cut(x - a.left, a.width)}px)`;
        runnerNext.style.clipPath = `inset(0 ${cut(b.right - x, b.width)}px 0 0)`;
      }

      // ローディング中だけ、名前から「今の自分」へ矢印を伸ばす(Hero では消える)
      if (intro) {
        const hero = document.querySelector(".hero");
        const lines = [...document.querySelectorAll(".hero-name .line-inner")];
        const NS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("class", "name-arrow");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = '<rect width="5" height="5"/><path class="name-arrow-line" pathLength="1"/><path class="name-arrow-tip" d="M0 0 -10 -5.5V5.5Z"/>';
        const [dot, line, tip] = svg.children;
        const place = () => {
          if (!root.classList.contains("is-loading")) return;
          const h = hero.getBoundingClientRect(), r = runnerNow.getBoundingClientRect();
          const last = lines[lines.length - 1].getBoundingClientRect();
          const left = Math.min(...lines.map((el) => el.getBoundingClientRect().left));
          hero.style.setProperty("--name-w", `${last.right - left}px`);   // LOADING のバーを名前の幅にそろえ、線と重ならないように
          const x0 = Math.round(left - h.left - 8), y0 = Math.round(last.top + last.height / 2 - h.top);
          const x2 = Math.round(r.left - h.left + r.width * 0.29 - 1);            // 顔に当たる位置
          const y2 = Math.round(r.bottom - h.top - r.width * 0.78);               // 頭の高さ(GIF は正方形)
          const x1 = Math.min(x0 - (h.width < 640 ? 10 : 18), x2 - 30);   // スマホは中央の東京タワーに重ならないよう名前に寄せる
          dot.setAttribute("x", x0 - 2.5); dot.setAttribute("y", y0 - 2.5);
          line.setAttribute("d", `M${x0} ${y0}H${x1}V${y2}H${x2 - 8}`);
          tip.setAttribute("transform", `translate(${x2} ${y2})`);
        };
        hero.append(svg);
        document.fonts.ready.then(() => { place(); svg.classList.add("is-on"); });
        window.addEventListener("resize", place);
      }

      function stepIntro(now) {
        const t = now - intro.start;
        if (!intro.morph) {
          const real = loaded.tokyo * 0.25 + loaded.city * 0.5 + loaded.fonts * 0.25;
          const goal = Math.min(real, Math.max(t, 0) / MIN_SHOW);
          intro.shown = Math.max(intro.shown, Math.min(goal, intro.shown + 0.03));   // 数字は飛ばさず、戻さない
          loaderNum.textContent = String(Math.round(intro.shown * 100)).padStart(3, "0");
          loaderBar.style.transform = `scaleX(${intro.shown})`;
          if (intro.shown >= 0.995) {
            intro.morph = now;
            if (root.classList.contains("is-loading")) root.classList.add("is-swapping");
            root.classList.add("is-morphing");
          }
          else if (t > MAX_WAIT) showSite();   // 回線がとても遅いときは先に文字を出し、街は読み込めしだい切り替える
          return;
        }
        const p = Math.min((now - intro.morph) / MORPH, 1);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        if (!intro.noTokyo) gl.uniform1f(uMix, p >= 1 ? 1 : e * 0.999);
        swapRunner(e);
        if (p > 0.72) showSite();   // 文字は右上にあるので、そこが未来の街に変わるころに出す
        if (p >= 1) {
          intro.release(); intro = null;
          root.classList.remove("is-morphing", "is-swapping");
          runnerNow.style.clipPath = runnerNext.style.clipPath = "";
        }
      }

      let clock = 0, lastNow = performance.now();   // 止まっている間は進めない(再開時に景色が飛ばないように)
      // スマホ: スワイプで景色を動かす量(画像に対する割合)。x=横スワイプ、y=ページのスクロール
      let panX = 0, panY = 0, tPanX = 0, tPanY = 0;
      let mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5;
      let running = false, rafId = null;

      function resize() {
        const rect = glCanvas.getBoundingClientRect();
        // ドット絵調: 1ドット=PIXEL CSSピクセルの低解像度で描き、CSSで拡大する
        const PIXEL = 2;
        glCanvas.width = Math.max(1, Math.ceil(rect.width / PIXEL));
        glCanvas.height = Math.max(1, Math.ceil(rect.height / PIXEL));
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      }

      function frame(now) {
        mx += (tmx - mx) * 0.05;
        my += (tmy - my) * 0.05;
        gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
        clock += Math.min(Math.max(now - lastNow, 0), 50) / 1000;
        lastNow = now;
        panX += (tPanX - panX) * 0.14;
        panY += (tPanY - panY) * 0.14;
        gl.uniform1f(uT, clock);
        gl.uniform2f(uMouse, mx, my);
        gl.uniform2f(uPan, panX, panY);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      function loop(now) {
        rafId = null;
        if (intro) stepIntro(now);
        frame(now);
        // Heroが見えている間はずっと、それより下ではスワイプの動きが落ち着くまで描く
        const moving = Math.abs(tPanX - panX) + Math.abs(tPanY - panY) > 0.0004;
        if (running || moving || intro) wake();
      }
      function wake() {
        if (rafId === null && !document.hidden) rafId = requestAnimationFrame(loop);
      }

      /* スマホの動き:
         縦スワイプ → ページと同じ向きに、景色もゆっくり上下する(奥にあるので動きは小さい)
         横スワイプ → 指の向きに街が左右に動き、画像の端で止まる */
      function setupSwipe() {
        // 画面に映る範囲(シェーダーの coverUV と同じ計算)から、端が見えない限界を出す
        const view = () => {
          const ra = glCanvas.width / glCanvas.height;   // 画像は正方形
          const sx = 0.87 * Math.min(1, ra), sy = 0.87 * Math.min(1, 1 / ra);
          return { sx, maxX: Math.max(0, 0.4795 - sx / 2 - 0.015), maxY: Math.min(0.19, Math.max(0, 0.65 - sy / 2 - 0.012)) };
        };
        const clampX = (x) => { const m = view().maxX; return Math.min(m, Math.max(-m, x)); };

        const onPageScroll = () => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          const p = Math.min(1, Math.max(0, window.scrollY / Math.max(max, 1)));
          tPanY = -view().maxY * Math.pow(p, 0.6);   // 最初のほうほど大きめに動く
          wake();
        };
        window.addEventListener("scroll", onPageScroll, { passive: true });
        window.addEventListener("resize", () => { tPanX = clampX(tPanX); onPageScroll(); });
        onPageScroll();

        let sx0 = 0, sy0 = 0, lastX = 0, lastT = 0, vx = 0, dir = "";
        window.addEventListener("touchstart", (e) => {
          // タグの横スライドなど、自分で横に動く部分では反応しない
          dir = e.touches.length > 1 || e.target.closest?.(".tag-list, dialog, [role='dialog']") ? "off" : "";
          sx0 = lastX = e.touches[0].clientX;
          sy0 = e.touches[0].clientY;
          lastT = e.timeStamp;
          vx = 0;
        }, { passive: true });
        window.addEventListener("touchmove", (e) => {
          if (dir === "off" || dir === "y") return;
          const { clientX: x, clientY: y } = e.touches[0];
          if (!dir) {
            if (Math.hypot(x - sx0, y - sy0) < 8) return;
            dir = Math.abs(x - sx0) > Math.abs(y - sy0) ? "x" : "y";
            if (dir === "y") return;
          }
          const move = (-(x - lastX) / window.innerWidth) * view().sx * 0.8;
          vx = move / Math.max(e.timeStamp - lastT, 8);
          lastX = x;
          lastT = e.timeStamp;
          tPanX = clampX(tPanX + move);
          wake();
        }, { passive: true });
        window.addEventListener("touchend", (e) => {
          if (dir === "x" && e.timeStamp - lastT < 80) { tPanX = clampX(tPanX + vx * 140); wake(); }   // はらった勢いで少し流れる
          dir = "off";
        }, { passive: true });
      }

      resize();
      // サイズ変更でキャンバスが消えるので、止まっていても1枚描き直す
      window.addEventListener("resize", () => { resize(); if (!running) frame(performance.now()); });

      if (REDUCED) {
        clock = 24;
        frame(performance.now()); // one static frame
      } else {
        hero.addEventListener(
          "pointermove",
          (e) => {
            if (e.pointerType === "touch") return;   // 指の動きは下のスワイプ処理で扱う
            const r = glCanvas.getBoundingClientRect();
            tmx = (e.clientX - r.left) / r.width;
            tmy = 1 - (e.clientY - r.top) / r.height;
          },
          { passive: true }
        );
        new IntersectionObserver(
          (entries) => {
            running = entries[0].isIntersecting && !document.hidden;
            if (running) wake();
          },
          { threshold: 0.02 }
        ).observe(hero);   // 街は画面に固定。Heroが見えている間だけ動かし、それ以外は最後の1枚のまま止める
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) {
            running = false;
            cancelAnimationFrame(rafId);
            rafId = null;
          } else {
            running = hero.getBoundingClientRect().bottom > 0;
            wake();
          }
        });
        if (!FINE) setupSwipe();
      }
    }
  }


  /* ---------- masked line reveal ---------- */
  if (!window.introStarted) showSite();   // ローディング画面があるときは、街が切り替わる途中で出す


  /* ==========================================================
     3. WORK DETAIL MODAL
     tapping a work/project card opens a detail panel; the
     "サイトを見る" link only shows up when data-url is set.
     ========================================================== */

  const workModal = document.getElementById("workModal");
  if (workModal) {
    const modalTitle = document.getElementById("workModalTitle");
    const modalMeta = document.getElementById("workModalMeta");
    const modalDesc = document.getElementById("workModalDesc");
    const modalTags = document.getElementById("workModalTags");
    const modalLink = document.getElementById("workModalLink");
    let lastFocused = null;

    function openWorkModal(card) {
      modalTitle.textContent = card.dataset.title || "";
      modalMeta.textContent = card.dataset.meta || "";
      modalDesc.textContent = card.dataset.desc || "";

      modalTags.innerHTML = "";
      const tags = (card.dataset.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
      tags.forEach((tag) => {
        const span = document.createElement("span");
        span.textContent = tag;
        modalTags.appendChild(span);
      });

      if (card.dataset.url) {
        modalLink.href = card.dataset.url;
        modalLink.classList.remove("is-hidden");
      } else {
        modalLink.removeAttribute("href");
        modalLink.classList.add("is-hidden");
      }

      lastFocused = document.activeElement;
      workModal.classList.add("is-open");
      workModal.setAttribute("aria-hidden", "false");
      workModal.querySelector(".work-modal-close").focus();
    }

    function closeWorkModal() {
      workModal.classList.remove("is-open");
      workModal.setAttribute("aria-hidden", "true");
      if (lastFocused) lastFocused.focus();
    }

    document.querySelectorAll(".work-card").forEach((card) => {
      card.addEventListener("click", () => {
        // data-page があるカードは専用の詳細ページへ、無ければ簡易モーダル
        if (card.dataset.page) {
          window.location.href = card.dataset.page;
          return;
        }
        openWorkModal(card);
      });
    });
    workModal.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", closeWorkModal);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && workModal.classList.contains("is-open")) closeWorkModal();
    });
  }

  /* ==========================================================
     4. SCROLL EFFECTS
     ========================================================== */

  /* ---------- split section titles into letters ---------- */
  document.querySelectorAll("[data-split]").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    // data-split-words: 単語の途中(ハイフンの前後など)で改行しないよう、単語ごとにまとめる
    const byWord = el.hasAttribute("data-split-words");
    let target = el;
    [...text].forEach((ch, i) => {
      if (byWord) {
        if (ch === " ") {
          el.appendChild(document.createTextNode(" "));
          target = el;
          return;
        }
        if (target === el) {
          target = document.createElement("span");
          target.className = "split-word";
          el.appendChild(target);
        }
      }
      const span = document.createElement("span");
      span.className = "ch";
      span.style.setProperty("--i", i);
      span.textContent = ch === " " ? "\u00A0" : ch;
      target.appendChild(span);
    });
  });

  /* ---------- IntersectionObserver: reveal + title split-in ---------- */
  function markRevealed(el) {
    el.classList.add(el.hasAttribute("data-split") ? "split-in" : "in");
  }
  // shrinking list of not-yet-revealed elements, kept in sync with the
  // IntersectionObserver so the scroll safety-net below never has to
  // re-query the DOM.
  const pendingReveal = [...document.querySelectorAll(".reveal, [data-split]")];
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        markRevealed(entry.target);
        io.unobserve(entry.target);
        const idx = pendingReveal.indexOf(entry.target);
        if (idx !== -1) pendingReveal.splice(idx, 1);
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -40px 0px" }
  );
  pendingReveal.forEach((el) => io.observe(el));

  /* ---------- UIのこだわり: marker→callout lines follow actual layout at any width ---------- */
  const wpUiRows = document.querySelectorAll(".wp-ui-row");
  const syncWpUiLines = () => {
    wpUiRows.forEach((row) => {
      const svg = row.querySelector(".wp-ui-lines");
      if (!svg) return;
      const rowRect = row.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${rowRect.width} ${rowRect.height}`);
      svg.querySelectorAll("line").forEach((line) => {
        const suffix = line.className.baseVal.match(/wp-ui-line-(\w)/);
        const marker = row.querySelector(suffix ? `.wp-ui-marker-${suffix[1]}` : ".wp-ui-marker");
        const callout = row.querySelector(suffix ? `.wp-ui-callout-${suffix[1]}` : ".wp-ui-callout");
        if (!marker || !callout) return;
        const mRect = marker.getBoundingClientRect();
        const cRect = callout.getBoundingClientRect();
        line.setAttribute("x1", mRect.left + mRect.width / 2 - rowRect.left);
        line.setAttribute("y1", mRect.top + mRect.height / 2 - rowRect.top);
        line.setAttribute("x2", cRect.left - rowRect.left);
        line.setAttribute("y2", cRect.top + 20 - rowRect.top);
      });
    });
  };
  if (wpUiRows.length) {
    syncWpUiLines();
    window.addEventListener("resize", syncWpUiLines);
    window.addEventListener("load", syncWpUiLines);
  }

  /* ---------- progress bar + parallax blobs ---------- */
  const progressBar = document.getElementById("progressBar");
  const blobs = document.querySelectorAll(".blob");
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.width = `${(y / Math.max(max, 1)) * 100}%`;
      blobs.forEach((b) => {
        b.style.transform = `translateY(${y * parseFloat(b.dataset.speed || 0.15)}px)`;
      });
      if (wpUiRows.length) syncWpUiLines();
      // safety net: a fast flick-scroll or an instant anchor jump (reduced-motion)
      // can skip an element's viewport crossing between two frames, so the
      // IntersectionObserver never fires and it stays permanently hidden.
      // Iterates a shrinking cached list instead of re-querying the DOM,
      // and becomes a no-op once every element has revealed.
      for (let i = pendingReveal.length - 1; i >= 0; i--) {
        const el = pendingReveal[i];
        if (el.getBoundingClientRect().top < window.innerHeight) {
          markRevealed(el);
          io.unobserve(el);
          pendingReveal.splice(i, 1);
        }
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- projects: 残りの作品を開く / 閉じる ---------- */
  const worksAll = document.getElementById("worksAll");
  const worksMore = document.getElementById("worksMore");
  if (worksAll && worksMore) {
    const setOpen = (open) => {
      worksMore.hidden = !open;
      worksAll.setAttribute("aria-expanded", String(open));
      worksAll.querySelector("span").textContent = open ? "Close" : "All Projects";
      // 作品ページから戻ったときも開いたままにする
      try { sessionStorage.setItem("worksOpen", open ? "1" : ""); } catch (e) { /* 保存できなくても動く */ }
      onScroll();
    };
    let wasOpen = "";
    try { wasOpen = sessionStorage.getItem("worksOpen"); } catch (e) { /* 同上 */ }
    if (wasOpen) setOpen(true);
    worksAll.addEventListener("click", () => {
      const open = worksMore.hidden;
      const before = worksAll.getBoundingClientRect().top;
      setOpen(open);
      // 閉じたときは、ボタンが画面の同じ位置に残るようにする
      if (!open) window.scrollBy({ top: worksAll.getBoundingClientRect().top - before, behavior: "instant" });
    });
  }

  /* ---------- marquee: pixel-exact loop distance (avoids drift/jump) ---------- */
  const marqueeTrack = document.querySelector(".marquee-track");
  if (marqueeTrack) {
    const syncMarqueeShift = () => {
      const first = marqueeTrack.querySelector("span");
      if (first) marqueeTrack.style.setProperty("--marquee-shift", `${first.getBoundingClientRect().width}px`);
    };
    syncMarqueeShift();
    window.addEventListener("resize", syncMarqueeShift);
  }

  /* ---------- about photo: crossfade between portraits ---------- */
  const aboutPhotoImgs = document.querySelectorAll("#aboutPhoto .about-photo-img");
  if (aboutPhotoImgs.length > 1 && !REDUCED) {
    let activeIndex = 0;
    setInterval(() => {
      aboutPhotoImgs[activeIndex].classList.remove("is-active");
      activeIndex = (activeIndex + 1) % aboutPhotoImgs.length;
      aboutPhotoImgs[activeIndex].classList.add("is-active");
    }, 4000);
  }

  /* ---------- hobby tags: tap to reveal a one-line note ---------- */
  const HOBBY_NOTE_TOOL_ICONS = {
    claude: '<span class="tool-icon tool-claude" title="Claude"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#d97757" d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg></span>',
    codex: '<span class="tool-icon tool-codex" title="Codex"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.503 0H4.496A4.496 4.496 0 000 4.496v15.007A4.496 4.496 0 004.496 24h15.007A4.496 4.496 0 0024 19.503V4.496A4.496 4.496 0 0019.503 0z" fill="#fff"/><path d="M9.064 3.344a4.578 4.578 0 012.285-.312c1 .115 1.891.54 2.673 1.275.01.01.024.017.037.021a.09.09 0 00.043 0 4.55 4.55 0 013.046.275l.047.022.116.057a4.581 4.581 0 012.188 2.399c.209.51.313 1.041.315 1.595a4.24 4.24 0 01-.134 1.223.123.123 0 00.03.115c.594.607.988 1.33 1.183 2.17.289 1.425-.007 2.71-.887 3.854l-.136.166a4.548 4.548 0 01-2.201 1.388.123.123 0 00-.081.076c-.191.551-.383 1.023-.74 1.494-.9 1.187-2.222 1.846-3.711 1.838-1.187-.006-2.239-.44-3.157-1.302a.107.107 0 00-.105-.024c-.388.125-.78.143-1.204.138a4.441 4.441 0 01-1.945-.466 4.544 4.544 0 01-1.61-1.335c-.152-.202-.303-.392-.414-.617a5.81 5.81 0 01-.37-.961 4.582 4.582 0 01-.014-2.298.124.124 0 00.006-.056.085.085 0 00-.027-.048 4.467 4.467 0 01-1.034-1.651 3.896 3.896 0 01-.251-1.192 5.189 5.189 0 01.141-1.6c.337-1.112.982-1.985 1.933-2.618.212-.141.413-.251.601-.33.215-.089.43-.164.646-.227a.098.098 0 00.065-.066 4.51 4.51 0 01.829-1.615 4.535 4.535 0 011.837-1.388zm3.482 10.565a.637.637 0 000 1.272h3.636a.637.637 0 100-1.272h-3.636zM8.462 9.23a.637.637 0 00-1.106.631l1.272 2.224-1.266 2.136a.636.636 0 101.095.649l1.454-2.455a.636.636 0 00.005-.64L8.462 9.23z" fill="url(#codexGrad)"/><defs><linearGradient id="codexGrad" x1="12" x2="12" y1="3" y2="21"><stop stop-color="#B1A7FF"/><stop offset=".5" stop-color="#7A9DFF"/><stop offset="1" stop-color="#3941FF"/></linearGradient></defs></svg></span>',
  };
  document.querySelectorAll(".hobby-tag-btn").forEach((btn) => {
    const li = btn.closest("li");
    const note = document.createElement("span");
    note.className = "hobby-note";
    note.textContent = btn.dataset.note || "";
    const toolKeys = (btn.dataset.noteTools || "").split(",").map((k) => k.trim()).filter(Boolean);
    if (toolKeys.length) {
      const icons = document.createElement("span");
      icons.className = "hobby-note-icons";
      icons.innerHTML = toolKeys.map((key) => HOBBY_NOTE_TOOL_ICONS[key] || "").join("");
      note.appendChild(icons);
    }
    li.appendChild(note);
    btn.addEventListener("click", () => {
      const isOpen = li.classList.contains("is-open");
      document.querySelectorAll(".hobby-tags li.is-open").forEach((el) => el.classList.remove("is-open"));
      if (!isOpen) {
        note.style.setProperty("--note-shift", "0px");
        li.classList.add("is-open");
        const margin = 16;
        const rect = note.getBoundingClientRect();
        let shift = 0;
        if (rect.left < margin) shift = margin - rect.left;
        else if (rect.right > window.innerWidth - margin) shift = (window.innerWidth - margin) - rect.right;
        if (shift !== 0) note.style.setProperty("--note-shift", `${shift}px`);
      }
    });
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".hobby-tags")) {
      document.querySelectorAll(".hobby-tags li.is-open").forEach((el) => el.classList.remove("is-open"));
    }
  });

  /* ---------- about policy: slow down handwritten video ---------- */
  const policyVideo = document.getElementById("policyVideo");
  if (policyVideo) {
    const setRate = () => { policyVideo.playbackRate = 0.4; };
    setRate();
    policyVideo.addEventListener("loadeddata", setRate);
    policyVideo.addEventListener("play", setRate);
  }
})();
