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

export const profileSchema = z.object({
  fullName: signUpSchema.shape.fullName,
  phone: peruvianMobile,
});
export const emailCode = z.string().trim().regex(/^\d{6}$/, 'El código tiene 6 dígitos');
export const passwordSchema = signUpSchema.shape.password;

export const courierSchema = z
  .object({
    documentType: z.enum(['DNI', 'CE', 'PASSPORT']),
    documentNumber: z.string().trim(),
    vehicle: z.enum(['walking', 'bicycle', 'motorcycle', 'car']),
    plate: z.string().trim(),
  })
  .superRefine((value, context) => {
    const pattern = value.documentType === 'DNI' ? /^\d{8}$/ : /^[A-Za-z0-9]{6,15}$/;
    if (!pattern.test(value.documentNumber)) {
      context.addIssue({
        code: 'custom', path: ['documentNumber'], message: 'Revisa el número de documento',
      });
    }
    if (['motorcycle', 'car'].includes(value.vehicle) && !value.plate) {
      context.addIssue({ code: 'custom', path: ['plate'], message: 'Ingresa la placa' });
    }
  });

export const merchantSchema = z.object({
  name: z.string().trim().min(2, 'Ingresa el nombre del negocio').max(120),
  categoryId: z.uuid('Elige una categoría'),
  legalName: z.string().trim().min(3, 'Ingresa la razón social').max(200),
  ruc,
  phone: peruvianMobile,
  line: addressSchema.shape.line,
  district: addressSchema.shape.district,
  lat: z.coerce.number('Ingresa la latitud').min(-18.4, 'Fuera del Perú').max(0.1, 'Fuera del Perú'),
  lng: z.coerce.number('Ingresa la longitud').min(-81.4, 'Fuera del Perú').max(-68.6, 'Fuera del Perú'),
});

/** Cuenta donde RABIT paga al repartidor. Yape y Plin usan el celular; el banco, el CCI. */
export const payoutSchema = z
  .object({
    kind: z.enum(['bank', 'yape', 'plin']),
    bankName: z.string().trim().max(60),
    accountNumber: z.string().transform((value) => value.replace(/[\s-]/g, '')),
    holderName: z.string().trim().min(2, 'Ingresa el nombre del titular').max(120),
  })
  .transform((value, context) => {
    if (value.kind === 'bank') {
      if (!value.bankName) {
        context.addIssue({ code: 'custom', path: ['bankName'], message: 'Ingresa el banco' });
      }
      if (!/^\d{20}$/.test(value.accountNumber)) {
        context.addIssue({
          code: 'custom', path: ['accountNumber'], message: 'El CCI tiene 20 dígitos',
        });
      }
      return value;
    }
    const phone = peruvianMobile.safeParse(value.accountNumber);
    if (!phone.success) {
      context.addIssue({
        code: 'custom', path: ['accountNumber'], message: 'Ingresa un celular peruano de 9 dígitos',
      });
      return value;
    }
    return { ...value, bankName: '', accountNumber: phone.data };
  });

/** Primer mensaje de error por campo, listo para mostrarse junto a cada entrada. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) result[String(issue.path[0] ?? '')] ??= issue.message;
  return result;
}
