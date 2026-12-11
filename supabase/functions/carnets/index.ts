// Función `carnets`: emite los QR de los carnets (RF-18) y revoca los anteriores (RF-23).
// POST JSON: { estudianteIds: string[] }
// Devuelve [{ estudianteId, codigo }]. El código va en el QR como "RUVI1:<token>".
// En la base solo se guarda el hash SHA-256 del token (RNF-05): una foto vieja del carnet deja de servir.
import { clienteAdmin, ErrorHttp, exigirCoordinador, exigirMismoColegio, manejar } from '../_compartido/servidor.ts';

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(texto: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve((req) => manejar(req, async (req) => {
  const admin = clienteAdmin();
  const yo = await exigirCoordinador(admin, req);
  const { estudianteIds } = await req.json().catch(() => ({ estudianteIds: [] }));
  if (!Array.isArray(estudianteIds) || estudianteIds.length === 0) throw new ErrorHttp(400, 'Elige al menos un estudiante.');
  if (estudianteIds.length > 500) throw new ErrorHttp(400, 'Máximo 500 carnets por vez.');

  const { data: estudiantes } = await admin.from('students').select('id,school_id').in('id', estudianteIds);
  if (!estudiantes || estudiantes.length !== estudianteIds.length) throw new ErrorHttp(404, 'Algún estudiante no existe.');
  for (const e of estudiantes) exigirMismoColegio(yo, e.school_id);

  const ahora = new Date().toISOString();
  const resultado: { estudianteId: string; codigo: string }[] = [];
  for (const id of estudianteIds as string[]) {
    await admin.from('qr_credentials').update({ revoked_at: ahora }).eq('student_id', id).is('revoked_at', null);
    const token = base64url(crypto.getRandomValues(new Uint8Array(24)));
    const { error } = await admin.from('qr_credentials').insert({ student_id: id, token_hash: await sha256Hex(token) });
    if (error) throw new ErrorHttp(500, `No se pudo emitir el carnet: ${error.message}`);
    resultado.push({ estudianteId: id, codigo: `RUVI1:${token}` });
  }
  await admin.from('audit_log').insert({
    actor_id: yo.id, action: 'emitir_carnets', entity: 'qr_credentials', details: { cantidad: resultado.length },
  });
  return resultado;
}));
