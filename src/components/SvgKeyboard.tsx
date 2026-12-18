import React, { useMemo, useRef } from 'react';
import { getNoteRole, getRoleColors, midiToPitchLabel } from '../theory/chords';
import type { ChordDefinition } from '../theory/types';
import { KEY_HINT_BY_OFFSET } from '../hooks/useKeyboardInput';

export interface SvgKeyboardProps {
  startMidi: number; // e.g. 48 (C3)
  octaveCount: 2 | 3;
  activeNotes: number[];
  targetChord?: ChordDefinition | null;
  highlightNoteMidi?: number | null; // For Level 0 single-note highlight
  wrongNotes?: number[];
  showNoteNames: boolean;
  showKeyHints?: boolean;
  showFingerNumbers?: boolean;
  handMode?: 'right' | 'left';
  latchMode?: boolean;
  successGlow?: boolean;
  onNoteOn: (midi: number) => void;
  onNoteOff: (midi: number) => void;
}

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

interface KeyGeometry {
  midi: number;
  isBlack: boolean;
  x: number;
  width: number;
  height: number;
  label: string;
}

function buildKeyboardGeometry(startMidi: number, octaveCount: 2 | 3): {
  whiteKeys: KeyGeometry[];
  blackKeys: KeyGeometry[];
  totalWidth: number;
  height: number;
} {
  const totalSemitones = octaveCount * 12;
  const whiteW = 46;
  const whiteH = 176;
  const blackW = 28;
  const blackH = 110;

  const whiteKeys: KeyGeometry[] = [];
  const blackKeys: KeyGeometry[] = [];
  let whiteIndex = 0;

  for (let i = 0; i <= totalSemitones; i++) {
    const midi = startMidi + i;
    const pc = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    const name = midiToPitchLabel(midi, false);

    if (!BLACK_PCS.has(pc)) {
      whiteKeys.push({
        midi,
        isBlack: false,
        x: whiteIndex * whiteW,
        width: whiteW,
        height: whiteH,
        label: pc === 0 ? `C${octave}` : name,
      });
      whiteIndex += 1;
    } else {
      blackKeys.push({
        midi,
        isBlack: true,
        x: whiteIndex * whiteW - blackW / 2,
        width: blackW,
        height: blackH,
        label: name,
      });
    }
  }

  return {
    whiteKeys,
    blackKeys,
    totalWidth: whiteIndex * whiteW,
    height: whiteH,
  };
}

export const SvgKeyboard: React.FC<SvgKeyboardProps> = ({
  startMidi,
  octaveCount,
  activeNotes,
  targetChord,
  highlightNoteMidi,
  wrongNotes = [],
  showNoteNames,
  showKeyHints = false,
  showFingerNumbers = false,
  handMode = 'right',
  latchMode = false,
  successGlow = false,
  onNoteOn,
  onNoteOff,
}) => {
  const pointerMapRef = useRef(new Map<number, number>());

  const { whiteKeys, blackKeys, totalWidth, height } = useMemo(
    () => buildKeyboardGeometry(startMidi, octaveCount),
    [startMidi, octaveCount],
  );

  const activeSet = useMemo(() => new Set(activeNotes), [activeNotes]);
  const wrongSet = useMemo(() => new Set(wrongNotes), [wrongNotes]);

  const targetNoteFingerMap = useMemo(() => {
    const map = new Map<number, number>();
    if (!targetChord) return map;
    const fingers =
      handMode === 'left' ? targetChord.fingerings.leftHand : targetChord.fingerings.rightHand;
    targetChord.midiNotes.forEach((m, idx) => {
      if (fingers[idx] !== undefined) {
        map.set(m, fingers[idx]);
      }
    });
    return map;
  }, [handMode, targetChord]);

  const targetMidiSet = useMemo(
    () => new Set(targetChord?.midiNotes ?? []),
    [targetChord],
  );

  const handlePointerDown = (e: React.PointerEvent<SVGRectElement>, midi: number) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic event
    }
    pointerMapRef.current.set(e.pointerId, midi);
    onNoteOn(midi);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<SVGRectElement>) => {
    e.preventDefault();
    const midi = pointerMapRef.current.get(e.pointerId);
    if (midi !== undefined) {
      pointerMapRef.current.delete(e.pointerId);
      onNoteOff(midi);
    }
  };

  const renderKey = (k: KeyGeometry) => {
    const isActive = activeSet.has(k.midi);
    const isWrong = wrongSet.has(k.midi);
    const isSingleTarget = highlightNoteMidi === k.midi;
    const isExactTargetNote = targetMidiSet.has(k.midi);

    const roleInfo =
      targetChord && (isExactTargetNote || isActive)
        ? getNoteRole(k.midi, targetChord)
        : null;

    const fingerNumber = showFingerNumbers ? targetNoteFingerMap.get(k.midi) : undefined;
    const roleColors = roleInfo ? getRoleColors(roleInfo.role) : null;

    let fill = k.isBlack ? '#1E293B' : '#FFFFFF';
    let stroke = k.isBlack ? '#0F172A' : '#CBD5E1';
    let badgeBg: string | null = null;
    let badgeText: string | null = null;

    if (isWrong) {
      fill = '#EF4444';
      stroke = '#B91C1C';
    } else if (isSingleTarget) {
      fill = '#1D4ED8';
      stroke = '#1E3A8A';
      badgeBg = '#FFFFFF';
      badgeText = k.label;
    } else if (isActive && roleColors) {
      fill = roleColors.fill;
      stroke = roleColors.stroke;
      badgeBg = '#FFFFFF';
      badgeText = roleInfo!.badge;
    } else if (isActive) {
      fill = '#0F766E';
      stroke = '#115E59';
    } else if (isExactTargetNote && roleColors) {
      // Guide highlight on keyboard
      fill = k.isBlack ? roleColors.fill : `${roleColors.fill}26`;
      stroke = roleColors.fill;
      badgeBg = roleColors.fill;
      badgeText = roleInfo!.badge;
    }

    const centerX = k.x + k.width / 2;
    const hintKey = KEY_HINT_BY_OFFSET[k.midi - startMidi];

    return (
      <g
        key={k.midi}
        className={isWrong ? 'animate-wrong-flash' : undefined}
        style={{ touchAction: 'none' }}
      >
        <rect
          x={k.x + (k.isBlack ? 0 : 1)}
          y={0}
          width={k.isBlack ? k.width : k.width - 2}
          height={k.height}
          rx={k.isBlack ? 5 : 6}
          fill={fill}
          stroke={stroke}
          strokeWidth={isExactTargetNote || isActive || isWrong ? 2 : 1.2}
          className="cursor-pointer transition-colors duration-75"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => handlePointerDown(e, k.midi)}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
        />

        {/* Role badge (R, 3, 5, 7, 9...) */}
        {badgeBg && badgeText && (
          <g pointerEvents="none">
            <circle
              cx={centerX}
              cy={k.isBlack ? k.height - 26 : k.height - 44}
              r={k.isBlack ? 10 : 13}
              fill={badgeBg}
              stroke={roleColors?.fill ?? '#1D4ED8'}
              strokeWidth={1.5}
            />
            <text
              x={centerX}
              y={k.isBlack ? k.height - 22 : k.height - 40}
              textAnchor="middle"
              fontSize={badgeText.length > 2 ? '8.5' : '10.5'}
              fontWeight="700"
              fill={badgeBg === '#FFFFFF' ? roleColors?.fill ?? '#1D4ED8' : '#FFFFFF'}
            >
              {badgeText}
            </text>
          </g>
        )}

        {/* Optional fingering badge */}
        {fingerNumber !== undefined && (
          <g pointerEvents="none">
            <rect
              x={centerX - 9}
              y={k.isBlack ? 10 : 10}
              width={18}
              height={16}
              rx={4}
              fill="#0F172A"
              opacity={0.85}
            />
            <text
              x={centerX}
              y={21}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {fingerNumber}
            </text>
          </g>
        )}

        {/* Optional computer keyboard hint */}
        {showKeyHints && hintKey && (
          <text
            x={centerX}
            y={k.isBlack ? k.height - 44 : k.height - 64}
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill={isActive || k.isBlack ? '#E2E8F0' : '#94A3B8'}
            pointerEvents="none"
          >
            [{hintKey}]
          </text>
        )}

        {/* Note name label */}
        {showNoteNames && (!k.isBlack || isActive || isExactTargetNote) && (
          <text
            x={centerX}
            y={k.isBlack ? k.height - 7 : k.height - 12}
            textAnchor="middle"
            fontSize={k.isBlack ? '9.5' : '11.5'}
            fontWeight={k.label.startsWith('C') ? '700' : '600'}
            fill={
              isWrong || isActive || isSingleTarget || k.isBlack
                ? '#FFFFFF'
                : '#475569'
            }
            pointerEvents="none"
          >
            {k.label}
          </text>
        )}
      </g>
    );
  };

  return (
    <div
      className={`keyboard-surface relative w-full rounded-2xl border bg-slate-900 p-2 sm:p-3 shadow-lg transition-shadow ${
        successGlow
          ? 'border-emerald-400 ring-2 ring-emerald-400/50'
          : 'border-slate-800'
      }`}
      style={{ touchAction: 'none' }}
    >
      {latchMode && (
        <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-medium text-teal-300">
          <span>Chế độ giữ phím chuột đang bật — nhấn từng nốt để ghép hợp âm</span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="keyboard-surface block w-full h-auto select-none"
        style={{ touchAction: 'none' }}
        role="group"
        aria-label="Bàn phím Piano và Organ tương tác"
      >
        {whiteKeys.map(renderKey)}
        {blackKeys.map(renderKey)}
      </svg>

      {/* Color Convention Legend (Section 4) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1D4ED8]" />
            Root (R)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
            Quãng 3 Trưởng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
            Quãng 3 Thứ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" />
            Quãng 5
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
            Quãng 7
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
            9/11/13/Sus
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
            Sai nốt
          </span>
        </div>
      </div>
    </div>
  );
};
