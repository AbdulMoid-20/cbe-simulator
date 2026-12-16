const { z } = require('zod');
const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const password = z.string().min(8, 'At least 8 characters').max(128)
  .regex(/[a-z]/, 'Add a lowercase letter').regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number').regex(/[^A-Za-z0-9]/, 'Add a symbol');

exports.register = z.object({
  fullName: z.string().trim().min(2).max(100),
  email, password, confirmPassword: z.string(),
  icmaRegNo: z.string().trim().max(30).optional().or(z.literal('')),
  level: z.literal('OL-1').default('OL-1'),
}).refine(d => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

exports.login = z.object({ email, password: z.string().min(1), rememberMe: z.boolean().optional() });
exports.forgot = z.object({ email });
exports.reset = z.object({ token: z.string().length(64), password, confirmPassword: z.string() })
  .refine(d => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
