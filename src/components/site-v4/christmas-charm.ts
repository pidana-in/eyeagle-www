import type { AnimationItem } from "lottie-web";

function makeSnowflake() {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const pen = sprite.getContext("2d");
  if (!pen) return;

  pen.translate(32, 32);
  pen.lineCap = pen.lineJoin = "round";
  pen.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    pen.save();
    pen.rotate(arm * Math.PI / 3);
    pen.moveTo(0, 0);
    pen.lineTo(0, -26);
    for (const branch of [12, 20]) {
      pen.moveTo(-6, -branch + 5);
      pen.lineTo(0, -branch);
      pen.lineTo(6, -branch + 5);
    }
    pen.restore();
  }
  pen.strokeStyle = "rgb(96 117 132 / 60%)";
  pen.lineWidth = 4;
  pen.stroke();
  pen.strokeStyle = "#fffefa";
  pen.lineWidth = 2.8;
  pen.stroke();
  return sprite;
}

export function initChristmasCharm(root: HTMLElement) {
  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 5);
  if (!inSeason && !root.hasAttribute("data-preview")) return;

  const canvas = root.querySelector<HTMLCanvasElement>("[data-christmas-snow]");
  const santa = root.querySelector<HTMLElement>("[data-christmas-santa]");
  const playerHost = root.querySelector<HTMLElement>("[data-santa-player]");
  const pen = canvas?.getContext("2d");
  const sprite = makeSnowflake();
  if (!canvas || !pen || !sprite || !santa || !playerHost) return;

  const controller = new AbortController();
  const { signal } = controller;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let frame = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let nextFlight = 3000;
  let reverse = false;
  let flight: Animation | undefined;
  let player: AnimationItem | undefined;
  let playerLoading = false;

  function makeFlake(scatter: boolean) {
    return {
      x: Math.random() * width,
      y: scatter ? Math.random() * height : -18,
      radius: 2 + Math.random() * 5,
      opacity: 0.28 + Math.random() * 0.46,
      fall: 17 + Math.random() * 32,
      phase: Math.random() * Math.PI * 2,
      spin: Math.random() * 0.45 - 0.22,
    };
  }
  let flakes: ReturnType<typeof makeFlake>[] = [];

  const canRun = () => !motion.matches && !document.hidden && document.body.dataset.menuOpen !== "true";

  const loadPlayer = async () => {
    if (playerLoading) return;
    playerLoading = true;
    try {
      const [module, response] = await Promise.all([
        import("lottie-web/build/player/lottie_light"),
        fetch("/animations/christmas/santa-sleigh.json", { signal }),
      ]);
      if (!response.ok) return; // The still artwork can make the same flight.
      const animationData = await response.json();
      if (signal.aborted) return;
      player = module.default.loadAnimation({ container: playerHost, renderer: "svg", loop: true, autoplay: false, animationData });
      player.addEventListener("DOMLoaded", () => {
        santa.dataset.ready = "true";
        if (canRun() && flight) player?.play();
      });
      player.addEventListener("data_failed", () => {
        santa.dataset.ready = "false";
        player?.destroy();
        player = undefined;
      });
    } catch {
      // Keep the original sleigh artwork available if the player fails to load.
    }
  };

  const flySanta = () => {
    const size = santa.getBoundingClientRect().width;
    const start = reverse ? width + size : -size;
    const end = reverse ? -size : width + size;
    const flip = reverse ? " scaleX(-1)" : "";
    santa.dataset.travelling = "true";
    if (santa.dataset.ready === "true") player?.goToAndPlay(0, true);
    flight = santa.animate([
      { transform: `translateX(${start}px)${flip}` },
      { transform: `translateX(${end}px)${flip}` },
    ], { duration: width < 600 ? 10500 : 16500, easing: "linear", fill: "both" });
    flight.onfinish = () => {
      stopFlight();
      reverse = !reverse;
      nextFlight = elapsed + 55000 + Math.random() * 15000;
    };
  };

  const stopFlight = () => {
    santa.dataset.travelling = "false";
    player?.pause();
    flight?.cancel();
    flight = undefined;
  };

  const tick = (time: number) => {
    frame = 0;
    if (!canRun()) return;
    // Cap the canvas at 30 fps. The sleigh's screen travel uses a transform.
    if (!lastFrame || time - lastFrame >= 32) {
      const delta = lastFrame ? Math.min((time - lastFrame) / 1000, 0.07) : 0;
      lastFrame = time;
      elapsed += delta * 1000;
      pen.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.phase += delta * 0.65;
        flake.x += (4 + Math.sin(flake.phase) * 12) * delta;
        flake.y += flake.fall * delta;
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;
        if (flake.y > height + 8) Object.assign(flake, makeFlake(false));
        const { x, y, radius, opacity, spin } = flake;
        pen.save();
        pen.globalAlpha = opacity;
        pen.translate(x, y);
        pen.rotate(flake.phase + elapsed / 1000 * spin);
        pen.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
        pen.restore();
      }
      if (width && !flight && elapsed >= nextFlight) flySanta();
    }
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    const running = canRun();
    root.hidden = motion.matches;
    root.dataset.motionPaused = String(!running);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (running) {
      void loadPlayer();
      flight?.play();
      if (flight && santa.dataset.ready === "true") player?.play();
      frame = requestAnimationFrame(tick);
    } else {
      flight?.pause();
      player?.pause();
    }
  };

  const resizeObserver = new ResizeObserver(([entry]) => {
    const { width: nextWidth, height: nextHeight } = entry.contentRect;
    if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight)) return;
    if (flight && width !== nextWidth) {
      stopFlight();
      nextFlight = elapsed + 3000;
    }
    width = nextWidth;
    height = nextHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.max(20, Math.min(68, Math.round(width * height / 14000)));
    flakes = Array.from({ length: count }, () => makeFlake(true));
  });
  const menuObserver = new MutationObserver(sync);
  resizeObserver.observe(root);
  menuObserver.observe(document.body, { attributes: true, attributeFilter: ["data-menu-open"] });
  document.addEventListener("visibilitychange", sync, { signal });
  motion.addEventListener("change", sync, { signal });
  sync();

  return () => {
    controller.abort();
    resizeObserver.disconnect();
    menuObserver.disconnect();
    cancelAnimationFrame(frame);
    stopFlight();
    player?.destroy();
    santa.dataset.ready = "false";
  };
}
