import React, { useEffect, useRef } from 'react';

interface ColorPickerPopoverProps {
  initialHex: string;
  onCommitColor: (hex: string) => void;
  onClose: () => void;
  darkMode?: boolean;
  confirmLabel?: string;
  dialogAria?: string;
  className?: string;
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const hh = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) {
    r = c;
    g = x;
  } else if (hh < 2) {
    r = x;
    g = c;
  } else if (hh < 3) {
    g = c;
    b = x;
  } else if (hh < 4) {
    g = x;
    b = c;
  } else if (hh < 5) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#6ea8e0';
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export function ColorPickerPopover({
  initialHex,
  onCommitColor,
  onClose,
  darkMode = false,
  confirmLabel = 'これにする',
  dialogAria = 'すきないろを えらぶ',
  className = '',
}: ColorPickerPopoverProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svPadRef = useRef<HTMLDivElement | null>(null);
  const svThumbRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);
  const hueThumbRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  // Store HSV strictly in refs so dragging never triggers a React re-render
  const hsvRef = useRef(hexToHsv(initialHex));
  const currentHexRef = useRef(
    /^#[0-9a-fA-F]{6}$/.test(initialHex) ? initialHex.toLowerCase() : '#6ea8e0',
  );
  const onCommitRef = useRef(onCommitColor);
  onCommitRef.current = onCommitColor;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const syncVisuals = () => {
    const { h, s, v } = hsvRef.current;
    const hex = hsvToHex(h, s, v);
    currentHexRef.current = hex;

    if (svPadRef.current) {
      svPadRef.current.style.background = `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${h}, 100%, 50%))`;
    }
    if (svThumbRef.current) {
      svThumbRef.current.style.left = `${s * 100}%`;
      svThumbRef.current.style.top = `${(1 - v) * 100}%`;
      svThumbRef.current.style.backgroundColor = hex;
    }
    if (hueThumbRef.current) {
      hueThumbRef.current.style.left = `${(h / 360) * 100}%`;
      hueThumbRef.current.style.backgroundColor = `hsl(${h}, 100%, 50%)`;
    }
    if (previewRef.current) {
      previewRef.current.style.backgroundColor = hex;
    }
  };

  useEffect(() => {
    syncVisuals();
  }, []);

  // Close on Escape or click outside popover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        containerRef.current &&
        target &&
        !containerRef.current.contains(target) &&
        !(target as HTMLElement).closest?.('[data-custom-color-trigger="true"]')
      ) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const pad = svPadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    hsvRef.current.s = s;
    hsvRef.current.v = v;
    syncVisuals();
  };

  const updateHueFromPointer = (clientX: number) => {
    const bar = hueBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    hsvRef.current.h = ratio * 360;
    syncVisuals();
  };

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onCommitRef.current(currentHexRef.current);
  };

  const handleHuePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    updateHueFromPointer(e.clientX);
  };

  const handleHuePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateHueFromPointer(e.clientX);
  };

  const handleHuePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onCommitRef.current(currentHexRef.current);
  };

  const handleConfirm = () => {
    onCommitRef.current(currentHexRef.current);
    onCloseRef.current();
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label={dialogAria}
      className={`relative z-50 w-[236px] rounded-3xl border-2 p-3 flex flex-col gap-2.5 select-none pointer-events-auto shadow-[0_12px_32px_rgba(0,0,0,0.22)] ${
        darkMode
          ? 'bg-[#1f2c3d] border-slate-600 text-slate-100'
          : 'bg-[#f5f8fc] border-slate-300 text-slate-800'
      } ${className || 'mb-2'}`}
    >
      {/* 2D Saturation / Value pad */}
      <div
        ref={svPadRef}
        onPointerDown={handleSvPointerDown}
        onPointerMove={handleSvPointerMove}
        onPointerUp={handleSvPointerUp}
        onPointerCancel={handleSvPointerUp}
        className="relative w-full h-36 rounded-2xl cursor-crosshair touch-none border border-slate-400/50"
      >
        <div
          ref={svThumbRef}
          className="pointer-events-none absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
        />
      </div>

      {/* Rainbow Hue bar */}
      <div
        ref={hueBarRef}
        onPointerDown={handleHuePointerDown}
        onPointerMove={handleHuePointerMove}
        onPointerUp={handleHuePointerUp}
        onPointerCancel={handleHuePointerUp}
        style={{
          background:
            'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
        }}
        className="relative w-full h-5 rounded-full cursor-pointer touch-none border border-slate-400/50"
      >
        <div
          ref={hueThumbRef}
          className="pointer-events-none absolute top-1/2 w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_1px_4px_rgba(0,0,0,0.4)]"
        />
      </div>

      {/* Preview + confirm */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div
          ref={previewRef}
          className="w-9 h-9 rounded-full border-2 border-slate-400/70 shadow-inner shrink-0"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={handleConfirm}
          className="pop-press flex-1 py-2 px-3 rounded-2xl bg-[#3b6fd4] border-b-[3px] border-[#274e9c] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
