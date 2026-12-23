import { z } from 'zod';


const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
export const bookingSchema = z.object({
  checkIn: date, checkOut: date,
  guests: z.string().regex(/^[1-4]$/, 'Enter 1 to 4'),
}).refine(d => d.checkOut > d.checkIn, { message: 'Must be after check-in', path: ['checkOut'] });