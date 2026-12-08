// Sceau institutionnel UEH / République d'Haïti et générateur SVG déterministe de QR Code
import React from 'react';

export const OfficialSealSvg: React.FC<{ className?: string }> = ({
  className = 'h-16 w-16',
}) => (
  <svg
    viewBox="0 0 100 100"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Sceau Université d'État d'Haïti"
  >
    <circle cx="50" cy="50" r="46" stroke="#14307A" strokeWidth="2.5" />
    <circle cx="50" cy="50" r="41" stroke="#C9971C" strokeWidth="1" strokeDasharray="3 2" />
    <circle cx="50" cy="50" r="32" fill="#E8EEFB" stroke="#14307A" strokeWidth="1.5" />
    {/* Bandeau bleu et rouge symbolique */}
    <path d="M24 52 H76 V59 H24 Z" fill="#14307A" />
    <path d="M24 59 H76 V66 H24 Z" fill="#C8102E" />
    {/* Palmiste central stylisé */}
    <path d="M50 30 L50 52" stroke="#0E9F6E" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M50 32 C42 29, 36 33, 34 37" stroke="#0E9F6E" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M50 32 C58 29, 64 33, 66 37" stroke="#0E9F6E" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M50 35 C43 35, 38 39, 37 43" stroke="#0E9F6E" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M50 35 C57 35, 62 39, 63 43" stroke="#0E9F6E" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="50" cy="27" r="3" fill="#C9971C" />
    <text
      x="50"
      y="79"
      textAnchor="middle"
      fill="#14307A"
      fontSize="7"
      fontWeight="700"
      fontFamily="serif"
    >
      UEH · DReg
    </text>
  </svg>
);

export const QrCodeSvg: React.FC<{
  value: string;
  size?: number;
}> = ({ value, size = 84 }) => {
  const grid = 21;
  // Hash déterministe du contenu pour dessiner les modules QR
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderPixel = (r: number, c: number) => {
    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      if (isFinder(r, c)) {
        if (finderPixel(r, c)) cells.push({ r, c });
      } else {
        const h = Math.abs(Math.imul(seed ^ (r * 31 + c * 17), 2654435761));
        if (h % 2 === 0) cells.push({ r, c });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="rounded border border-slate-200 bg-white p-1"
      aria-label={`Code QR de vérification ${value}`}
    >
      <rect width={grid} height={grid} fill="#FFFFFF" />
      {cells.map((cell, idx) => (
        <rect
          key={idx}
          x={cell.c}
          y={cell.r}
          width="1"
          height="1"
          fill="#0F172A"
        />
      ))}
    </svg>
  );
};

export const EntityLogoMark: React.FC<{
  sigle: string;
  nomComplet?: string;
  logoDataUrl?: string;
  accentColor?: string;
  className?: string;
}> = ({
  sigle,
  nomComplet,
  logoDataUrl,
  accentColor = '#14307A',
  className = 'h-16 w-16',
}) => {
  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt={`Logo ${sigle}${nomComplet ? ` — ${nomComplet}` : ''}`}
        className={`${className} shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1`}
      />
    );
  }
  const cleanSigle = (sigle || 'UEH').toUpperCase().slice(0, 7);
  const fontSize = cleanSigle.length >= 6 ? 12 : cleanSigle.length >= 5 ? 14 : 17;
  return (
    <svg
      viewBox="0 0 80 80"
      className={`${className} shrink-0 rounded-lg border border-slate-200 bg-white p-1`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`Logo ${cleanSigle}`}
    >
      <rect
        x="4"
        y="4"
        width="72"
        height="72"
        rx="12"
        fill="#F8FAFC"
        stroke={accentColor}
        strokeWidth="2.5"
      />
      <rect
        x="9"
        y="9"
        width="62"
        height="62"
        rx="8"
        stroke="#C9971C"
        strokeWidth="1"
        strokeDasharray="3 2"
      />
      <path d="M16 20 H64" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
      <text
        x="40"
        y="45"
        textAnchor="middle"
        fill={accentColor}
        fontSize={fontSize}
        fontWeight="800"
        fontFamily="sans-serif"
      >
        {cleanSigle}
      </text>
      <text
        x="40"
        y="60"
        textAnchor="middle"
        fill="#64748B"
        fontSize="8"
        fontWeight="700"
        fontFamily="serif"
      >
        UEH
      </text>
    </svg>
  );
};
