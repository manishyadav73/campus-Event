import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { instant } from "./api";
gsap.registerPlugin(ScrollTrigger);
export function Flaps({ value }) {
  const quiet = useReducedMotion();
  return (
    <span className="flaps" aria-label={value}>
      {[...value].map((c, i) => (
        <motion.i
          aria-hidden
          key={i + c}
          initial={quiet ? false : { rotateX: -88 }}
          animate={{ rotateX: 0 }}
          transition={{ delay: i * 0.012, duration: 0.24 }}
        >
          {c}
        </motion.i>
      ))}
    </span>
  );
}
function countdown(e, now) {
  const secs = Math.max(0, Math.floor((instant(e) - now) / 1000));
  const pad = (n) => String(n).padStart(2, "0");
  return [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
    .map(pad)
    .join(":");
}
export function Board({ events, navigate, time, date, children }) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <section className="hero">
      <div className="station">
        <span className="signal" />
        Vel Tech · Avadi <span className="rail" /> IST ·{" "}
        {new Date(now).toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kolkata",
        })}
      </div>
      <div className="mast">
        <h1>
          Campus <em>Departures</em>
        </h1>
        {children}
      </div>
      <div className="board">
        <div className="row labels">
          <span>Date</span>
          <span>Time</span>
          <span>Next departures</span>
          <span>Venue</span>
          <span>Leaves in</span>
        </div>
        {events.slice(0, 3).map((e) => (
          <button
            key={e.id}
            className="row"
            onClick={() => navigate("/events/" + e.id)}
          >
            <span>{date(e)}</span>
            <Flaps value={time(e)} />
            <Flaps value={e.title.toUpperCase().slice(0, 22)} />
            <span>{e.location}</span>
            <Flaps value={countdown(e, now)} />
          </button>
        ))}
        {!events.length && <p className="p-6">Awaiting departures</p>}
      </div>
    </section>
  );
}
export function useRoute(path, events, query, category, past) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const line = document.querySelector(".track");
      if (!line) return;
      gsap.from(line, {
        scaleY: 0,
        transformOrigin: "top",
        ease: "none",
        scrollTrigger: {
          trigger: ".route",
          start: "top 90%",
          end: "bottom 85%",
          scrub: true,
        },
      });
      document.querySelectorAll(".route article").forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight)
          gsap.from(el, {
            y: 24,
            opacity: 0,
            duration: 0.38,
            scrollTrigger: { trigger: el, start: "top 99%", once: true },
          });
      });
    });
    return () => ctx.revert();
  }, [path, events, query, category, past]);
}
export function boardPass(node) {
  if (
    !node.isConnected ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const stub = node.querySelector(".stub"),
    from = stub.getBoundingClientRect(),
    to = document.querySelector("#passes").getBoundingClientRect();
  const piece = document.createElement("div");
  piece.className = "flying";
  piece.textContent = "VT  /  PASS";
  document.body.append(piece);
  gsap.set(piece, {
    left: from.left,
    top: from.top,
    width: from.width,
    height: from.height,
  });
  gsap
    .timeline({ onComplete: () => piece.remove() })
    .to(piece, { x: 28, rotation: 10, duration: 0.19 })
    .to(piece, {
      x: to.left - from.left,
      y: to.top - from.top,
      rotation: -14,
      scale: 0.12,
      opacity: 0,
      duration: 0.64,
      ease: "power2.in",
    })
    .from("#passes", { scale: 1.14, duration: 0.19 });
  requestAnimationFrame(() =>
    gsap.from(node.querySelector(".stamp"), {
      scale: 1.9,
      opacity: 0,
      duration: 0.32,
      delay: 0.17,
    }),
  );
}
