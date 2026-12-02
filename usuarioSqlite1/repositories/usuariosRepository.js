import { getDatabase } from '../database/database';

export const obtenerUsuarios = async () => {
  try {
    const db = await getDatabase();
    const usuarios = await db.getAllAsync(
      'SELECT id, nombre, edad FROM usuarios ORDER BY id DESC;'
    );
    return usuarios;
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    throw error;
  }
};

export const obtenerUsuarioPorId = async (id) => {
  try {
    const db = await getDatabase();
    const usuario = await db.getFirstAsync(
      'SELECT id, nombre, edad FROM usuarios WHERE id = ?;',
      [id]
    );
    return usuario;
  } catch (error) {
    console.error('Error al obtener usuario por id:', error);
    throw error;
  }
};

export const crearUsuario = async (usuario) => {
  try {
    const db = await getDatabase();
    const resultado = await db.runAsync(
      'INSERT INTO usuarios (nombre, edad) VALUES (?, ?);',
      [usuario.nombre, usuario.edad]
    );
    return {
      id: resultado.lastInsertRowId,
      nombre: usuario.nombre,
      edad: usuario.edad,
    };
  } catch (error) {
    console.error('Error al crear usuario:', error);
    throw error;
  }
};

export const actualizarUsuario = async (id, usuario) => {
  try {
    const db = await getDatabase();
    const resultado = await db.runAsync(
      'UPDATE usuarios SET nombre = ?, edad = ? WHERE id = ?;',
      [usuario.nombre, usuario.edad, id]
    );
    return resultado.changes > 0;
  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    throw error;
  }
};

export const eliminarUsuario = async (id) => {
  try {
    const db = await getDatabase();
    const resultado = await db.runAsync(
      'DELETE FROM usuarios WHERE id = ?;',
      [id]
    );
    return resultado.changes > 0;
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    throw error;
  }
};
