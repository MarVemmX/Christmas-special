"use client";

import React, { useEffect, useRef } from "react";

interface SnowfallProps {
  /** Slightly richer particle density on the Christmas Finale screen */
  variant?: "ambient" | "celebratory";
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftSpeed: number;
  phase: number;
  opacity: number;
}

export default function Snowfall({ variant = "ambient" }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const createFlake = (randomY = true): Snowflake => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10,
      radius:
        variant === "celebratory"
          ? Math.random() * 2.3 + 0.8
          : Math.random() * 1.9 + 0.6,
      speedY:
        variant === "celebratory"
          ? Math.random() * 0.65 + 0.3
          : Math.random() * 0.45 + 0.2,
      driftAmplitude: Math.random() * 0.45 + 0.12,
      driftSpeed: Math.random() * 0.015 + 0.004,
      phase: Math.random() * Math.PI * 2,
      opacity:
        variant === "celebratory"
          ? Math.random() * 0.48 + 0.16
          : Math.random() * 0.38 + 0.1,
    });

    const targetCount = () => {
      const base = Math.min(Math.floor((width * height) / 15000), 75);
      const count = variant === "celebratory" ? Math.round(base * 1.35) : base;
      return Math.max(28, Math.min(count, 95));
    };

    let flakes: Snowflake[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const desired = targetCount();
      if (flakes.length < desired) {
        while (flakes.length < desired) {
          flakes.push(createFlake(true));
        }
      } else if (flakes.length > desired) {
        flakes = flakes.slice(0, desired);
      }
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];

        if (!prefersReducedMotion) {
          flake.phase += flake.driftSpeed;
          flake.y += flake.speedY;
          flake.x += Math.sin(flake.phase) * flake.driftAmplitude;

          if (flake.y > height + 8) {
            flake.y = -8;
            flake.x = Math.random() * width;
          }
          if (flake.x > width + 8) {
            flake.x = -8;
          } else if (flake.x < -8) {
            flake.x = width + 8;
          }
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener("resize", resize);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}
