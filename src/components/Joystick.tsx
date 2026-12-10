import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface JoystickProps {
  onChange: (x: number, y: number) => void;
}

/**
 * A chunky pixel joystick for touch devices. Uses pointer capture so the thumb
 * keeps working even when the finger leaves the pad.
 */
export function Joystick({ onChange }: JoystickProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const activePointer = useRef<number | null>(null);

  const updateFromEvent = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const radius = rect.width * 0.36;
    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;
    const length = Math.hypot(dx, dy);
    if (length > radius) {
      dx = (dx / length) * radius;
      dy = (dy / length) * radius;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / radius, dy / radius);
  };

  const release = () => {
    activePointer.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={padRef}
      className={`joystick ${active ? 'is-active' : ''}`}
      role="group"
      aria-label="Joystick para caminar por la tienda"
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        activePointer.current = event.pointerId;
        setActive(true);
        updateFromEvent(event);
      }}
      onPointerMove={(event) => {
        if (activePointer.current !== event.pointerId) return;
        updateFromEvent(event);
      }}
      onPointerUp={(event) => {
        if (activePointer.current !== event.pointerId) return;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        release();
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span className="joystick__ring" aria-hidden="true" />
      <span
        className="joystick__knob"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        aria-hidden="true"
      />
      <span className="joystick__label">MOVER</span>
    </div>
  );
}
