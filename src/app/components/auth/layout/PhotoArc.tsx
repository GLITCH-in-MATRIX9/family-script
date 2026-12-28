"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import Stage from "./Stage";

/* ============================================================
   PHOTO ARC  (the "ferris wheel")

   18 photo tiles sit on one big circle, 20 degrees apart. Only the
   top of the circle is visible. Every step the whole wheel turns
   20 degrees counter-clockwise: it rests for 0.8s, then moves for
   0.3s (ease-out). That is the exact timing of the Figma prototype.
============================================================ */

const TILE_SIZE = 150;
const RADIUS = 614.4;


const FIRST_STEP_DELAY_MS = 200;
const REST_MS = 800;
const MOVE_MS = 300;

// Preserve the original filenames, including leading spaces and extension case.
const photos = [
  "  (1).jpeg",
  "  (1).jpg",
  "  (1).png",
  "  (2).jpg",
  "  (2).png",
  "  (3).JPG",
  "  (4).jpg",
  "  (5).jpg",
  "  (6).jpg",
  "  (7).jpg",
  "  (8).jpg",
  "  (9).jpg",
  "  (10).jpg",
  "  (11).JPG",
  "  (12).jpg",
  "  (13).jpg",
  "  (14).jpg",
  "  (15).jpg",
];
const STEP_DEG = 360 / photos.length;

/*
 * One full turn as Web Animations keyframes: for each of the 18 steps
 * the wheel rests (REST_MS) and then turns STEP_DEG (MOVE_MS, ease-out).
 * Transform animations run on the compositor thread, so they stay smooth
 * even if the main thread is busy.
 */
const STEPS = photos.length;
const CYCLE_MS = REST_MS + MOVE_MS;
const TOTAL_MS = STEPS * CYCLE_MS;

const KEYFRAMES: Keyframe[] = [
  ...Array.from({ length: STEPS }, (_, i) => [
    {
      offset: (i * CYCLE_MS) / TOTAL_MS,
      transform: `rotate(${-STEP_DEG * i}deg)`,
      easing: "linear",
    },
    {
      offset: (i * CYCLE_MS + REST_MS) / TOTAL_MS,
      transform: `rotate(${-STEP_DEG * i}deg)`,
      easing: "ease-out",
    },
  ]).flat(),
  { offset: 1, transform: `rotate(${-360}deg)` },
];

export default function PhotoArc() {
  const wheelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wheel = wheelRef.current;

    if (!wheel) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion) return;

    const animation = wheel.animate(KEYFRAMES, {
      duration: TOTAL_MS,
      iterations: Infinity,
    });

    /* Figma waits only 0.2s before the first turn (later turns wait 0.8s). */
    animation.currentTime = REST_MS - FIRST_STEP_DELAY_MS;

    return () => animation.cancel();
  }, []);

  return (
    <div className="absolute inset-0 z-10">
      <Stage>
        {/* Wheel box: 1372 x 1360, centred horizontally, 15 from the top. */}
        <div
          ref={wheelRef}
          className="absolute"
          style={{
            left: "50%",
            marginLeft: -1372.064 / 2,
            top: 15,
            width: 1372.064,
            height: 1359.887,
            willChange: "transform",
          }}
        >
          {photos.map((file, index) => (
            <div
              key={file}
              className="absolute rounded-[10px] border border-solid border-[rgba(255,255,255,0.7)] shadow-[-3px_7px_8.3px_2px_rgba(55,10,30,0.5)]"
              style={{
                left: "50%",
                top: "50%",
                width: TILE_SIZE,
                height: TILE_SIZE,
                margin: `${-TILE_SIZE / 2}px 0 0 ${-TILE_SIZE / 2}px`,
                transform: `rotate(${index * STEP_DEG}deg) translateY(-${RADIUS}px)`,
              }}
            >
              <Image
                src={`/auth/wheel/${encodeURIComponent(file)}`}
                width={TILE_SIZE}
                height={TILE_SIZE}
                sizes="(max-width: 767px) 90px, 150px"
                alt=""
                draggable={false}
                className="absolute inset-0 size-full rounded-[inherit] object-cover"
              />
              <div className="absolute inset-[-1px] rounded-[inherit] shadow-[inset_9px_7px_4.7px_0px_rgba(233,231,218,0.41)]" />
            </div>
          ))}
        </div>
      </Stage>
    </div>
  );
}
