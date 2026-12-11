import { describe, expect, it } from 'vitest';
import {
  durationToSeconds,
  formatClock,
  formatDate,
  initials,
  sortName,
} from './format';

describe('formatClock', () => {
  it('memformat detik menjadi menit dan jam', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(620)).toBe('10:20');
    expect(formatClock(3549)).toBe('59:09');
    expect(formatClock(3723)).toBe('1:02:03');
  });

  it('tidak menampilkan nilai negatif', () => {
    expect(formatClock(-5)).toBe('0:00');
  });
});

describe('durationToSeconds', () => {
  it('mengubah durasi YAML menjadi detik', () => {
    expect(durationToSeconds('10:20')).toBe(620);
    expect(durationToSeconds('1:02:03')).toBe(3723);
    expect(durationToSeconds(undefined)).toBe(0);
    expect(durationToSeconds('bukan durasi')).toBe(0);
  });
});

describe('initials', () => {
  it('mengambil inisial tanpa gelar', () => {
    expect(initials('Ustadz Abdul Somad')).toBe('AS');
    expect(initials('Ustadzah Halimah Alaydrus')).toBe('HA');
    expect(initials('Adi Hidayat')).toBe('AH');
  });

  it('memberi fallback untuk nama kosong', () => {
    expect(initials('Ustadz')).toBe('M');
  });
});

describe('sortName', () => {
  it('mengabaikan gelar untuk pengurutan', () => {
    expect(sortName('Ustadz Abdul Somad')).toBe('abdul somad');
    expect(sortName('Ustadzah Halimah Alaydrus')).toBe('halimah alaydrus');
  });
});

describe('formatDate', () => {
  it('memformat tanggal ISO dalam bahasa Indonesia', () => {
    expect(formatDate('2025-03-17')).toContain('2025');
    expect(formatDate('2025-03-17')).toContain('Maret');
    expect(formatDate(undefined)).toBe('');
  });
});
