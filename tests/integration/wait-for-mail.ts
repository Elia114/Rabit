import { newAccount, sql } from './helpers';

/**
 * Recién iniciado, Supabase local tarda unos 10 s en cargar las plantillas de correo de RABIT y
 * mientras tanto envía las suyas, sin código. Las pruebas empiezan cuando ya llega un código.
 */
export default async function waitForMailTemplates() {
  for (let attempt = 1; ; attempt++) {
    try {
      await newAccount('Comprobación de correo');
      break;
    } catch (error) {
      if (attempt === 6) throw error;
    }
  }
  await sql.end();
}
