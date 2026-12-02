import * as usuariosRepository from '../repositories/usuariosRepository';

const validarUsuario = (datos) => {
  if (!datos || typeof datos !== 'object') {
    throw new Error('Los datos del usuario son obligatorios.');
  }

  const nombreLimpio = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';

  if (!nombreLimpio) {
    throw new Error('El nombre es obligatorio.');
  }

  if (nombreLimpio.length < 2) {
    throw new Error('El nombre debe tener al menos 2 caracteres.');
  }

  if (nombreLimpio.length > 80) {
    throw new Error('El nombre no puede tener más de 80 caracteres.');
  }

  const edadTexto = datos.edad !== undefined && datos.edad !== null
    ? String(datos.edad).trim()
    : '';

  if (!edadTexto) {
    throw new Error('La edad es obligatoria.');
  }

  if (!/^\d+$/.test(edadTexto)) {
    throw new Error('La edad debe ser un número entero válido.');
  }

  const edadNumero = Number(edadTexto);

  if (edadNumero < 1 || edadNumero > 120) {
    throw new Error('La edad debe estar entre 1 y 120 años.');
  }

  return {
    nombre: nombreLimpio,
    edad: edadNumero,
  };
};

const validarId = (id) => {
  const idNumero = Number(id);
  if (!Number.isInteger(idNumero) || idNumero <= 0) {
    throw new Error('El identificador del usuario no es válido.');
  }
  return idNumero;
};

export const obtenerUsuarios = async () => {
  try {
    return await usuariosRepository.obtenerUsuarios();
  } catch (error) {
    console.error('Error en servicio al obtener usuarios:', error);
    throw new Error('No se pudo cargar la lista de usuarios.');
  }
};

export const obtenerUsuarioPorId = async (id) => {
  const idValido = validarId(id);
  try {
    const usuario = await usuariosRepository.obtenerUsuarioPorId(idValido);
    if (!usuario) {
      throw new Error('El usuario no existe.');
    }
    return usuario;
  } catch (error) {
    if (error.message === 'El usuario no existe.') {
      throw error;
    }
    console.error('Error en servicio al obtener usuario:', error);
    throw new Error('No se pudo obtener la información del usuario.');
  }
};

export const crearUsuario = async (datos) => {
  const usuarioValido = validarUsuario(datos);
  try {
    return await usuariosRepository.crearUsuario(usuarioValido);
  } catch (error) {
    console.error('Error en servicio al crear usuario:', error);
    throw new Error('No se pudo guardar el usuario.');
  }
};

export const actualizarUsuario = async (id, datos) => {
  const idValido = validarId(id);
  const usuarioValido = validarUsuario(datos);
  try {
    const actualizado = await usuariosRepository.actualizarUsuario(idValido, usuarioValido);
    if (!actualizado) {
      throw new Error('No se encontró el usuario para actualizar.');
    }
    return {
      id: idValido,
      ...usuarioValido,
    };
  } catch (error) {
    if (error.message === 'No se encontró el usuario para actualizar.') {
      throw error;
    }
    console.error('Error en servicio al actualizar usuario:', error);
    throw new Error('No se pudo actualizar el usuario.');
  }
};

export const eliminarUsuario = async (id) => {
  const idValido = validarId(id);
  try {
    const eliminado = await usuariosRepository.eliminarUsuario(idValido);
    if (!eliminado) {
      throw new Error('No se encontró el usuario para eliminar.');
    }
    return true;
  } catch (error) {
    if (error.message === 'No se encontró el usuario para eliminar.') {
      throw error;
    }
    console.error('Error en servicio al eliminar usuario:', error);
    throw new Error('No se pudo eliminar el usuario.');
  }
};
