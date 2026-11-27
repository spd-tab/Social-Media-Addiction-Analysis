export interface RiskPalette {
  hex: string;
  textClass: string;
  bgClass: string;
  dotBg: string;
  label: string;
}

export function getRiskPalette(levelRaw: string): RiskPalette {
  const normalized = (levelRaw || '').trim().toLowerCase();

  if (normalized.includes('low')) {
    return {
      hex: '#16A34A',
      textClass: 'text-[#15803D]',
      bgClass: 'bg-[#DCFCE7]',
      dotBg: '#16A34A',
      label: levelRaw || 'Low',
    };
  }
  if (normalized.includes('mod')) {
    return {
      hex: '#D97706',
      textClass: 'text-[#B45309]',
      bgClass: 'bg-[#FEF3C7]',
      dotBg: '#D97706',
      label: levelRaw || 'Moderate',
    };
  }
  if (normalized.includes('sev') || normalized.includes('very') || normalized.includes('crit')) {
    return {
      hex: '#DC2626',
      textClass: 'text-[#B91C1C]',
      bgClass: 'bg-[#FEE2E2]',
      dotBg: '#DC2626',
      label: levelRaw || 'Severe',
    };
  }
  // High (orange)
  return {
    hex: '#EA580C',
    textClass: 'text-[#C2410C]',
    bgClass: 'bg-[#FFEDD5]',
    dotBg: '#EA580C',
    label: levelRaw || 'High',
  };
}
