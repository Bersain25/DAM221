import * as SQLite from 'expo-sqlite';

let dbInstance = null;
let dbPromise = null;

export const getDatabase = async () => {
  if (dbInstance) {
    return dbInstance;
  }

  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('usuarios.db');
  }

  try {
    dbInstance = await dbPromise;
    return dbInstance;
  } catch (error) {
    dbPromise = null;
    console.error('Error al abrir la base de datos:', error);
    throw error;
  }
};

export const initDatabase = async () => {
  try {
    const db = await getDatabase();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        edad INTEGER NOT NULL
      );
    `);
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
    throw error;
  }
};
