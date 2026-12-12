import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import {
  classifyClientAqi,
  getCategoryMeta,
  getContextualDailyAdvice,
  windDegreesToCompass,
} from '../utils/cpcb';
import { AqiGauge } from '../components/AqiGauge';

describe('CPCB Frontend Utilities', () => {
  it('classifies all 6 Indian AQI categories correctly', () => {
    expect(classifyClientAqi(35)).toBe('Good');
    expect(classifyClientAqi(88)).toBe('Satisfactory');
    expect(classifyClientAqi(150)).toBe('Moderate');
    expect(classifyClientAqi(245)).toBe('Poor');
    expect(classifyClientAqi(345)).toBe('Very Poor');
    expect(classifyClientAqi(450)).toBe('Severe');
  });

  it('returns color-independent labels and compass directions', () => {
    const meta = getCategoryMeta('Poor');
    expect(meta.shortLabel).toBe('POOR');
    expect(meta.range).toBe('201–300');
    expect(windDegreesToCompass(90)).toBe('E');
    expect(windDegreesToCompass(180)).toBe('S');
  });

  it('generates contextual advice without claiming zero risk', () => {
    const severeAdvice = getContextualDailyAdvice(360).join(' ');
    expect(severeAdvice).toContain('no mask eliminates all risk');
  });
});

describe('AqiGauge Accessibility & Rendering', () => {
  it('renders numeric AQI, text category badge, and prominent driver without axe violations', async () => {
    const { container } = render(
      <AqiGauge aqi={164} category="Moderate" prominentPollutant="PM2.5" isOfficialCpcbValid />,
    );

    expect(screen.getByText('164')).toBeInTheDocument();
    expect(screen.getByText(/MODERATE/i)).toBeInTheDocument();
    expect(screen.getByText(/Driver: PM2.5/i)).toBeInTheDocument();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
