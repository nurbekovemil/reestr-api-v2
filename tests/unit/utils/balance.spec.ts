import { describe, it, expect } from 'vitest';
import { calculateBalance } from '../../../src/utils/balance';

describe('calculateBalance', () => {
  it('should calculate balance correctly with all values', () => {
    const balance = calculateBalance(1000, 200, 300);

    expect(balance.total).toBe(1000);
    expect(balance.blocked).toBe(200);
    expect(balance.pledged).toBe(300);
    expect(balance.available).toBe(500); // 1000 - 200 - 300
  });

  it('should handle zero blocked and pledged', () => {
    const balance = calculateBalance(1000, 0, 0);

    expect(balance.total).toBe(1000);
    expect(balance.blocked).toBe(0);
    expect(balance.pledged).toBe(0);
    expect(balance.available).toBe(1000);
  });

  it('should not allow negative available', () => {
    const balance = calculateBalance(100, 50, 100); // blocked + pledged > total

    expect(balance.available).toBe(0); // Should not be negative
    expect(balance.total).toBe(100);
    expect(balance.blocked).toBe(50);
    expect(balance.pledged).toBe(100);
  });

  it('should handle default values for blocked and pledged', () => {
    const balance = calculateBalance(500);

    expect(balance.total).toBe(500);
    expect(balance.blocked).toBe(0);
    expect(balance.pledged).toBe(0);
    expect(balance.available).toBe(500);
  });

  it('should calculate partial blocking', () => {
    const balance = calculateBalance(1000, 250, 0);

    expect(balance.total).toBe(1000);
    expect(balance.blocked).toBe(250);
    expect(balance.pledged).toBe(0);
    expect(balance.available).toBe(750);
  });

  it('should calculate partial pledging', () => {
    const balance = calculateBalance(1000, 0, 400);

    expect(balance.total).toBe(1000);
    expect(balance.blocked).toBe(0);
    expect(balance.pledged).toBe(400);
    expect(balance.available).toBe(600);
  });
});