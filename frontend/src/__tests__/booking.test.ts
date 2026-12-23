import { loginSchema, registerSchema } from '../schemas/auth';
import { bookingSchema } from '../schemas/booking';
import { addDays, km, nightsBetween } from '../utils/booking';

test('counts nights', () => {
  expect(nightsBetween('2026-12-28', '2026-12-30')).toBe(2);
});

test('adds a day across the new year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
});

test('measures Mohali to Chandigarh', () => {
  const d = km(30.7046, 76.7179, 30.7333, 76.7794);
  expect(d).toBeGreaterThan(6);
  expect(d).toBeLessThan(7.5);
});

test('rejects check-out before check-in', () => {
  const r = bookingSchema.safeParse({ checkIn: '2026-12-30', checkOut: '2026-12-28', guests: '2' });
  expect(r.success).toBe(false);
});

test('rejects a bad email', () => {
  expect(loginSchema.safeParse({ email: 'abc', password: '123456' }).success).toBe(false);
});

test('rejects different passwords', () => {
  const r = registerSchema.safeParse({
    username: 'kabir', email: 'a@b.com', password: '123456', confirm: '654321',
  });
  expect(r.success).toBe(false);
});