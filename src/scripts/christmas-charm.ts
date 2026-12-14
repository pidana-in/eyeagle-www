import { onScroll } from "./scroll-ticker";
import type { AnimationItem } from "lottie-web";

type Flake = { x: number; y: number; radius: number; speed: number; phase: number; rotation: number; spin: number; opacity: number; settles: boolean };
type Shelf = { element: HTMLElement; x: number; y: number; width: number; height: number; roof: Float32Array; snow: Float32Array; visible: boolean };

const BIN = 3;
const MAX_HEADING_DEPTH = 4;
const MAX_GROUND_DEPTH = 17;

/** Local seasonal artwork and snowfall; the Lottie player loads on demand. */
export function initChristmasCharm() {
  const root = document.querySelector<HTMLElement>("[data-christmas-charm]");
  const canvas = root?.querySelector<HTMLCanvasElement>("[data-christmas-snow]");
  const santa = root?.querySelector<HTMLElement>("[data-christmas-santa]");
  const toggle = root?.querySelector<HTMLButtonElement>("[data-christmas-toggle]");
  const label = root?.querySelector<HTMLElement>("[data-christmas-label]");
  if (!root || !canvas || !santa || !toggle || !label) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  // Draw the crystal once, then reuse the small sprite for every flake.
  const crystal = document.createElement("canvas");
  crystal.width = crystal.height = 64;
  const crystalContext = crystal.getContext("2d");
  if (!crystalContext) return;
  crystalContext.translate(32, 32);
  crystalContext.lineCap = "round";
  crystalContext.lineJoin = "round";
  crystalContext.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    crystalContext.save();
    crystalContext.rotate(arm * Math.PI / 3);
    crystalContext.moveTo(0, 0);
    crystalContext.lineTo(0, -26);
    for (const branch of [12, 20]) {
      crystalContext.moveTo(-6, -branch + 5);
      crystalContext.lineTo(0, -branch);
      crystalContext.lineTo(6, -branch + 5);
    }
    crystalContext.restore();
  }
  crystalContext.strokeStyle = "rgba(109,139,153,0.4)";
  crystalContext.lineWidth = 4;
  crystalContext.stroke();
  crystalContext.strokeStyle = "#fffefa";
  crystalContext.lineWidth = 2.8;
  crystalContext.stroke();

  const today = new Date();
  const preview = new URLSearchParams(location.search).get("christmas");
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 5);
  if (preview === "off" || (!inSeason && preview !== "on")) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let enabled = true;
  try { enabled = sessionStorage.getItem("eyeagle-christmas") !== "off"; } catch { /* Storage is optional. */ }
  let width = innerWidth;
  let height = innerHeight;
  let ground = new Float32Array(Math.ceil(width / BIN) + 1);
  let flakes: Flake[] = [];
  let shelves: Shelf[] = [];
  let frame = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let nextSanta = 4500;
  let santaAnimation: Animation | undefined;
  let santaPlayer: AnimationItem | undefined;
  let santaLoading: Promise<void> | undefined;
  const santaFetch = new AbortController();
  let reverse = false;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  let geometryDirty = true;

  const makeFlake = (scatter = false): Flake => {
    const near = Math.random() > 0.35;
    return { x: Math.random() * width, y: scatter ? Math.random() * height : -8 - Math.random() * 80,
      radius: near ? 6 + Math.random() * 4 : 2.4 + Math.random() * 2.4,
      speed: near ? 28 + Math.random() * 28 : 15 + Math.random() * 16,
      rotation: Math.random() * Math.PI * 2, spin: (Math.random() > 0.5 ? 1 : -1) * (0.1 + Math.random() * 0.2),
      phase: Math.random() * Math.PI * 2, opacity: near ? 0.65 + Math.random() * 0.3 : 0.25 + Math.random() * 0.25, settles: near };
  };

  // Rasterize just the heading lettering, once after fonts load. This gives
  // snow real letter tops to land on instead of invisible heading rectangles.
  const makeShelf = (element: HTMLElement): Shelf | undefined => {
    const rect = element.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8 || rect.width > 1600 || rect.height > 500) return;
    const mask = document.createElement("canvas");
    mask.width = Math.ceil(rect.width);
    mask.height = Math.ceil(rect.height);
    const pen = mask.getContext("2d", { willReadFrequently: true });
    if (!pen) return;
    pen.fillStyle = "#000";
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const style = getComputedStyle(parent);
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      for (let index = 0; index < (node.textContent?.length ?? 0); index++) {
        const char = node.textContent![index];
        if (!char.trim()) continue;
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const box = range.getBoundingClientRect();
        const metrics = pen.measureText(char);
        const ascent = metrics.fontBoundingBoxAscent ?? Number.parseFloat(style.fontSize) * 0.8;
        const descent = metrics.fontBoundingBoxDescent ?? Number.parseFloat(style.fontSize) * 0.2;
        const baseline = box.top - rect.top + (box.height - ascent - descent) / 2 + ascent;
        pen.fillText(char, box.left - rect.left, baseline);
      }
    }
    const pixels = pen.getImageData(0, 0, mask.width, mask.height).data;
    const roof = new Float32Array(Math.ceil(rect.width / BIN) + 1).fill(-1);
    for (let bin = 0; bin < roof.length; bin++) {
      const x = Math.min(mask.width - 1, bin * BIN);
      for (let y = 0; y < mask.height; y++) {
        if (pixels[(y * mask.width + x) * 4 + 3] > 100) { roof[bin] = y; break; }
      }
    }
    return { element, x: rect.left, y: rect.top, width: rect.width, height: rect.height,
      roof, snow: new Float32Array(roof.length), visible: false };
  };

  const measure = () => {
    for (const shelf of shelves) {
      const rect = shelf.element.getBoundingClientRect();
      shelf.x = rect.left;
      shelf.y = rect.top;
      // Heading reveals use transforms/opacity. Ignore them until revealed.
      const revealing = shelf.element.closest<HTMLElement>("[data-reveal]");
      const showing = !revealing || Number(getComputedStyle(revealing).opacity) > 0.95;
      shelf.visible = showing && rect.bottom > 85 && rect.top < height && rect.width > 0;
    }
    geometryDirty = false;
  };

  const resize = () => {
    const nextWidth = innerWidth;
    const widthChanged = nextWidth !== width;
    width = nextWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (widthChanged || !flakes.length) {
      ground = new Float32Array(Math.ceil(width / BIN) + 1);
      for (let i = 0; i < ground.length; i++) ground[i] = 1.5 + Math.sin(i * 0.035) * 0.7;
      flakes = Array.from({ length: width < 600 ? 42 : 85 }, () => makeFlake(true));
      shelves = Array.from(document.querySelectorAll<HTMLElement>("main h1, main h2"))
        .slice(0, 24).map(makeShelf).filter((shelf): shelf is Shelf => Boolean(shelf));
    }
    geometryDirty = true;
    if (!canRun()) draw(false, 0);
  };

  const deposit = (pile: Float32Array, bin: number, maxDepth: number, amount: number) => {
    for (let offset = -2; offset <= 2; offset++) {
      const index = bin + offset;
      if (index < 0 || index >= pile.length) continue;
      pile[index] = Math.min(maxDepth, pile[index] + amount * (1 - Math.abs(offset) / 3));
    }
  };

  const updateFlake = (flake: Flake, delta: number) => {
    const oldY = flake.y;
    flake.phase += delta * 0.55;
    flake.rotation += delta * flake.spin;
    flake.x += (5 + Math.sin(flake.phase) * 9) * delta;
    flake.y += flake.speed * delta;
    if (flake.x > width + 8) flake.x = -8;
    if (flake.settles) {
      for (const shelf of shelves) {
        if (!shelf.visible || flake.x < shelf.x || flake.x >= shelf.x + shelf.width) continue;
        const bin = Math.floor((flake.x - shelf.x) / BIN);
        const roof = shelf.roof[bin];
        if (roof < 0) continue;
        const landing = shelf.y + roof - shelf.snow[bin];
        if (oldY + flake.radius <= landing && flake.y + flake.radius >= landing && landing > 85) {
          deposit(shelf.snow, bin, MAX_HEADING_DEPTH, Math.min(1.1, flake.radius * 0.45));
          Object.assign(flake, makeFlake());
          return;
        }
      }
    }
    const bin = Math.max(0, Math.min(ground.length - 1, Math.floor(flake.x / BIN)));
    if (flake.y >= height - ground[bin]) {
      if (flake.settles) deposit(ground, bin, MAX_GROUND_DEPTH, Math.min(2, flake.radius * 0.7));
      Object.assign(flake, makeFlake());
    }
  };

  const paintSnow = (x: number, y: number, roof: Float32Array | undefined, pile: Float32Array, groundLevel = false) => {
    context.fillStyle = "#fffefa";
    context.strokeStyle = "rgba(121,151,161,0.28)";
    context.lineWidth = 0.65;
    // Each connected letter gets its own cap; spaces stay open.
    let first = 0;
    while (first < pile.length) {
      while (first < pile.length && (pile[first] < 0.2 || (roof && roof[first] < 0))) first++;
      if (first >= pile.length) break;
      let end = first;
      while (end + 1 < pile.length && pile[end + 1] >= 0.2 && (!roof || (roof[end + 1] >= 0 && Math.abs(roof[end + 1] - roof[end]) < 7))) end++;
      context.beginPath();
      for (let i = first; i <= end; i++) {
        const top = y + (roof?.[i] ?? 0) - pile[i];
        if (i === first) context.moveTo(x + i * BIN, top);
        else context.lineTo(x + i * BIN, top);
      }
      for (let i = end; i >= first; i--) context.lineTo(x + i * BIN, y + (roof?.[i] ?? 0) + (groundLevel ? 3 : 0.7));
      context.closePath();
      context.fill();
      context.stroke();
      first = end + 1;
    }
  };

  const draw = (moving: boolean, delta: number) => {
    if (geometryDirty) measure();
    context.clearRect(0, 0, width, height);
    for (const shelf of shelves) {
      if (!shelf.visible) continue;
      if (moving) for (let i = 0; i < shelf.snow.length; i++) shelf.snow[i] = Math.max(0, shelf.snow[i] - delta * 0.006);
      paintSnow(shelf.x, shelf.y, shelf.roof, shelf.snow);
    }
    paintSnow(0, height, undefined, ground, true);
    for (const flake of flakes) {
      if (moving) updateFlake(flake, delta);
      context.save();
      context.globalAlpha = flake.opacity;
      context.translate(flake.x, flake.y);
      context.rotate(flake.rotation);
      context.drawImage(crystal, -flake.radius, -flake.radius, flake.radius * 2, flake.radius * 2);
      context.restore();
    }
    context.globalAlpha = 1;
  };

  const loadSanta = () => {
    if (santaLoading) return santaLoading;
    santaLoading = (async () => {
      const container = santa.querySelector<HTMLElement>("[data-santa-lottie]");
      const path = santa.dataset.animationSrc;
      if (!container || !path) return;
      try {
        const [module, response] = await Promise.all([
          import("lottie-web/build/player/lottie_light"),
          fetch(path, { signal: santaFetch.signal }),
        ]);
        if (!response.ok) throw new Error(`Santa animation returned ${response.status}`);
        const animationData = await response.json();
        if (disposed) return;
        const player = module.default.loadAnimation({
          container, renderer: "svg", loop: true, autoplay: false, animationData,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
        });
        santaPlayer = player;
        player.addEventListener("DOMLoaded", () => {
          if (disposed) return;
          santa.dataset.ready = "true";
          if (canRun() && santaAnimation) player.play();
        });
        player.addEventListener("data_failed", () => {
          santa.dataset.ready = "false";
          player.destroy();
          if (santaPlayer === player) santaPlayer = undefined;
        });
      } catch (error) {
        // The original image remains available if an asset cannot be loaded.
        if (!disposed) console.warn("Santa animation unavailable; using the still artwork.", error);
      }
    })();
    return santaLoading;
  };

  const flySanta = () => {
    const size = santa.getBoundingClientRect().width;
    santa.dataset.travelling = "true";
    santaPlayer?.goToAndPlay(0, true);
    // Flight height lives in CSS so it stays above the pause control and
    // respects the safe area at both desktop and mobile sizes.
    const from = reverse ? width + size : -size;
    const to = reverse ? -size : width + size;
    const flip = reverse ? " scaleX(-1)" : "";
    santaAnimation = santa.animate([
      { transform: `translateX(${from}px)${flip}` },
      { transform: `translateX(${to}px)${flip}` },
    ], { duration: width < 600 ? 10500 : 17000, easing: "linear", fill: "both" });
    santaAnimation.onfinish = () => {
      santa.dataset.travelling = "false";
      santaAnimation?.cancel();
      santaAnimation = undefined;
      santaPlayer?.pause();
      reverse = !reverse;
      nextSanta = elapsed + 55000 + Math.random() * 15000;
    };
  };

  const canRun = () => enabled && !motion.matches && !document.hidden && document.body.dataset.menuOpen !== "true" && !disposed;
  const tick = (time: number) => {
    frame = 0;
    if (!canRun()) return;
    // A 30 fps cap keeps a small decorative layer from taking over a 120 Hz screen.
    if (lastFrame && time - lastFrame < 32) { frame = requestAnimationFrame(tick); return; }
    const delta = lastFrame ? Math.min((time - lastFrame) / 1000, 0.07) : 0;
    lastFrame = time;
    elapsed += delta * 1000;
    draw(true, delta);
    if (!santaAnimation && elapsed >= nextSanta) flySanta();
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    root.hidden = false;
    root.dataset.paused = String(!enabled);
    root.dataset.motionPaused = String(!canRun());
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled ? "Pause Christmas effects" : "Resume Christmas effects");
    label.textContent = enabled ? "Snow on" : "Snow off";
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (canRun()) {
      void loadSanta();
      santaAnimation?.play();
      if (santaAnimation) santaPlayer?.play();
      frame = requestAnimationFrame(tick);
    } else {
      santaAnimation?.pause();
      santaPlayer?.pause();
      // Reduced motion keeps a still winter dusting, with no falling flakes.
      if (motion.matches) {
        context.clearRect(0, 0, width, height);
        paintSnow(0, height, undefined, ground, true);
      }
    }
  };

  const onToggle = () => {
    enabled = !enabled;
    try { sessionStorage.setItem("eyeagle-christmas", enabled ? "on" : "off"); } catch { /* Private browsing still works. */ }
    sync();
  };
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      santaAnimation?.cancel();
      santaAnimation = undefined;
      santaPlayer?.pause();
      santa.dataset.travelling = "false";
      nextSanta = elapsed + 4500;
      resize();
      sync();
    }, 180);
  };
  const stopScroll = onScroll(() => { geometryDirty = true; });
  const menuObserver = new MutationObserver(sync);
  menuObserver.observe(document.body, { attributes: true, attributeFilter: ["data-menu-open"] });
  // Reveal classes change opacity/transform after scrolling; remeasure when
  // their short entrance finishes, without reading layout on every frame.
  const onTransition = () => { geometryDirty = true; };
  document.addEventListener("transitionend", onTransition);
  document.addEventListener("animationend", onTransition);
  toggle.addEventListener("click", onToggle);
  window.addEventListener("resize", onResize, { passive: true });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);

  const start = async () => {
    await document.fonts.ready;
    if (disposed) return;
    resize();
    sync();
  };
  void start();

  const cleanup = () => {
    disposed = true;
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    santaAnimation?.cancel();
    santaFetch.abort();
    santaPlayer?.destroy();
    menuObserver.disconnect();
    stopScroll();
    toggle.removeEventListener("click", onToggle);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", sync);
    document.removeEventListener("transitionend", onTransition);
    document.removeEventListener("animationend", onTransition);
    motion.removeEventListener("change", sync);
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("pageshow", onPageShow);
  };
  const onPageHide = (event: PageTransitionEvent) => {
    if (!event.persisted) { cleanup(); return; }
    cancelAnimationFrame(frame);
    frame = 0;
    santaAnimation?.pause();
    santaPlayer?.pause();
    root.dataset.motionPaused = "true";
  };
  const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) sync(); };
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);
  document.addEventListener("astro:before-swap", cleanup, { once: true });
}
