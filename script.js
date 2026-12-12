(() => {
  "use strict";

  const root = document.documentElement;
  const isTouch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

  /* ------------------------------------------------------------------------
     1. Live Hai Phong Clock & Greeting
     ------------------------------------------------------------------------ */
  const clockEl = document.getElementById("hp-clock");
  const greetingEl = document.getElementById("greeting-text");

  function updateClock() {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
    const hour = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        hour12: false,
      }).format(now)
    );

    if (clockEl) {
      clockEl.textContent = timeStr;
      clockEl.setAttribute("datetime", now.toISOString());
    }
    if (greetingEl) {
      if (hour >= 5 && hour < 11) greetingEl.textContent = "Sáng trong lành";
      else if (hour >= 11 && hour < 14) greetingEl.textContent = "Trưa nhẹ nắng";
      else if (hour >= 14 && hour < 18) greetingEl.textContent = "Chiều thoáng gió";
      else if (hour >= 18 && hour < 23) greetingEl.textContent = "Tối chill nhé";
      else greetingEl.textContent = "Đêm thật yên";
    }
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* ------------------------------------------------------------------------
     2. Toast Helper & Soft Synthesized Paper-Turn Rustle
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
  }

  let sfxCtx = null;
  function playPaperRustle(forward) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === "suspended") sfxCtx.resume();

      const now = sfxCtx.currentTime;
      const dur = 0.2;
      const len = Math.floor(sfxCtx.sampleRate * dur);
      const buf = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.16;
      }

      const src = sfxCtx.createBufferSource();
      src.buffer = buf;
      const filter = sfxCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(forward ? 950 : 1450, now);
      filter.frequency.exponentialRampToValueAtTime(forward ? 1850 : 800, now + dur);
      filter.Q.value = 1.1;

      const gain = sfxCtx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(sfxCtx.destination);
      src.start(now);
    } catch {
      // Ignore blocked audio context
    }
  }

  /* ------------------------------------------------------------------------
     3. Four-Season 3D Multi-Page Book Controller
        Page 0: Cover | 1: Spring (TikTok) | 2: Summer (Facebook)
        Page 3: Autumn (Steam) | 4: Winter (Discord)
     ------------------------------------------------------------------------ */
  const SEASONS = [
    { key: "cover", label: "Bìa · Cuộn hoặc bấm để lật từng mùa", themeColor: "#edf4f6" },
    { key: "spring", label: "Mùa Xuân — TikTok Dora...♫", themeColor: "#fdf2f6" },
    { key: "summer", label: "Mùa Hạ — Facebook Nguyễn Khánh Duy", themeColor: "#e8f5fc" },
    { key: "autumn", label: "Mùa Thu — Steam Dora...♫", themeColor: "#fcf2e6" },
    { key: "winter", label: "Mùa Đông — Discord dora395", themeColor: "#ecf2fc" },
  ];

  const bookStage = document.getElementById("book-stage");
  const bookShell = document.getElementById("book-shell");
  const pageBase = document.querySelector(".page-base");
  const leaves = Array.from(document.querySelectorAll(".book-leaf")).sort(
    (a, b) => Number(a.dataset.leaf) - Number(b.dataset.leaf)
  );
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const indicatorEl = document.getElementById("page-indicator");
  const coverTrigger = document.getElementById("cover-trigger");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  let currentPage = 0;
  const leafZTimers = new Map();

  function applyBookState(targetPage, playSound = true) {
    const clamped = Math.max(0, Math.min(SEASONS.length - 1, targetPage));
    const prevPage = currentPage;
    const dirForward = clamped >= prevPage;
    if (clamped !== prevPage && playSound) {
      playPaperRustle(dirForward);
    }
    currentPage = clamped;

    const season = SEASONS[currentPage];
    root.setAttribute("data-season", season.key);
    if (themeMeta) themeMeta.setAttribute("content", season.themeColor);
    if (bookStage) bookStage.setAttribute("data-open", String(currentPage > 0));

    // Update 3D leaf rotation, true Z-depth, visibility, and active hit-testing faces
    // Always keep the active right page above the active left page in Z so Chromium 3D hit-testing never steals clicks.
    leaves.forEach((leaf, idx) => {
      const wasFlipped = idx < prevPage;
      const flipped = idx < currentPage;
      const isActiveRight = idx === currentPage;
      const isActiveLeft = idx === currentPage - 1;
      const isBuried = !isActiveRight && !isActiveLeft;

      let finalZ;
      let finalDepth;
      if (isActiveRight) {
        finalZ = "30";
        finalDepth = 14;
      } else if (isActiveLeft) {
        finalZ = "25";
        finalDepth = 10;
      } else if (flipped) {
        finalZ = String(10 + idx);
        finalDepth = 2 + idx;
      } else {
        finalZ = String(15 + (leaves.length - idx));
        finalDepth = 2 + (leaves.length - idx);
      }

      const frontFace = leaf.querySelector(".leaf-face--front");
      const backFace = leaf.querySelector(".leaf-face--back");

      leaf.classList.remove("is-buried");
      leaf.classList.toggle("is-flipped", flipped);
      if (frontFace) frontFace.classList.toggle("is-interactive", isActiveRight);
      if (backFace) backFace.classList.toggle("is-interactive", isActiveLeft);
      clearTimeout(leafZTimers.get(idx));

      if (wasFlipped !== flipped) {
        const turnOrder = dirForward ? leaves.length - idx : idx;
        leaf.style.zIndex = String(40 + turnOrder);
        leaf.style.setProperty("--leaf-z", `${18 + turnOrder * 2}px`);
        const t = setTimeout(() => {
          leaf.style.zIndex = finalZ;
          leaf.style.setProperty("--leaf-z", `${finalDepth}px`);
          if (isBuried) leaf.classList.add("is-buried");
        }, 460);
        leafZTimers.set(idx, t);
      } else {
        leaf.style.zIndex = finalZ;
        leaf.style.setProperty("--leaf-z", `${finalDepth}px`);
        if (isBuried) {
          const t = setTimeout(() => {
            leaf.classList.add("is-buried");
          }, 460);
          leafZTimers.set(idx, t);
        }
      }
    });

    if (pageBase) {
      const isBaseActive = currentPage === leaves.length;
      pageBase.classList.toggle("is-interactive", isBaseActive);
      pageBase.style.zIndex = isBaseActive ? "30" : "5";
      pageBase.style.setProperty("--base-z", isBaseActive ? "14px" : "0px");
    }

    if (prevBtn) prevBtn.disabled = currentPage === 0;
    if (nextBtn) {
      nextBtn.disabled = currentPage === SEASONS.length - 1;
      nextBtn.querySelector("span").textContent = currentPage === 0 ? "Lật mở" : "Trang sau";
    }
    if (indicatorEl) indicatorEl.textContent = season.label;

    if (ambient) ambient.setSeason(season.key);
  }

  // Click bindings: Cover, tabs, prev/next buttons, in-page navigation
  if (coverTrigger) {
    coverTrigger.addEventListener("click", () => applyBookState(1, true));
    coverTrigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        applyBookState(1, true);
      }
    });
  }

  document.querySelectorAll("[data-page]").forEach((el) => {
    el.addEventListener("click", () => applyBookState(Number(el.dataset.page), true));
  });

  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", () => {
      const delta = el.dataset.nav === "next" ? 1 : -1;
      applyBookState(currentPage + delta, true);
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", () => applyBookState(currentPage - 1, true));
  if (nextBtn) nextBtn.addEventListener("click", () => applyBookState(currentPage + 1, true));

  // Keyboard arrows
  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "ArrowRight") applyBookState(currentPage + 1, true);
    else if (e.key === "ArrowLeft") applyBookState(currentPage - 1, true);
  });

  // Debounced mouse wheel flip (smooth 1-page turn per scroll gesture)
  let wheelLocked = false;
  window.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaY) < 18 || wheelLocked) return;
      wheelLocked = true;
      if (e.deltaY > 0 && currentPage < SEASONS.length - 1) applyBookState(currentPage + 1, true);
      else if (e.deltaY < 0 && currentPage > 0) applyBookState(currentPage - 1, true);
      setTimeout(() => {
        wheelLocked = false;
      }, 480);
    },
    { passive: true }
  );

  // Touch horizontal swipe on mobile
  let touchStartX = 0;
  let touchStartY = 0;
  window.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  window.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) applyBookState(currentPage + 1, true);
        else applyBookState(currentPage - 1, true);
      }
    },
    { passive: true }
  );

  // Subtle 3D tilt on pointer move
  if (bookShell && !isTouch) {
    window.addEventListener("pointermove", (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      bookShell.style.setProperty("--tilt-y", `${(nx * 3.5).toFixed(2)}deg`);
      bookShell.style.setProperty("--tilt-x", `${(-ny * 3).toFixed(2)}deg`);
    });
  }

  /* ------------------------------------------------------------------------
     4. Copy Buttons, Heart Counter & Interactive Seasonal Spark Triggers
     ------------------------------------------------------------------------ */
  function fallbackCopy(val) {
    const tmp = document.createElement("textarea");
    tmp.value = val;
    tmp.setAttribute("readonly", "");
    tmp.style.position = "fixed";
    tmp.style.opacity = "0";
    document.body.appendChild(tmp);
    tmp.select();
    try {
      document.execCommand("copy");
    } catch {
      // Ignore copy fallback failure
    }
    tmp.remove();
  }

  document.querySelectorAll(".copy-trigger").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const val = btn.dataset.copy;
      const label = btn.dataset.label || "nội dung";
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await Promise.race([
            navigator.clipboard.writeText(val),
            new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 250)),
          ]);
        } else {
          fallbackCopy(val);
        }
      } catch {
        fallbackCopy(val);
      }
      showToast(`Đã sao chép ${label}`);
    });
  });

  const heartCountEl = document.getElementById("heart-count");
  let heartCount = Number(localStorage.getItem("dora-hearts") || "395");
  if (heartCountEl) heartCountEl.textContent = String(heartCount);

  const tiktokHeartBtn = document.getElementById("tiktok-heart-btn");
  if (tiktokHeartBtn) {
    tiktokHeartBtn.addEventListener("click", () => {
      heartCount += 1;
      localStorage.setItem("dora-hearts", String(heartCount));
      if (heartCountEl) heartCountEl.textContent = String(heartCount);
    });
  }

  document.querySelectorAll("[data-spark]").forEach((el) => {
    const fire = (e) => {
      const rect = el.getBoundingClientRect();
      const x = e && e.clientX ? e.clientX : rect.left + rect.width / 2;
      const y = e && e.clientY ? e.clientY : rect.top + rect.height / 2;
      if (ambient) ambient.burst(x, y, el.dataset.spark || SEASONS[currentPage].key);
      if (el.dataset.msg) showToast(el.dataset.msg);
    };
    el.addEventListener("click", fire);
    if (el.getAttribute("role") === "button") {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          fire(null);
        }
      });
    }
  });

  /* ------------------------------------------------------------------------
     5. Four-Season Ambient Canvas + Paper Airplane Cursor Follower & Trail
     ------------------------------------------------------------------------ */
  const planeEl = document.getElementById("paper-plane");
  const planeToggle = document.getElementById("plane-toggle");
  const wishPlaneBtn = document.getElementById("wish-plane-btn");

  let planeEnabled = !isTouch;
  if (planeToggle) planeToggle.setAttribute("aria-pressed", String(planeEnabled));

  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let planeX = mouseX - 24;
  let planeY = mouseY + 18;
  let planeAngle = -0.35;
  let hasMovedMouse = false;

  if (!isTouch) {
    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!hasMovedMouse) {
        hasMovedMouse = true;
        planeX = mouseX - 24;
        planeY = mouseY + 18;
        if (planeEnabled && planeEl) planeEl.classList.add("is-visible");
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });

    window.addEventListener("pointerdown", (e) => {
      if (!planeEnabled || !planeEl) return;
      planeEl.classList.remove("is-rolling");
      void planeEl.offsetWidth;
      planeEl.classList.add("is-rolling");
      if (ambient) ambient.burst(e.clientX, e.clientY, SEASONS[currentPage].key, 8);
    });
  }

  if (planeToggle) {
    planeToggle.addEventListener("click", () => {
      planeEnabled = !planeEnabled;
      planeToggle.setAttribute("aria-pressed", String(planeEnabled));
      if (planeEl) planeEl.classList.toggle("is-visible", planeEnabled && hasMovedMouse);
      showToast(planeEnabled ? "Đã bật máy bay giấy theo chuột ✈" : "Đã ẩn máy bay giấy");
    });
  }

  function createAmbientEngine() {
    const canvas = document.getElementById("ambient-canvas");
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");

    let w = 0;
    let h = 0;
    let season = "cover";
    let particles = [];
    let bursts = [];
    let trail = [];
    let flyers = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticle(s, randomY) {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -18,
        size: s === "winter" ? 2 + Math.random() * 3.4 : 4 + Math.random() * 5,
        vx: s === "summer" ? (Math.random() - 0.5) * 0.45 : -0.35 + Math.random() * 0.9,
        vy: s === "summer" ? -0.22 - Math.random() * 0.35 : 0.55 + Math.random() * 0.95,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.035,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.45,
      };
    }

    function setSeason(nextSeason) {
      season = nextSeason;
      const count = season === "cover" ? 24 : 38;
      particles = Array.from({ length: count }, () => makeParticle(season, true));
    }

    function burst(x, y, s, count = 14) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const spd = 1.4 + Math.random() * 3.2;
        bursts.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 1,
          size: 3.2 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          season: s,
        });
      }
    }

    function launchWishPlane() {
      const startY = h * (0.28 + Math.random() * 0.44);
      flyers.push({
        x: -40,
        y: startY,
        vx: 5.4 + Math.random() * 2.2,
        vy: -1.1 - Math.random() * 1.1,
        wave: Math.random() * Math.PI * 2,
        pts: [],
      });
    }

    function drawShape(x, y, size, rot, s, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;

      if (s === "spring") {
        // Cherry blossom petal
        ctx.fillStyle = "#f29ab6";
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === "summer") {
        // Sunbeam golden mote
        ctx.fillStyle = "#f6c453";
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === "autumn") {
        // Maple leaf silhouette
        ctx.fillStyle = "#df7838";
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.75, 0);
        ctx.lineTo(0, size * 0.9);
        ctx.lineTo(-size * 0.75, 0);
        ctx.closePath();
        ctx.fill();
      } else if (s === "winter") {
        // Soft snowflake dot with subtle halo
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(124, 140, 248, 0.45)";
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Breeze petal/speck for cover
        ctx.fillStyle = "#8ebcc2";
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.65, size * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);

      // 1. Update cursor paper airplane physics & contrail
      if (planeEnabled && hasMovedMouse && planeEl) {
        const dx = mouseX - planeX;
        const dy = mouseY - planeY;
        const dist = Math.hypot(dx, dy);

        // Smooth glide trailing just behind cursor so it never blocks clicks
        const targetX = dist > 26 ? mouseX - (dx / dist) * 24 : planeX;
        const targetY = dist > 26 ? mouseY - (dy / dist) * 24 : planeY;
        const vx = (targetX - planeX) * 0.14;
        const vy = (targetY - planeY) * 0.14;
        planeX += vx;
        planeY += vy;

        const speed = Math.hypot(vx, vy);
        if (speed > 0.35) {
          const desired = Math.atan2(vy, vx);
          let diff = desired - planeAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          planeAngle += diff * 0.18;

          if (trail.length === 0 || Math.hypot(planeX - trail[trail.length - 1].x, planeY - trail[trail.length - 1].y) > 7) {
            trail.push({ x: planeX, y: planeY, life: 1 });
            if (trail.length > 28) trail.shift();
          }
        }

        const deg = (planeAngle * 180) / Math.PI;
        planeEl.style.transform = `translate3d(${planeX.toFixed(1)}px, ${planeY.toFixed(1)}px, 0) rotate(${deg.toFixed(1)}deg)`;
      }

      // Draw fading dashed air-trail behind the paper plane
      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = "round";
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          p1.life -= 0.028;
          if (p1.life <= 0) continue;
          ctx.strokeStyle = `rgba(100, 116, 139, ${(p1.life * 0.28).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, p1.life * 2.2);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        trail = trail.filter((t) => t.life > 0.02);
        ctx.restore();
      }

      // 2. Ambient seasonal particles
      for (const p of particles) {
        p.phase += 0.02;
        p.x += p.vx + Math.sin(p.phase) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;

        if (p.y > h + 20) {
          p.y = -18;
          p.x = Math.random() * w;
        } else if (p.y < -20) {
          p.y = h + 16;
          p.x = Math.random() * w;
        }
        if (p.x > w + 20) p.x = -16;
        if (p.x < -20) p.x = w + 16;

        drawShape(p.x, p.y, p.size, p.rot, season, p.alpha);
      }

      // 3. Click burst particles
      for (const b of bursts) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.05;
        b.life -= 0.022;
        b.rot += 0.07;
        if (b.life > 0) drawShape(b.x, b.y, b.size, b.rot, b.season, b.life * 0.9);
      }
      bursts = bursts.filter((b) => b.life > 0);

      // 4. Bonus "Thả giấc mơ" paper planes flying across the sky
      for (const f of flyers) {
        f.wave += 0.08;
        f.x += f.vx;
        f.y += f.vy + Math.sin(f.wave) * 0.7;
        f.pts.push({ x: f.x, y: f.y });
        if (f.pts.length > 26) f.pts.shift();

        ctx.save();
        ctx.strokeStyle = "rgba(100, 116, 139, 0.25)";
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        f.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();

        const ang = Math.atan2(f.vy + Math.cos(f.wave) * 0.5, f.vx);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(ang);
        ctx.fillStyle = getComputedStyle(root).getPropertyValue("--plane-color").trim() || "#3d7a82";
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-12, -9);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      flyers = flyers.filter((f) => f.x < w + 80 && f.y > -80);

      requestAnimationFrame(frame);
    }

    resize();
    setSeason("cover");
    window.addEventListener("resize", resize);
    requestAnimationFrame(frame);

    return { setSeason, burst, launchWishPlane };
  }

  const ambient = createAmbientEngine();
  applyBookState(0, false);

  if (wishPlaneBtn) {
    wishPlaneBtn.addEventListener("click", () => {
      if (ambient) ambient.launchWishPlane();
      showToast("Đã thả một chiếc máy bay giấy mang giấc mơ ✈✨");
    });
  }

  /* ------------------------------------------------------------------------
     6. Real Music Player: "Ấn Nút Nhớ... Thả Giấc Mơ" — Sơn Tùng M-TP
        Powered by YouTube IFrame Player API (videoId: aTKQHlIG-BM)
     ------------------------------------------------------------------------ */
  const YT_VIDEO_ID = "aTKQHlIG-BM";
  const musicPill = document.getElementById("music-pill");
  const musicToggle = document.getElementById("music-toggle");
  const musicStatus = document.getElementById("music-status");
  const eqBars = document.getElementById("eq-bars");
  const volumeSlider = document.getElementById("music-volume");

  let ytPlayer = null;
  let ytReady = false;
  let ytScriptRequested = false;
  let wantPlay = true;
  let userPaused = false;
  let isMusicPlaying = false;
  let waitingForGesture = false;

  function setMusicUI(playing, statusText) {
    isMusicPlaying = playing;
    if (musicPill) musicPill.classList.toggle("is-playing", playing);
    if (musicToggle) musicToggle.setAttribute("aria-pressed", String(playing));
    if (eqBars) eqBars.classList.toggle("is-playing", playing);
    if (musicStatus && statusText) musicStatus.textContent = statusText;
  }

  function unlockAudioOnFirstGesture() {
    if (userPaused || !wantPlay || !ytReady || !ytPlayer) return;
    if (isMusicPlaying && !waitingForGesture && !ytPlayer.isMuted()) return;
    const vol = volumeSlider ? Number(volumeSlider.value) : 55;
    waitingForGesture = false;
    try {
      ytPlayer.unMute();
      ytPlayer.setVolume(vol);
      ytPlayer.playVideo();
    } catch {
      // Ignore player state errors
    }
  }

  ["pointerdown", "click", "keydown", "touchstart", "wheel"].forEach((ev) => {
    window.addEventListener(ev, unlockAudioOnFirstGesture, { passive: true });
  });

  function loadYouTubeAPI() {
    if (ytScriptRequested) return;
    ytScriptRequested = true;
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }

  window.onYouTubeIframeAPIReady = () => {
    ytPlayer = new window.YT.Player("yt-player", {
      height: "2",
      width: "2",
      videoId: YT_VIDEO_ID,
      playerVars: {
        autoplay: 1,
        controls: 0,
        loop: 1,
        playlist: YT_VIDEO_ID,
        playsinline: 1,
        rel: 0,
      },
      events: {
        onReady: (e) => {
          ytReady = true;
          const vol = volumeSlider ? Number(volumeSlider.value) : 55;
          if (!wantPlay || userPaused) return;
          e.target.unMute();
          e.target.setVolume(vol);
          e.target.playVideo();

          // If browser autoplay policy blocks unmuted playback on first visit, pre-buffer muted
          // and unmute seamlessly on the very first tap/click/scroll anywhere on the page.
          setTimeout(() => {
            if (userPaused || !wantPlay || !ytPlayer) return;
            const st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
            if (st !== window.YT.PlayerState.PLAYING) {
              waitingForGesture = true;
              ytPlayer.mute();
              ytPlayer.playVideo();
              setMusicUI(false, "Sơn Tùng M-TP · Chạm bất kỳ đâu để bật tiếng");
            }
          }, 700);
        },
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.PLAYING) {
            if (ytPlayer && ytPlayer.isMuted()) {
              waitingForGesture = true;
              setMusicUI(false, "Sơn Tùng M-TP · Chạm bất kỳ đâu để bật tiếng");
            } else {
              waitingForGesture = false;
              setMusicUI(true, "Sơn Tùng M-TP · Đang phát");
            }
          } else if (e.data === window.YT.PlayerState.PAUSED) {
            setMusicUI(false, "Sơn Tùng M-TP · Đã tạm dừng");
          } else if (e.data === window.YT.PlayerState.BUFFERING) {
            if (musicStatus) musicStatus.textContent = "Đang tải giai điệu...";
          } else if (e.data === window.YT.PlayerState.ENDED) {
            e.target.playVideo();
          }
        },
        onError: () => {
          setMusicUI(false, "Bấm biểu tượng ↗ để mở nhạc");
          showToast("Trình duyệt chặn phát nhúng — bấm nút ↗ để mở trên YouTube");
        },
      },
    });
  };

  if (musicToggle) {
    musicToggle.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (!ytReady) {
        wantPlay = !wantPlay;
        userPaused = !wantPlay;
        if (wantPlay) {
          setMusicUI(false, "Đang kết nối YouTube...");
          loadYouTubeAPI();
        } else {
          setMusicUI(false, "Sơn Tùng M-TP · Đã tạm dừng");
        }
        return;
      }

      if (isMusicPlaying && !waitingForGesture) {
        wantPlay = false;
        userPaused = true;
        ytPlayer.pauseVideo();
      } else {
        wantPlay = true;
        userPaused = false;
        waitingForGesture = false;
        ytPlayer.unMute();
        ytPlayer.setVolume(volumeSlider ? Number(volumeSlider.value) : 55);
        ytPlayer.playVideo();
      }
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", () => {
      const v = Number(volumeSlider.value);
      if (ytReady && ytPlayer && typeof ytPlayer.setVolume === "function") {
        if (v > 0 && ytPlayer.isMuted()) ytPlayer.unMute();
        ytPlayer.setVolume(v);
      }
    });
  }

  // Load YouTube IFrame API immediately so autoplay starts as fast as possible
  loadYouTubeAPI();
})();
