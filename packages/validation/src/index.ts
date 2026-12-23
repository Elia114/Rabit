import { z } from 'zod';

/** Celular peruano; acepta espacios y prefijo +51, y devuelve formato E.164. */
export const peruvianMobile = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, '').replace(/^(\+?51)(?=9\d{8}$)/, ''))
  .pipe(z.string().regex(/^9\d{8}$/, 'Ingresa un celular peruano de 9 dígitos'))
  .transform((value) => `+51${value}`);

export const dni = z.string().regex(/^\d{8}$/, 'El DNI tiene 8 dígitos');

/** RUC con verificación del dígito de control (módulo 11). */
export const ruc = z
  .string()
  .regex(/^(10|15|16|17|20)\d{9}$/, 'El RUC tiene 11 dígitos')
  .refine((value) => {
    const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((total, weight, i) => total + weight * Number(value[i]), 0);
    return (11 - (sum % 11)) % 10 === Number(value[10]);
  }, 'El RUC no es válido');

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Ingresa tu nombre').max(120),
  email: z.email('Ingresa un correo válido'),
  phone: peruvianMobile,
  password: z.string().min(8, 'Usa al menos 8 caracteres').max(72),
});
export type SignUpInput = z.input<typeof signUpSchema>;

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  line: z.string().trim().min(5, 'Ingresa la dirección').max(200),
  reference: z.string().trim().max(200).optional(),
  district: z.string().trim().min(2, 'Ingresa el distrito'),
  // Límites aproximados del Perú.
  lat: z.number().min(-18.4).max(0.1),
  lng: z.number().min(-81.4).max(-68.6),
});

export const deliveryCode = z.string().regex(/^\d{4}$/, 'El código tiene 4 dígitos');
