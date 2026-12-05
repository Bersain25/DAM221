import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import ESQUEMA from './esquema';

let dbPromise = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('kronabd.db');
      await db.execAsync(ESQUEMA);
      return db;
    })();
  }
  return dbPromise;
}

const hash = (clave) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, 'krona:' + clave);

export async function registrarUsuario({ nombre, correo, contrasena }) {
  if (!nombre || !correo || !contrasena) throw new Error('Completa todos los campos');
  const db = await getDb();
  const existe = await db.getFirstAsync('SELECT 1 AS x FROM USUARIO WHERE correo = ?', [correo.trim()]);
  if (existe) throw new Error('Ese correo ya esta registrado');
  const r = await db.runAsync(
    'INSERT INTO USUARIO (nombre, correo, contrasena) VALUES (?,?,?)',
    [nombre.trim(), correo.trim(), await hash(contrasena)]
  );
  return r.lastInsertRowId;
}

export async function iniciarSesion(correo, contrasena) {
  const db = await getDb();
  const u = await db.getFirstAsync('SELECT * FROM USUARIO WHERE correo = ?', [correo.trim()]);
  if (!u || u.contrasena !== (await hash(contrasena))) {
    throw new Error('Correo o contrasena incorrectos');
  }
  const { contrasena: _omitida, ...publico } = u;
  return publico;
}

export async function usuarioPorId(idUsuario) {
  const db = await getDb();
  return db.getFirstAsync(
    'SELECT id_usuario,nombre,correo,creditos_horas,calificacion,fecha_registro FROM USUARIO WHERE id_usuario = ?',
    [idUsuario]
  );
}

export async function usuarios() {
  const db = await getDb();
  return db.getAllAsync('SELECT id_usuario,nombre,correo,creditos_horas FROM USUARIO');
}

export async function categorias() {
  const db = await getDb();
  return db.getAllAsync('SELECT id_categoria,nombre,descripcion FROM CATEGORIA');
}

export async function recompensas() {
  const db = await getDb();
  return db.getAllAsync('SELECT id_recompensa,nombre,descripcion,costo_horas,stock FROM RECOMPENSA');
}

export async function consultarServiciosActivos() {
  const db = await getDb();
  return db.getAllAsync(`
    SELECT s.id_servicio,s.titulo,s.descripcion,s.duracion_horas,
           u.nombre AS usuario,c.nombre AS categoria
    FROM SERVICIO s
    INNER JOIN USUARIO u ON s.id_usuario=u.id_usuario
    INNER JOIN CATEGORIA c ON s.id_categoria=c.id_categoria
    WHERE s.estado='Activo'
  `);
}

export async function registrarServicio({ idUsuario, idCategoria, titulo, descripcion, duracion }) {
  if (duracion == null || duracion <= 0) throw new Error('La duracion debe ser mayor que cero');
  if (!titulo || !descripcion) throw new Error('Completa todos los campos');
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO SERVICIO (id_usuario,id_categoria,titulo,descripcion,duracion_horas,estado)
     VALUES (?,?,?,?,?,'Activo')`,
    [idUsuario, idCategoria, titulo, descripcion, duracion]
  );
  return r.lastInsertRowId;
}

export async function serviciosPorUsuario() {
  const db = await getDb();
  return db.getAllAsync(`
    SELECT u.nombre AS usuario,s.titulo AS servicio,s.duracion_horas
    FROM USUARIO u INNER JOIN SERVICIO s ON u.id_usuario=s.id_usuario
  `);
}

export async function serviciosPorCategoria() {
  const db = await getDb();
  return db.getAllAsync(`
    SELECT s.titulo AS servicio,c.nombre AS categoria,s.estado
    FROM SERVICIO s INNER JOIN CATEGORIA c ON s.id_categoria=c.id_categoria
  `);
}

export async function solicitudes() {
  const db = await getDb();
  return db.getAllAsync(`
    SELECT so.id_solicitud,u.nombre AS solicitante,s.titulo AS servicio,so.estado,so.horas_pactadas
    FROM SOLICITUD_SERVICIO so
    INNER JOIN USUARIO u ON so.id_solicitante=u.id_usuario
    INNER JOIN SERVICIO s ON so.id_servicio=s.id_servicio
  `);
}

export async function solicitudesEnviadas(idUsuario) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT so.id_solicitud,s.titulo AS servicio,a.nombre AS autor,so.estado,so.horas_pactadas
     FROM SOLICITUD_SERVICIO so
     INNER JOIN SERVICIO s ON so.id_servicio=s.id_servicio
     INNER JOIN USUARIO a ON s.id_usuario=a.id_usuario
     WHERE so.id_solicitante = ?`,
    [idUsuario]
  );
}

export async function solicitudesRecibidas(idUsuario) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT so.id_solicitud,s.titulo AS servicio,u.nombre AS solicitante,so.estado,so.horas_pactadas
     FROM SOLICITUD_SERVICIO so
     INNER JOIN SERVICIO s ON so.id_servicio=s.id_servicio
     INNER JOIN USUARIO u ON so.id_solicitante=u.id_usuario
     WHERE s.id_usuario = ?`,
    [idUsuario]
  );
}

export async function solicitarServicio({ idServicio, idSolicitante }) {
  const db = await getDb();
  const s = await db.getFirstAsync(
    "SELECT * FROM SERVICIO WHERE id_servicio = ? AND estado = 'Activo'",
    [idServicio]
  );
  if (!s) throw new Error('El servicio no esta disponible');
  if (s.id_usuario === idSolicitante) throw new Error('No puedes solicitar tu propio servicio');
  const u = await db.getFirstAsync('SELECT creditos_horas FROM USUARIO WHERE id_usuario = ?', [idSolicitante]);
  if (!u || u.creditos_horas < s.duracion_horas) throw new Error('No tienes horas suficientes');
  const r = await db.runAsync(
    "INSERT INTO SOLICITUD_SERVICIO (id_servicio,id_solicitante,estado,horas_pactadas) VALUES (?,?,'Pendiente',?)",
    [idServicio, idSolicitante, s.duracion_horas]
  );
  return r.lastInsertRowId;
}

export async function responderSolicitud(idSolicitud, aceptar) {
  const db = await getDb();
  const r = await db.runAsync(
    `UPDATE SOLICITUD_SERVICIO SET estado = ?, fecha_respuesta = CURRENT_TIMESTAMP
     WHERE id_solicitud = ? AND estado = 'Pendiente'`,
    [aceptar ? 'Aceptado' : 'Rechazado', idSolicitud]
  );
  if (r.changes === 0) throw new Error('La solicitud ya fue respondida');
}

export async function completarSolicitud(idSolicitud) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const sol = await db.getFirstAsync(
      `SELECT so.id_solicitante,so.horas_pactadas,s.id_usuario AS id_autor,s.titulo
       FROM SOLICITUD_SERVICIO so
       INNER JOIN SERVICIO s ON s.id_servicio=so.id_servicio
       WHERE so.id_solicitud = ? AND so.estado = 'Aceptado'`,
      [idSolicitud]
    );
    if (!sol) throw new Error('La solicitud debe estar aceptada para completarse');
    const pagador = await db.getFirstAsync(
      'SELECT creditos_horas FROM USUARIO WHERE id_usuario = ?',
      [sol.id_solicitante]
    );
    if (pagador.creditos_horas < sol.horas_pactadas) {
      throw new Error('El solicitante no tiene horas suficientes');
    }
    await db.runAsync(
      'UPDATE USUARIO SET creditos_horas = ROUND(creditos_horas - ?, 2) WHERE id_usuario = ?',
      [sol.horas_pactadas, sol.id_solicitante]
    );
    await db.runAsync(
      'UPDATE USUARIO SET creditos_horas = ROUND(creditos_horas + ?, 2) WHERE id_usuario = ?',
      [sol.horas_pactadas, sol.id_autor]
    );
    await db.runAsync(
      `INSERT INTO HISTORIAL_TRANSACCION
        (id_solicitud,id_usuario_emisor,id_usuario_receptor,cantidad_horas,concepto)
       VALUES (?,?,?,?,?)`,
      [idSolicitud, sol.id_solicitante, sol.id_autor, sol.horas_pactadas, 'Pago por ' + sol.titulo]
    );
    await db.runAsync(
      "UPDATE SOLICITUD_SERVICIO SET estado = 'Completado' WHERE id_solicitud = ?",
      [idSolicitud]
    );
  });
}

export async function canjearRecompensa({ idUsuario, idRecompensa }) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const rec = await db.getFirstAsync('SELECT * FROM RECOMPENSA WHERE id_recompensa = ?', [idRecompensa]);
    if (!rec) throw new Error('La recompensa no existe');
    if (rec.stock <= 0) throw new Error('Recompensa agotada');
    const u = await db.getFirstAsync('SELECT creditos_horas FROM USUARIO WHERE id_usuario = ?', [idUsuario]);
    if (!u || u.creditos_horas < rec.costo_horas) throw new Error('No tienes horas suficientes');
    await db.runAsync(
      'UPDATE USUARIO SET creditos_horas = ROUND(creditos_horas - ?, 2) WHERE id_usuario = ?',
      [rec.costo_horas, idUsuario]
    );
    await db.runAsync('UPDATE RECOMPENSA SET stock = stock - 1 WHERE id_recompensa = ?', [idRecompensa]);
    await db.runAsync(
      'INSERT INTO CANJE_RECOMPENSA (id_usuario,id_recompensa,horas_gastadas) VALUES (?,?,?)',
      [idUsuario, idRecompensa, rec.costo_horas]
    );
  });
}

export async function conteos() {
  const db = await getDb();
  return db.getAllAsync(`
    SELECT 'USUARIO' AS tabla,COUNT(*) AS registros FROM USUARIO
    UNION ALL SELECT 'CATEGORIA',COUNT(*) FROM CATEGORIA
    UNION ALL SELECT 'SERVICIO',COUNT(*) FROM SERVICIO
    UNION ALL SELECT 'SOLICITUD_SERVICIO',COUNT(*) FROM SOLICITUD_SERVICIO
    UNION ALL SELECT 'HISTORIAL_TRANSACCION',COUNT(*) FROM HISTORIAL_TRANSACCION
    UNION ALL SELECT 'RECOMPENSA',COUNT(*) FROM RECOMPENSA
    UNION ALL SELECT 'CANJE_RECOMPENSA',COUNT(*) FROM CANJE_RECOMPENSA
  `);
}