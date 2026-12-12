// 2026-12-11 개편 시안 v2의 움직임. app.js의 실크, 커서, 자석 버튼, 음악, 움직임 토글은 그대로 두고
// 그 아래 구간의 스크롤 장면만 더한다. 움직임을 멈추면(body.motion-paused) 모든 장면이 끝 상태로 선다.
const body = document.body;
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const motionOn = () => !body.classList.contains("motion-paused");
const wide = () => innerWidth > 900;

// 01 선언: 글자를 나누고 실크 배경이 한 장처럼 이어지도록 글자마다 위치를 준다.
const manifesto = document.querySelector(".v2-manifesto");
const line = manifesto?.querySelector("[data-scrub]");
const foot = manifesto?.querySelector(".v2-manifesto-foot");
let chars = [];
if (line) {
  const label = line.textContent.replace(/\s+/g, " ").trim();
  line.setAttribute("aria-label", label);
  const nodes = [...line.childNodes];
  line.textContent = "";
  nodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      line.append(node);
      return;
    }
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        line.append(document.createTextNode(" "));
        return;
      }
      const word = document.createElement("span");
      word.className = "w";
      word.setAttribute("aria-hidden", "true");
      [...part].forEach((c) => {
        const ch = document.createElement("span");
        ch.className = "ch";
        ch.textContent = c;
        word.append(ch);
        chars.push(ch);
      });
      line.append(word);
    });
  });
}
function placeSilk() {
  if (!line) return;
  const box = line.getBoundingClientRect();
  line.style.setProperty("--bw", `${box.width}px`);
  line.style.setProperty("--bh", `${box.height}px`);
  chars.forEach((ch) => {
    const r = ch.getBoundingClientRect();
    ch.style.setProperty("--ox", `${r.left - box.left}px`);
    ch.style.setProperty("--oy", `${r.top - box.top}px`);
  });
}

// 제목을 글자 단위로 올린다. 기울임 em은 실크 채움을 지키려고 한 덩어리로 움직인다.
document.querySelectorAll("[data-split]").forEach((heading) => {
  heading.setAttribute("aria-label", heading.textContent.replace(/\s+/g, " ").trim());
  const nodes = [...heading.childNodes];
  heading.textContent = "";
  let i = 0;
  const wrap = (content) => {
    const outer = document.createElement("span");
    outer.className = "sl";
    outer.setAttribute("aria-hidden", "true");
    const inner = document.createElement("span");
    inner.className = "sc";
    inner.style.setProperty("--i", i++);
    inner.append(content);
    outer.append(inner);
    return outer;
  };
  nodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      heading.append(wrap(node));
      return;
    }
    [...node.textContent].forEach((c) => {
      heading.append(c === " " ? document.createTextNode(" ") : wrap(document.createTextNode(c)));
    });
  });
});
const splitObserver = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        splitObserver.unobserve(entry.target);
      }
    }),
  { threshold: 0.12 },
);
document.querySelectorAll("[data-split]").forEach((el) => splitObserver.observe(el));

// 02 대표 작업: 패널이 겹쳐 쌓이고, 이미지가 열리며, 포인터를 따라 살짝 움직인다.
const panels = [...document.querySelectorAll(".v2-panel")];
const media = panels.map((panel) => panel.querySelector(".v2-media"));
const clips = panels.map((panel) => panel.querySelector(".v2-media-clip"));
media.forEach((item) => {
  item.addEventListener(
    "pointermove",
    (event) => {
      if (!motionOn() || event.pointerType === "touch") return;
      const b = item.getBoundingClientRect();
      item.style.setProperty("--image-x", `${((event.clientX - b.left) / b.width - 0.5) * -6}px`);
      item.style.setProperty("--image-y", `${((event.clientY - b.top) / b.height - 0.5) * -6}px`);
    },
    { passive: true },
  );
  item.addEventListener("pointerleave", () => {
    item.style.setProperty("--image-x", "0px");
    item.style.setProperty("--image-y", "0px");
  });
});

// 작업 이미지와 띠 위에서는 커서가 VIEW 원으로 바뀐다.
const cursor = document.querySelector(".cursor");
const cursorLabel = cursor?.querySelector("span");
document.addEventListener("pointerover", (event) => {
  const target = event.target.closest?.("[data-cursor]");
  if (!cursor) return;
  cursor.classList.toggle("v2-view", Boolean(target));
  if (cursorLabel) cursorLabel.textContent = target ? target.dataset.cursor : "";
});

// 03 최근 작업: 띠를 한 번 복제해 끊김 없이 돌리고, 스크롤 속도만큼 빨라지고 기운다.
const marquees = [...document.querySelectorAll(".v2-marquee")].map((el) => {
  const track = el.querySelector(".v2-marquee-track");
  [...track.children].forEach((item) => {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
    track.append(copy);
  });
  const state = { el, track, dir: Number(el.dataset.direction) || 1, x: 0, half: 1, hover: 1, visible: false };
  el.addEventListener("pointerenter", () => (state.hovering = true));
  el.addEventListener("pointerleave", () => (state.hovering = false));
  el.addEventListener("focusin", ({ target }) => {
    state.hovering = true;
    if (target.matches(":focus-visible")) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  el.addEventListener("focusout", ({ relatedTarget }) => {
    if (el.contains(relatedTarget)) return;
    state.hovering = el.matches(":hover");
    if (motionOn()) el.scrollLeft = 0;
  });
  new IntersectionObserver(([entry]) => (state.visible = entry.isIntersecting)).observe(el);
  return state;
});
function measureMarquees() {
  marquees.forEach((m) => {
    const gap = parseFloat(getComputedStyle(m.track).columnGap) || 0;
    // 움직임을 멈추면 복제본이 숨겨지므로 원래 여섯 장의 폭으로 계산한다.
    const originals = m.track.querySelectorAll("li:not([aria-hidden])");
    m.half = (parseFloat(getComputedStyle(originals[0]).width) + gap) * originals.length;
    if (m.dir < 0 && m.x === 0) m.x = -m.half;
  });
}

// 04 숫자: 화면에 들어오면 세어 올라간다.
const counters = [...document.querySelectorAll("[data-count]")];
const factItems = [...document.querySelectorAll(".v2-facts-list li")];
let countStart = null;
if (motionOn()) {
  counters.forEach((c) => (c.textContent = "0"));
  factItems.forEach((li) => li.style.setProperty("--line", "0"));
}
const factsObserver = new IntersectionObserver(
  ([entry]) => {
    if (entry.isIntersecting && countStart === null) {
      countStart = performance.now();
      factsObserver.disconnect();
    }
  },
  { threshold: 0.125 },
);
const facts = document.querySelector(".v2-facts");
if (facts) factsObserver.observe(facts);

// 05 함께하는 일: 줄이 그어지고, 모바일에서는 화면 가운데 오면 실크가 글자를 훑는다.
const services = [...document.querySelectorAll(".v2-service")];

// 소개 사진과 작업을 보는 동안에는 헤더의 문의 버튼만 남긴다.
const guarded = [".v2-manifesto-media", ".v2-works", ".v2-sites", ".v2-recent"].map((selector) => document.querySelector(selector)).filter(Boolean);
const guardState = new Map();
const guardObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => guardState.set(entry.target, entry.isIntersecting));
  body.classList.toggle("v2-hide-floating", [...guardState.values()].some(Boolean));
});
guarded.forEach((el) => guardObserver.observe(el));

// 07 서명: 워드마크 안에서 흐르는 두 번째 실크. WebGL이 없으면 CSS 실크 그림이 남는다.
const mark = document.querySelector(".v2-signature-mark");
const signature = document.querySelector(".v2-signature");
const silk = mark ? createSilk(mark.querySelector("canvas")) : null;
const silkPointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, th: 0 };
let signatureVisible = false;
if (signature) {
  new IntersectionObserver(([entry]) => (signatureVisible = entry.isIntersecting)).observe(signature);
  signature.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      const b = mark.getBoundingClientRect();
      silkPointer.tx = (event.clientX - b.left) / b.width;
      silkPointer.ty = 1 - (event.clientY - b.top) / b.height;
      silkPointer.th = 1;
    },
    { passive: true },
  );
  signature.addEventListener("pointerleave", () => (silkPointer.th = 0));
}

function createSilk(canvas) {
  const gl = canvas?.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const vs = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
  const fs = `precision highp float;varying vec2 v;uniform sampler2D u_art;uniform vec2 u_size,u_pointer;uniform float u_time,u_hover;
    void main(){
      float aspect=u_size.x/u_size.y;
      vec2 uv=v;
      vec2 q=vec2(.30+uv.x*.66,.26+uv.y*.36);
      q.x+=sin(u_time*.05)*.035;
      q+=vec2(sin(q.y*9.+u_time*.34)*.012,cos(q.x*7.-u_time*.27)*.018);
      q+=vec2(sin(q.y*21.+u_time*.5)*.003,sin(q.x*15.+u_time*.41)*.004);
      vec2 d=(uv-u_pointer)*vec2(aspect,1.);
      float dist=length(d);
      q+=normalize(d+vec2(.0001))*sin(dist*3.2-u_time*3.4)*exp(-dist*.55)*.014*u_hover;
      vec3 c=texture2D(u_art,clamp(q,0.,1.)).rgb;
      float wave=.5+.5*sin(uv.x*5.5+uv.y*2.2+u_time*.35);
      vec3 base=mix(vec3(.56,.52,.70),vec3(.90,.87,.95),wave);
      c=max(c,base*.8);
      c+=vec3(.05,.04,.065)*pow(max(0.,sin(uv.x*2.6-u_time*.42+uv.y)),22.);
      c+=vec3(.05,.04,.07)*exp(-dist*1.4)*u_hover;
      gl_FragColor=vec4(c,1.);
    }`;
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  try {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["u_art", "u_size", "u_pointer", "u_time", "u_hover"].map((n) => [n, gl.getUniformLocation(program, n)]));
    const state = { ready: false, time: 0 };
    const image = new Image();
    image.onload = () => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      state.ready = true;
      resize();
      draw(0, 0.5, 0.5, 0);
      canvas.parentElement.classList.add("ready");
    };
    image.src = "/rebrand/assets/resonance.webp";
    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    function draw(time, px, py, hover) {
      if (!state.ready) return;
      gl.uniform2f(u.u_size, canvas.width, canvas.height);
      gl.uniform2f(u.u_pointer, px, py);
      gl.uniform1f(u.u_time, time);
      gl.uniform1f(u.u_hover, hover);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    return { state, resize, draw };
  } catch (error) {
    console.warn("Signature silk falls back to the still image.", error);
    return null;
  }
}

function measure() {
  if (motionOn()) chars.forEach((ch) => ch.style.setProperty("--p", "1"));
  placeSilk();
  measureMarquees();
  silk?.resize();
}
addEventListener("resize", measure, { passive: true });
document.fonts?.ready.then(measure);
addEventListener("load", measure);
measure();

let last = performance.now();
let lastScroll = scrollY;
let velocity = 0;
let silkTime = 0;
let wasPaused = !motionOn();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const on = motionOn();
  const vh = innerHeight;
  const raw = dt > 0 ? (scrollY - lastScroll) / dt : 0;
  lastScroll = scrollY;
  velocity += (raw - velocity) * (1 - Math.exp(-dt * 6));
  body.style.setProperty("--silk-x", on ? `${58 + Math.sin(scrollY / 700) * 14}%` : "58%");

  if (line) {
    const r = manifesto.getBoundingClientRect();
    const p = on ? clamp(-r.top / Math.max(1, r.height - vh)) : 1;
    const n = chars.length;
    chars.forEach((ch, i) => {
      const local = on ? ease(clamp((p * 1.4 - (i / n) * 0.86) * 5)) : 1;
      ch.style.setProperty("--p", local.toFixed(3));
      ch.style.setProperty("--drift", `${(p * 140).toFixed(1)}px`);
    });
    foot?.style.setProperty("--foot", on ? ease(clamp((p - 0.54) / 0.27)).toFixed(3) : "1");
    manifesto.style.setProperty("--mp", on ? p.toFixed(3) : "0.5");
  }

  panels.forEach((panel, i) => {
    const r = panel.getBoundingClientRect();
    const next = panels[i + 1];
    if (on && wide() && next) {
      const cover = clamp(1 - next.getBoundingClientRect().top / vh);
      panel.style.setProperty("--cover", ease(cover).toFixed(3));
    } else panel.style.setProperty("--cover", "0");
    const enter = wide() ? r.top / (vh * 0.85) : (r.top - vh * 0.2) / (vh * 0.6);
    const reveal = on ? 1 - ease(1 - clamp(enter)) : 0;
    clips[i]?.style.setProperty("--r", reveal.toFixed(3));
    media[i]?.style.setProperty("--lift", wide() ? reveal.toFixed(3) : "0");
    if (!on) {
      media[i]?.style.setProperty("--image-x", "0px");
      media[i]?.style.setProperty("--image-y", "0px");
    }
  });

  const narrow = !wide();
  marquees.forEach((m) => {
    if (!on) return;
    if (wasPaused && !m.el.matches(":focus-within")) m.el.scrollLeft = 0;
    m.hover = m.hovering ? 0 : m.hover + (1 - m.hover) * (1 - Math.exp(-dt * 5));
    if (!m.visible) return;
    const speed = Math.min(narrow ? 52 : 76, 22 + Math.abs(velocity) * 0.045);
    m.x -= m.dir * speed * m.hover * dt;
    if (m.x <= -m.half) m.x += m.half;
    if (m.x > 0) m.x -= m.half;
    const skew = m.hovering ? 0 : clamp(velocity * -0.0003, -0.4, 0.4) * m.dir;
    m.track.style.setProperty("--x", `${m.x.toFixed(2)}px`);
    m.track.style.setProperty("--skew", `${skew.toFixed(2)}deg`);
  });

  if (countStart !== null || !on) {
    const t = on ? clamp((now - countStart) / 1800) : 1;
    const k = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    counters.forEach((c) => (c.textContent = String(Math.round(Number(c.dataset.count) * k))));
    factItems.forEach((li, i) => li.style.setProperty("--line", clamp(k * 1.3 - i * 0.15).toFixed(3)));
  }

  services.forEach((row) => {
    const r = row.getBoundingClientRect();
    row.style.setProperty("--line", on ? ease(clamp((vh - r.top) / (vh * 0.45))).toFixed(3) : "1");
    if (!wide()) {
      const mid = r.top + r.height / 2;
      row.classList.toggle("lit", !on || (mid > vh * 0.2 && mid < vh * 0.72));
    } else row.classList.remove("lit");
  });

  if (signature) {
    const r = signature.getBoundingClientRect();
    signature.style.setProperty("--rise", on ? ease(clamp((vh - r.top) / (vh * 0.7))).toFixed(3) : "1");
    mark.style.setProperty("--rise", on ? ease(clamp((vh - r.top) / (vh * 0.7))).toFixed(3) : "1");
  }
  if (silk && signatureVisible) {
    if (on) {
      silkTime += dt;
      silkPointer.x += (silkPointer.tx - silkPointer.x) * (1 - Math.exp(-dt * 4));
      silkPointer.y += (silkPointer.ty - silkPointer.y) * (1 - Math.exp(-dt * 4));
      silkPointer.hover += (silkPointer.th - silkPointer.hover) * (1 - Math.exp(-dt * 3));
      silk.draw(silkTime, silkPointer.x, silkPointer.y, silkPointer.hover);
    } else if (!wasPaused) silk.draw(silkTime, 0.5, 0.5, 0);
  }
  wasPaused = !on;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 웹사이트 시안 칸이 화면에 들어오면 아래에서 올라온다.
const siteItems = [...document.querySelectorAll(".v2-sites-grid > li")];
const siteObserver = new IntersectionObserver(
  (entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("in");
    siteObserver.unobserve(entry.target);
  }),
  { rootMargin: "0px 0px 4% 0px" },
);
siteItems.forEach((item) => {
  if (item.getBoundingClientRect().top < innerHeight) item.classList.add("in");
  else siteObserver.observe(item);
});
document.querySelector(".v2-sites-grid")?.classList.add("reveal-ready");
