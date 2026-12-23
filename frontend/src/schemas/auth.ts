import { z } from 'zod';

const email = z.string().trim().email('Enter a valid email');
const password = z.string().min(6, 'At least 6 characters');

export const loginSchema = z.object({ email, password });
export const forgotSchema = z.object({ email });
export const registerSchema = z.object({
  username: z.string().trim().min(3, 'At least 3 characters'),
  email, password, confirm: z.string(),
}).refine(d => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });