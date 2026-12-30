import { createElement as h, useLayoutEffect, useRef, useState } from "react";
import * as Slider from "@radix-ui/react-slider";
import { gsap } from "gsap";

const levels = [
  { value: "simple", label: "简单" },
  { value: "medium", label: "中度" },
  { value: "deep", label: "深度" }
];

const trackHeight = 28;
const thumbSize = trackHeight - 4;
const endInset = thumbSize / 2 + 3;
const minFill = 2 * endInset;

const css = `
.res-effort {
  box-sizing:border-box; width:264px; max-width:100%; min-width:0; padding:0 12px;
  display:flex; flex-direction:column; justify-content:center;
  font-family:inherit; color:#32343a; user-select:none; -webkit-user-select:none;
  -webkit-tap-highlight-color:transparent; direction:ltr;
}
.res-effort[data-embedded] { width:100%; padding:0 }
.res-effort .res-title { font-size:12px; line-height:18px; margin:0 0 8px; font-weight:500 }
.res-effort .res-root { display:block; position:relative; margin:1px ${endInset}px; height:${trackHeight}px; touch-action:pan-y; cursor:pointer }
.res-effort .res-track {
  display:block; position:absolute; inset:0 -${endInset}px; background:#f0f1f4;
  border-radius:999px; corner-shape:round; overflow:hidden; isolation:isolate;
}
.res-effort .res-sky { display:block; width:100%; height:100%; pointer-events:none }
.res-effort .res-dot {
  display:block; position:absolute; width:3.5px; height:3.5px; top:50%; transform:translate(-50%,-50%); border-radius:50%;
  background:#b9bdc6; pointer-events:none;
}
.res-effort .res-thumb {
  display:block; position:relative; width:${thumbSize}px; height:${thumbSize}px; top:2px; cursor:grab;
  border-radius:50%; outline:none; touch-action:pan-y;
}
.res-effort .res-thumb:active {cursor:grabbing}
.res-effort .res-body {
  display:block; position:absolute; inset:0; box-sizing:border-box; pointer-events:none;
  background:white; border:1px solid #e2e3e8; border-radius:50%;
  box-shadow:0 1px 3px #19244129,0 1px 1px #1924410a;
}
.res-effort .res-thumb:focus-visible .res-body,
.res-effort .res-label:focus-visible { outline:2px solid #4e60d6; outline-offset:2px }
.res-effort .res-labels { display:flex; justify-content:space-between; gap:0; margin-top:6px }
.res-effort .res-label {
  appearance:none; background:none; border:0; padding:0; margin:0; width:auto; height:auto;
  min-width:${minFill}px; font-family:inherit; font-size:11px; line-height:16px; color:#737682;
  font-weight:400; text-align:center; cursor:pointer; border-radius:4px; corner-shape:squircle;
}
.res-effort .res-label[aria-pressed=true] { color:var(--effort-color); font-weight:650 }
.res-effort[data-inactive] { opacity:.55 }
.res-effort[data-inactive] :is(.res-root,.res-thumb,.res-label) { cursor:not-allowed }
`;

const clamp = (x, limit) => Math.max(-limit, Math.min(limit, x));
const hue = ratio => 210 + ratio ** 2 * 63;

// Wrap positions in normalized space so resizing or reversing never resets the field.
function createEffortField(canvas) {
  const ctx = canvas.getContext("2d");
  const stars = Array.from({ length: 64 }, (_, i) => ({
    x: (i * .618034) % 1, y: 2 + (trackHeight - 4) * ((i * .414214) % 1),
    radius: .33 + .55 * ((i * .73205) % 1), speed: .6 + (i * .23607) % .9
  }));
  let width = 0, phase = Math.random();
  function resize() {
    width = canvas.getBoundingClientRect().width;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(trackHeight * scale);
    if (width) ctx.setTransform(canvas.width / width, 0, 0, canvas.height / trackHeight, 0, 0);
    return Math.max(0, width - minFill);
  }
  function draw(r, speed, dt) {
    if (!width) return;
    phase += dt * (.033 + .092 * r + .085 * speed);
    const end = Math.min(width, minFill + r * (width - minFill));
    const color = hue(r);
    ctx.clearRect(0, 0, width, trackHeight);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, end, trackHeight, trackHeight / 2);
    ctx.clip();
    const fill = ctx.createLinearGradient(0, 0, end, 0);
    fill.addColorStop(0, "hsl(210 23% 31%)");
    fill.addColorStop(.52, `hsl(${210 + (color - 210) * .6} ${31 + 30*r}% ${39 + 23*r}%)`);
    fill.addColorStop(1, `hsl(${color} ${27 + 51*r}% ${45 + 35*r}%)`);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, end, trackHeight);
    ctx.save();
    ctx.transform(1, 0, -.55, 1, 0, 0);
    for (let i = 0; i < 7; i++) {
      const x = ((i / 7 + phase * .23) % 1) * (width + 80) - 32;
      const span = 12 + (i * 7) % 15;
      const light = ctx.createLinearGradient(x - span, 0, x + span, 0);
      light.addColorStop(0, "rgba(238,243,255,0)");
      light.addColorStop(.5, `rgba(238,243,255,${.07 + .055 * Math.sin(phase*4+i)})`);
      light.addColorStop(1, "rgba(238,243,255,0)");
      ctx.fillStyle = light;
      ctx.fillRect(x - span, 0, span * 2, trackHeight);
    }
    ctx.restore();
    ctx.fillStyle = "#fff";
    for (const star of stars) {
      const x = ((star.x + phase * star.speed) % 1) * width;
      ctx.globalAlpha = .57 + .32 * Math.sin(phase * 12 + star.y);
      ctx.beginPath();
      ctx.arc(x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return { draw, resize };
}

// Unit mass, stiffness 400, damping 23. Carry velocity into the free response.
function spring(x, v, t) {
  const a = 23 / 2, w = Math.sqrt(400 - a*a);
  return Math.exp(-a*t) * (x * Math.cos(w*t) + (v + a*x) / w * Math.sin(w*t));
}

function createEffortMotion(host, initial, cancel) {
  const canvas = host.querySelector("canvas");
  const field = createEffortField(canvas);
  const thumb = host.querySelector(".res-thumb");
  const body = host.querySelector(".res-body");
  const dots = Array.from(host.querySelectorAll(".res-dot"));
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pose = { ratio: initial, scale: 1 };
  let target = initial, pressed = false, override, disabled = false;
  let visible = true, running = false, disposed = false, travel = field.resize();
  let last = initial, speed = 0, bend = 0, rate = 0, quiet = 0, release;
  const reduced = () => override ?? media.matches;
  const active = () => visible && !document.hidden && !disabled && !reduced();

  function paint(dt) {
    if (document.hidden || !visible) return;
    const r = pose.ratio;
    // Undo Radix's half-thumb inset so the handle centers on the end stops.
    thumb.style.transform = `translateX(${(r-target)*travel + (2*target-1)*thumbSize/2}px)`;
    body.style.transform = `translateX(${-5*bend}px) rotate(${-19*bend}deg) scale(${pose.scale*(1+Math.abs(bend))},${pose.scale*(1-.54*Math.abs(bend))})`;
    host.style.setProperty("--effort-color", `hsl(${hue(r)} 54% 44%)`);
    dots.forEach((dot, i) => {
      dot.style.opacity = r >= i/(dots.length-1) ? "0" : "1";
    });
    field.draw(r, Math.abs(speed), dt);
  }

  function tick(_, delta) {
    if (!active()) return;
    const dt = Math.max(.001, Math.min(delta / 1000, .05));
    const v = clamp((pose.ratio - last) / dt, 3.5);
    last = pose.ratio;
    speed += (v - speed) * (1 - Math.exp(-dt/.09));
    quiet = Math.abs(v) > .005 ? 0 : quiet + dt;
    const prior = bend;
    if (quiet < .045) {
      release = undefined;
      bend += (v * .46 / 3.5 - bend) * (1 - Math.exp(-dt/.09));
    } else if (bend || release) {
      release ??= { x: bend, v: rate, time: 0 };
      release.time += dt;
      bend = release.time >= .72 ? 0 : clamp(spring(release.x, release.v, release.time), .46);
      if (release.time >= .72) release = undefined;
    }
    rate = (bend - prior) / dt;
    paint(dt);
  }

  function sync() {
    if (disposed) return;
    if (running !== active()) {
      running = active();
      if (running) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    }
    if (!running) {
      gsap.killTweensOf(pose);
      last = pose.ratio = target;
      pose.scale = 1;
      speed = bend = rate = quiet = 0;
      release = undefined;
    } else if (pressed && !gsap.isTweening(pose)) {
      pose.scale = .96;
    }
    paint(0);
  }

  function set(ratio, down, dragging, motionPreference, inactive) {
    const moved = target !== ratio;
    const pressedChanged = pressed !== down;
    target = ratio;
    pressed = down;
    override = motionPreference;
    disabled = inactive;
    if (!active()) return sync();
    if (!running) sync();
    if (moved || dragging) {
      gsap.killTweensOf(pose, "ratio");
      if (dragging) pose.ratio = ratio;
      else gsap.to(pose, { ratio, duration: .5, ease: "power3.out" });
    }
    if (pressedChanged) {
      gsap.killTweensOf(pose, "scale");
      gsap.to(pose, { scale: down ? .96 : 1, duration: down ? .08 : .32, ease: "power2.out" });
    }
    paint(0);
  }

  function onVisibility() {
    if (document.hidden) cancel();
    sync();
  }
  const resize = new ResizeObserver(() => {
    if (disposed) return;
    travel = field.resize();
    paint(0);
  });
  resize.observe(canvas);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  viewport.observe(host);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", onVisibility);
  media.addEventListener("change", sync);
  return {
    set,
    destroy() {
      disposed = true;
      gsap.ticker.remove(tick);
      gsap.killTweensOf(pose);
      viewport.disconnect();
      resize.disconnect();
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", sync);
    }
  };
}

// A single stylesheet per document, also removed when the final instance unmounts.
const sheets = new WeakMap();
function useStyles(host) {
  useLayoutEffect(() => {
    const doc = host.current.ownerDocument;
    let sheet = sheets.get(doc);
    if (!sheet) {
      const node = doc.createElement("style");
      node.textContent = css;
      doc.head.appendChild(node);
      sheet = { node, count: 0 };
      sheets.set(doc, sheet);
    }
    sheet.count++;
    return () => {
      if (--sheet.count === 0) {
        sheet.node.remove();
        sheets.delete(doc);
      }
    };
  }, [host]);
}

export function EffortSlider({
  value, onValueChange, height, disabled = false, reducedMotion,
  items = levels, labelledBy
}) {
  const host = useRef(null);
  const motion = useRef(null);
  const pointer = useRef(null);
  const [local, setLocal] = useState("medium");
  const [preview, setPreview] = useState(null);
  const [epoch, setEpoch] = useState(0);
  const max = items.length - 1;
  const current = Math.max(0, items.findIndex(item => item.value === (value ?? local)));
  const position = preview?.position ?? current;
  const selected = Math.round(position);
  const embedded = !!labelledBy;
  useStyles(host);

  function cancel() {
    const gesture = pointer.current;
    if (!gesture) return;
    pointer.current = null;
    if (gesture.node.hasPointerCapture(gesture.id)) gesture.node.releasePointerCapture(gesture.id);
    setPreview(null);
    // Radix caches track geometry until pointerup, which never arrives after cancellation.
    setEpoch(previous => previous + 1);
  }
  useLayoutEffect(() => {
    const instance = createEffortMotion(host.current, current / max, cancel);
    motion.current = instance;
    return () => {
      instance.destroy();
      pointer.current = null;
    };
  }, [epoch, max]);
  useLayoutEffect(() => {
    if (disabled || pointer.current && pointer.current.from !== current) cancel();
    motion.current.set(position / max, !!preview, !!preview?.dragging, reducedMotion, disabled);
  }, [epoch, max, current, position, preview, reducedMotion, disabled]);

  function commit(index) {
    if (disabled || index === current) return;
    const next = items[index].value;
    if (value === undefined) setLocal(next);
    host.current.dispatchEvent(new CustomEvent("thinking-change", {
      bubbles: true, detail: { value: next }
    }));
    onValueChange?.(next);
  }

  function begin(event) {
    if (disabled || pointer.current || !event.isPrimary || event.button !== 0) {
      event.preventDefault();
      return;
    }
    pointer.current = {
      id: event.pointerId, node: event.target, from: current,
      position: current, dragging: false
    };
    setPreview({ position: current, dragging: false });
  }

  function move(event) {
    if (pointer.current?.id !== event.pointerId) return event.preventDefault();
    pointer.current.dragging = true;
  }

  function change([next]) {
    const gesture = pointer.current;
    if (!gesture) return commit(Math.round(next));
    gesture.position = next;
    setPreview({ position: next, dragging: gesture.dragging });
  }

  function finish(event) {
    const gesture = pointer.current;
    if (gesture?.id !== event.pointerId) return;
    pointer.current = null;
    setPreview(null);
    commit(Math.round(gesture.position));
  }

  function interrupt(event) {
    if (pointer.current?.id === event.pointerId) cancel();
  }

  function keydown(event) {
    if (disabled) return;
    if (pointer.current) {
      if (event.key === "Escape") cancel();
      event.preventDefault();
      return;
    }
    // Radix uses a fine pointer step. Keyboard increments are whole options.
    const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (delta) {
      event.preventDefault();
      commit(Math.max(0, Math.min(max, current + delta)));
    }
  }

  return h("div", {
    className: "res-effort", ref: host, style: { minHeight: height },
    "data-inactive": disabled || undefined, "data-embedded": embedded || undefined
  },
    !embedded && h("div", { className: "res-title" }, "推理强度"),
    h(Slider.Root, {
      key: epoch, className: "res-root", dir: "ltr", min: 0, max, step: .0001,
      value: [position], disabled, onValueChange: change,
      onKeyDown: keydown, onPointerDown: begin, onPointerMove: move,
      onPointerUp: finish, onPointerCancel: interrupt, onLostPointerCapture: interrupt
    },
      h(Slider.Track, { className: "res-track", "aria-hidden": true },
        h("canvas", { className: "res-sky" }),
        items.map((item, i) => h("span", {
          key: item.value, className: "res-dot",
          style: { left: `calc(${100*i/max}% + ${endInset - minFill*i/max}px)` }
        }))
      ),
      h(Slider.Thumb, {
        className: "res-thumb", "aria-label": embedded ? undefined : "推理强度",
        "aria-labelledby": labelledBy, "aria-disabled": disabled,
        "aria-valuenow": selected, "aria-valuetext": items[selected].label
      }, h("span", { className: "res-body" }))
    ),
    h("div", { className: "res-labels" }, items.map((item, index) =>
      h("button", {
        key: item.value, className: "res-label", type: "button", disabled,
        "aria-pressed": selected === index, tabIndex: -1,
        onClick: () => {
          if (pointer.current || disabled) return;
          host.current.querySelector(".res-thumb").focus({ preventScroll: true });
          commit(index);
        }
      }, item.label)
    ))
  );
}
