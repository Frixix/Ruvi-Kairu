// Función `cuentas`: la coordinación del colegio crea y administra cuentas (RF-17, RF-25).
// Acciones (POST JSON):
//   { accion: 'crear', rol: 'parent' | 'monitor', nombre, usuario, clave?, estudianteId? }
//   { accion: 'restablecer', perfilId }
//   { accion: 'vincular', perfilId, estudianteId }
// Responde con el usuario y la clave para entregarlos a la familia o a la monitora.
import {
  claveNueva, clienteAdmin, correoDeUsuario, ErrorHttp, exigirCoordinador, exigirMismoColegio, manejar,
} from '../_compartido/servidor.ts';

const usuarioValido = /^[a-z0-9._-]{3,40}$/;

Deno.serve((req) => manejar(req, async (req) => {
  const admin = clienteAdmin();
  const yo = await exigirCoordinador(admin, req);
  const cuerpo = await req.json().catch(() => ({}));

  async function colegioDeEstudiante(id: string) {
    const { data } = await admin.from('students').select('school_id').eq('id', id).single();
    if (!data) throw new ErrorHttp(404, 'No existe ese estudiante.');
    exigirMismoColegio(yo, data.school_id);
    return data.school_id as string;
  }

  async function perfilDelColegio(id: string) {
    const { data } = await admin.from('profiles').select('id,role,school_id,username,full_name').eq('id', id).single();
    if (!data) throw new ErrorHttp(404, 'No existe esa cuenta.');
    exigirMismoColegio(yo, data.school_id);
    if (data.role !== 'parent' && data.role !== 'monitor') {
      throw new ErrorHttp(403, 'Solo se administran cuentas de familias y monitoras.');
    }
    return data;
  }

  async function auditar(accion: string, entidadId: string, detalles: Record<string, unknown>) {
    await admin.from('audit_log').insert({ actor_id: yo.id, action: accion, entity: 'profiles', entity_id: entidadId, details: detalles });
  }

  switch (cuerpo.accion) {
    case 'crear': {
      const rol = cuerpo.rol;
      const nombre = String(cuerpo.nombre ?? '').trim();
      const usuario = String(cuerpo.usuario ?? '').trim().toLowerCase();
      if (rol !== 'parent' && rol !== 'monitor') throw new ErrorHttp(400, 'El rol debe ser familia o monitora.');
      if (nombre.length < 3) throw new ErrorHttp(400, 'Escribe el nombre completo.');
      if (!usuarioValido.test(usuario)) {
        throw new ErrorHttp(400, 'El usuario solo puede tener minúsculas, números, punto, guion y guion bajo (3 a 40).');
      }
      const schoolId = cuerpo.estudianteId
        ? await colegioDeEstudiante(cuerpo.estudianteId)
        : (yo.role === 'admin' ? cuerpo.schoolId : yo.school_id);
      if (!schoolId) throw new ErrorHttp(400, 'Falta el colegio.');

      const { data: existe } = await admin.from('profiles').select('id').eq('username', usuario).maybeSingle();
      if (existe) throw new ErrorHttp(409, `El usuario ${usuario} ya existe. Elige otro.`);

      const clave = typeof cuerpo.clave === 'string' && cuerpo.clave.length >= 8 ? cuerpo.clave : claveNueva();
      const { data: creado, error } = await admin.auth.admin.createUser({
        email: correoDeUsuario(usuario), password: clave, email_confirm: true,
      });
      if (error || !creado.user) throw new ErrorHttp(409, `No se pudo crear la cuenta: ${error?.message ?? 'sin detalle'}`);

      const id = creado.user.id;
      const { error: ePerfil } = await admin.from('profiles').insert({
        id, school_id: schoolId, role: rol, full_name: nombre, username: usuario,
      });
      if (ePerfil) {
        await admin.auth.admin.deleteUser(id);
        throw new ErrorHttp(500, `No se pudo guardar el perfil: ${ePerfil.message}`);
      }
      if (rol === 'parent' && cuerpo.estudianteId) {
        await admin.from('guardians').insert({ parent_id: id, student_id: cuerpo.estudianteId });
      }
      await auditar('crear_cuenta', id, { rol, usuario });
      return { id, nombre, usuario, clave };
    }

    case 'restablecer': {
      const p = await perfilDelColegio(String(cuerpo.perfilId ?? ''));
      const clave = claveNueva();
      const { error } = await admin.auth.admin.updateUserById(p.id, { password: clave });
      if (error) throw new ErrorHttp(500, `No se pudo cambiar la clave: ${error.message}`);
      await auditar('restablecer_clave', p.id, {});
      return { id: p.id, nombre: p.full_name, usuario: p.username, clave };
    }

    case 'vincular': {
      const p = await perfilDelColegio(String(cuerpo.perfilId ?? ''));
      if (p.role !== 'parent') throw new ErrorHttp(400, 'Solo se vinculan estudiantes a cuentas de familia.');
      await colegioDeEstudiante(String(cuerpo.estudianteId ?? ''));
      const { error } = await admin.from('guardians')
        .upsert({ parent_id: p.id, student_id: cuerpo.estudianteId }, { onConflict: 'parent_id,student_id' });
      if (error) throw new ErrorHttp(500, error.message);
      await auditar('vincular_estudiante', p.id, { estudianteId: cuerpo.estudianteId });
      return { ok: true };
    }

    default:
      throw new ErrorHttp(400, 'Acción desconocida.');
  }
}));
