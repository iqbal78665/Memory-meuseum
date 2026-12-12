import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  vecRef: React.MutableRefObject<{ x: number; y: number }>;
}

export function VirtualJoystick({ vecRef }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const pointerIdRef = useRef<number | null>(null);
  const maxRadius = 34;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    vecRef.current = { x: dx / maxRadius, y: dy / maxRadius };
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        setActive(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        pointerIdRef.current = null;
        setActive(false);
        setKnob({ x: 0, y: 0 });
        vecRef.current = { x: 0, y: 0 };
      }}
      onPointerCancel={() => {
        pointerIdRef.current = null;
        setActive(false);
        setKnob({ x: 0, y: 0 });
        vecRef.current = { x: 0, y: 0 };
      }}
      className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#1c1917]/20 bg-[#fbf8f3]/80 shadow-lg ring-1 ring-white/40 touch-none select-none"
    >
      <div className="pointer-events-none h-14 w-14 rounded-full border border-[#c5a059]/45 bg-white/30" />
      <div
        className={`pointer-events-none absolute h-11 w-11 rounded-full shadow-md transition-colors ${
          active ? 'bg-[#9f2b47] scale-105' : 'bg-[#1c1917]/85'
        }`}
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
}
