import {
  addDays, EXTRA_GUEST_FEE, INCLUDED_GUESTS, iso, km, nightsBetween, stayPrice,
} from '../utils/booking';

describe('stayPrice', () => {
  it('has no extra charge up to 3 guests', () => {
    expect(INCLUDED_GUESTS).toBe(3);
    expect(stayPrice(2500, 2, 1)).toBe(5000);
    expect(stayPrice(2500, 2, 3)).toBe(5000);
  });

  it('adds the fee for the 4th guest every night', () => {
    expect(EXTRA_GUEST_FEE).toBe(150);
    expect(stayPrice(2500, 2, 4)).toBe(5300);
  });
});

describe('dates', () => {
  it('counts nights across a new year', () => {
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('moves to the next month', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('pads the month and day', () => {
    expect(iso(new Date(2027, 0, 5))).toBe('2027-01-05');
  });
});

describe('distance', () => {
  it('is zero for the same place', () => {
    expect(km(30.7, 76.7, 30.7, 76.7)).toBe(0);
  });

  it('is about 111 km for one degree of latitude', () => {
    expect(km(30, 76, 31, 76)).toBeCloseTo(111.2, 1);
  });
});