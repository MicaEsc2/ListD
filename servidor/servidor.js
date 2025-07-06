const express = require('express');
const session = require('express-session');

const multer = require('multer');
const fs = require('fs');          
const path = require('path');

const app = express();
const fileServerMiddleware = express.static('public');

const bodyParser = require('body-parser');
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

/**************************************************************
 *                  CONFIGURACIÓN DE LA SESIÓN               *
 **************************************************************/
app.use(session({
  secret: 'un-secreto-muy-seguro-cambia-esto', // cambia por un string fuerte y privado
  resave: false,
  saveUninitialized: false,
  cookie: {   // 24 horas de sesión
    secure: false,
    sameSite: 'lax', // o 'none' si usas CORS
    maxAge: 24 * 60 * 60 * 1000
  }
}));

/**************************************************************
 *                  CONFIGURACIÓN DE MULTER                   *
 **************************************************************/
// Almacenamiento de archivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/uploads/'),
  filename: (req, file, cb)  => {
    const ext = path.extname(file.originalname);
    const filename = Date.now() + '-' + file.fieldname + ext; // nombre único
    cb(null, filename); // Guardar con timestamp y nombre de campo
  }
});

const uploadMiddleware = multer({ storage: storage }).single('foto'); // 'fotoPerfil' es el nombre del campo del formulario

/**************************************************************
 *                      CONSTANTES                            *
 **************************************************************/
const MAX_DIRECTORES = 45; // maximo número de respuestas de base de datos
const MAX_PELICULAS  = 45;

/**************************************************************
 *                      VARIABLES DE ENTORNO                  *
 **************************************************************/
require('dotenv').config();
const USUARIO = process.env.USUARIO_BD;
const CLAVE   = process.env.CLAVE_BD;
const SERVIDOR = process.env.SERVIDOR_BD;

console.log("USUARIO", USUARIO);
console.log("CLAVE", CLAVE);
console.log("SERVIDOR", SERVIDOR);

/**************************************************************
 *                 CONEXIÓN MONGODB Y CLIENT                  *
 **************************************************************/
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = "mongodb+srv://" + USUARIO + ":" + CLAVE + "@" + SERVIDOR + "?retryWrites=true&w=majority";

// Creación del cliente mongoDB con opciones.
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

/**************************************************************
 *                  MIDDLEWARES Y SERVICIO ESTÁTICO           *
 **************************************************************/
app.use('/', fileServerMiddleware);   

/**************************************************************
 *                        RUTAS GET                           *
 **************************************************************/

// Ruta y query para la búsqueda de directores: /directores?nombre_incompleto=...
app.get('/directores', async (req, res) => {
  console.log("URL:", req.url, "Query: ", req.query);
  try {
    let results = await getDirectores(req.query.nombre_incompleto || '');
    res.json({ directores: results });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en la búsqueda de directores' });
  }
});

// Ruta y query para la búsqueda de películas de un director
app.get('/peliculas', async (req, res) => {
  console.log("URL:", req.url, "Query: ", req.query);
  try {
    let peliculas = await getPeliculas(req.query.director);
    console.log("peliculas de ", req.query.director, ": ", peliculas);
    res.json({ pelis: peliculas });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en la búsqueda de películas' });
  }
});

// Películas más populares
app.get('/destacadas', async (req, res) => {
  try {
    const peliculas = await client.db("sample_mflix").collection("movies")
      .find({
        poster: { $exists: true },
      })
      .sort({ year: -1, 'imdb.votes': -1 })
      .project({ _id: 0, title: 1, poster: 1, year: 1, views: 1 })
      .limit(6)
      .toArray();

    res.json(peliculas);
  } catch (err) {
    console.error("Error obteniendo películas destacadas: ", err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Añadimos la ruta y query para la búsqueda de películas mediante la barra de búsqueda en la página principal
app.get('/buscar', async (req, res) => {
  const titulo = req.query.titulo;
  try {
    const peliculas = await client.db("sample_mflix").collection("movies")
      .find({ title: { $regex: titulo, $options: 'i' } })
      .project({ _id: 0, title: 1, year: 1, directors: 1, poster: 1, fullplot: 1, genres: 1, plot:1 })
      .limit(MAX_PELICULAS)
      .toArray();

    res.json(peliculas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});
app.get('/buscar_usuarios', async (req, res) => {
  const nombre = req.query.nombre;
  if (!nombre) {
    return res.status(400).json({ error: 'Falta el parámetro nombre' });
  }

  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    const re = new RegExp(nombre, 'i'); // búsqueda insensible a mayúsculas
    const resultados = await usuarios.find(
      { username: { $regex: re } }
    ).project({
      _id: 0,
      username: 1,
      descripcion: 1,
      fotoPerfilUrl: 1
    }).limit(20).toArray();

    res.json(resultados);
  } catch (error) {
    console.error("Error buscando usuarios:", error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

/**************************************************************
 *                  FUNCIONES DE CONSULTA MONGODB             *
 **************************************************************/

// getDirectores:
// - client: cliente MongoDB
// - regexp_nombre: expresión regular para búsqueda de director en forma de regex /<regexp_nombre>/i
async function getDirectores(regexp_nombre) {
  const re = new RegExp(`${regexp_nombre}`, "i"); //  exp. reg.  /<regexp_nombre>/i
  console.log("expresión regular: ", re);

  let resultados = await client.db("sample_mflix")
    .collection("movies")
    .find({ directors: { $elemMatch: { $regex: re } } })
    .project({ _id: 0, directors: 1 })
    .toArray();

  let directores = [];
  resultados.forEach((peli) => {
    peli.directors.forEach((dir) => {
      // como directores es un array, se pasa el "test" a todos los elementos del 
      // mismo y solo se añade, directores.push(dir), si cumple con la expresión regular 
      // del nombre: re.test(dir), siempre y cuando no esté incluido ya: !directores.includes(dir)
      if (re.test(dir) && !directores.includes(dir)) {
        directores.push(dir);
      }
    });
  });

  console.log("resultados: directores (" + directores.length + "), regex: [" + regexp_nombre + "]: ", directores);
  return directores.sort().slice(0, MAX_DIRECTORES);
}

/**************************************************************
 *   Devuelve las películas de cierto director                 *
 * - cliente: cliente MongoDB                                   *
 * - director: nombre  del director                             *
 **************************************************************/
async function getPeliculas(director) {
  try {
    const peliculas = await client.db("sample_mflix").collection("movies")
      .find({ directors: director })
      .project({ _id: 0, title: 1, year: 1, directors: 1, poster: 1, fullplot: 1, genres: 1, plot:1 })
      .limit(MAX_PELICULAS)
      .toArray();

    return peliculas;
  } catch (err) {
    console.error("Error pidiento películas de ", director, ",", err);
    return [];
  }
}

/**************************************************************
 *                       AUTENTICACIÓN                         *
 **************************************************************/
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

// Registro de usuarios
app.post('/registro', async (req, res) => {
  const { username, mail, password } = req.body;
  if (!username || !mail || !password) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    // Verificar si ya existe
    const existente = await usuarios.findOne({ mail });
    if (existente) {
      return res.status(409).json({ error: 'Ya existe un usuario con ese correo' });
    }

    // Encriptar la contraseña
    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Guardar en la base de datos
    await usuarios.insertOne({ 
      username, 
      mail, 
      password: hash,
      watchlists: [
        { nombre: "Favoritas", peliculas: [] },
        { nombre: "Ver más tarde", peliculas: [] }
      ] });

    res.status(201).json({ mensaje: 'Usuario registrado exitosamente' });
  } catch (err) {
    console.error("Error al registrar usuario:", err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Inicio de sesión usuarios
app.post('/login', async (req, res) => {
  const { mail, password } = req.body;

  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    const usuario = await usuarios.findOne({ mail });

    if (!usuario) {
      return res.status(401).json({ error: 'Correo no registrado' });
    }

    const match = await bcrypt.compare(password, usuario.password);
    if (!match) {
      return res.status(401).json({ error: 'Contraseña incorrecta' });
    }

    // Guardamos datos esenciales en sesión
    req.session.usuario = {
      id: usuario._id.toString(),
      username: usuario.username,
      mail: usuario.mail
    };

    res.status(200).json({ mensaje: 'Inicio de sesión exitoso' });
  } catch (err) {
    console.error("Error al iniciar sesión:", err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

/**************************************************************
 *                   MIDDLEWARE PARA RUTAS PROTEGIDAS         *
 **************************************************************/
function authMiddleware(req, res, next) {
  if (req.session && req.session.usuario) {
    next();
  } else {
    res.status(401).json({ error: 'No autorizado. Por favor inicia sesión.' });
  }
}

/**************************************************************
 *           PERFIL DE USUARIO (RUTAS PROTEGIDAS)             *
 **************************************************************/
// Ruta privada personalizada - perfil usuario
app.get('/perfil', authMiddleware, async (req, res) => {
  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    // Verificar si el usuario existe en la sesión
    const usuario = await usuarios.findOne({ _id: new ObjectId(req.session.usuario.id) });

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json({
      usuario: {
        id: usuario._id,
        username: usuario.username,
        mail: usuario.mail,
        descripcion: usuario.descripcion || '',
        fotoPerfilUrl: usuario.fotoPerfilUrl|| null , // o la ruta que uses
        watchlists: usuario.watchlists || []
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Error interno" });
  }
});

// Actualizar descripción
app.put('/perfil/descripcion', authMiddleware, async (req, res) => {
  const { descripcion } = req.body;
  if (!descripcion) {
    return res.status(400).json({ error: 'Descripción requerida' });
  }

  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    await usuarios.updateOne(
      { _id: new ObjectId(req.session.usuario.id) },
      { $set: { descripcion } }
    );

    res.json({ mensaje: 'Descripción actualizada correctamente' });
  } catch (error) {
    console.error("Error actualizando descripción:", error);
    res.status(500).json({ error: 'Error al actualizar descripción' });
  }
});

// Ruta para subir archivo de imagen y actualizar campo fotoPerfilUrl
app.post('/perfil/foto-upload', authMiddleware, uploadMiddleware, async (req, res) => {
  console.log("req.file:", req.file);
  if (!req.file) {
    return res.status(400).json({ error: 'No se subió ningún archivo' });
  }

  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    const usuario = await usuarios.findOne({ _id: new ObjectId(req.session.usuario.id) });
    console.log('usuario encontrado:', usuario);

    const rutaFoto = `/uploads/${req.file.filename}`;

    // Eliminar foto anterior si existe
    if (usuario.fotoPerfilUrl && usuario && usuario.fotoPerfilUrl !== rutaFoto && usuario.fotoPerfilUrl !== '/img/default-avatar.jpg') {
      const rutaAnterior = path.join(__dirname, 'public', usuario.fotoPerfilUrl);
      console.log("ruta anterior:", rutaAnterior);
      fs.unlink(rutaAnterior, (err) => {
        if (err) {
          console.error("Error eliminando foto anterior:", err);
        } else {
          console.log("Foto anterior eliminada:", rutaAnterior);
        }
      });
    }

    // Acrualizamos en la base de datos
    await usuarios.updateOne(
    { _id: new ObjectId(req.session.usuario.id) },
    { $set: { fotoPerfilUrl: rutaFoto } }
    );

    res.json({ mensaje: 'Foto de perfil subida correctamente', url: rutaFoto });
  } catch (error) {
    console.error("Error subiendo y guardando foto:", error);
    res.status(500).json({ error: 'Error al subir la foto de perfil' });
  }
});

// Ruta para cerrar sesión
app.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: 'Error cerrando sesión' });
    }
    res.json({ mensaje: 'Sesión cerrada correctamente' });
  });
});

/**************************************************************
 *                    PERFIL PÚBLICO (NO PROTEGIDO)           *
 **************************************************************/
app.get('/perfil/:username', async (req, res) => {
  const username = req.params.username;
  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios"); // <-- aquí 
    const usuario = await usuarios.findOne(
      { username },
      { projection: { _id: 0, username: 1, descripcion: 1, fotoPerfilUrl: 1, watchlists: 1 } }
    );
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    // Transformar array de listas a objeto clave-valor para el frontend
    const listas = {};
    for (const wl of usuario.watchlists || []) {
      listas[wl.nombre] = wl.peliculas || [];
    }

    res.json(usuario);
  } catch (error) {
    console.error("Error obteniendo perfil público:", error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

app.get('/watchlist/:usuario/:lista', async (req, res) => {
  const usuario = req.params.usuario;
  const listaNombre = req.params.lista;

  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    // Buscamos usuario por username
    const usuarioDoc = await usuarios.findOne(
      { username: usuario },
      { projection: { watchlists: 1, _id: 0 } }
    );

    if (!usuarioDoc) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Buscamos la lista con el nombre solicitado
    const lista = (usuarioDoc.watchlists || []).find(wl => wl.nombre === listaNombre);

    if (!lista) {
      return res.status(404).json({ error: 'Watchlist no encontrada' });
    }

    res.json({ nombre: lista.nombre, peliculas: lista.peliculas });
  } catch (error) {
    console.error("Error al obtener watchlist compartida:", error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});


/**************************************************************
 *               RUTAS DE WATCHLIST (PROTEGIDAS)             *
 **************************************************************/
// Crear watchlist nueva
app.post('/watchlist/nuevaR', authMiddleware, async (req, res) => {
  const { nombre } = req.body;
  if (!nombre) return res.status(400).json({ error: 'Nombre requerido' });

  const db = client.db("sample_mflix"); 
  const userMail = req.session.usuario.mail

  try {
    await db.collection('usuarios').updateOne(
      { mail: userMail },  
      { $addToSet: { watchlists: { nombre, peliculas: [] } } }
    );
    res.json({ mensaje: 'Watchlist creada correctamente' });
    console.log('Watchlist creada:', nombre);
  } catch (err) {
    res.status(500).json({ error: 'Error al añadir a watchlist' });
  }
});

// Añadir película a watchlist 
app.post('/watchlist', authMiddleware, async (req, res) => {
  const { nombre, titulo } = req.body;
  if (!nombre || !titulo) return res.status(400).json({ error: 'Faltan datos' });

  const peli = req.body;
  const db = client.db("sample_mflix");  
  const userMail = req.session.usuario.mail

  try {
    await db.collection('usuarios').updateOne(
      { mail: userMail , "watchlists.nombre": nombre },  
      { $addToSet: { "watchlists.$.peliculas": titulo } }
    );
    res.json({ mensaje: 'Película añadida correctamente' });
    console.log('Película añadida:', peli);
    console.log('Usuario:', req.session.usuario.mail);

  } catch (err) {
    res.status(500).json({ error: 'Error al añadir a watchlist' });
  }
});

// Eliminar película de watchlist
app.delete('/watchlist/eliminar', authMiddleware, async (req, res) => {
  const { nombre, titulo } = req.body;
  if (!nombre || !titulo) return res.status(400).json({ error: 'Datos faltantes' });
  console.log("Eliminando película de watchlist:", nombre, titulo);
  const listasProtegidas = ['Favoritas', 'Ver más tarde'];
  if (listasProtegidas.includes(nombre)) {
    return res.status(403).json({ error: 'No se puede eliminar esta lista predeterminada' });
  }

  const db = client.db("sample_mflix");

  try {
    await db.collection('usuarios').updateOne(
      { mail: req.session.usuario.mail, "watchlists.nombre": nombre },
      { $pull: { "watchlists.$.peliculas": { title: titulo } } }
    );
    res.json({ mensaje: 'Película eliminada de la watchlist' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar de watchlist' });
  }
});

// Obtener watchlist de usuario por id
app.get('/watchlist', authMiddleware, async (req, res) => {
  const user = req.session.usuario;
  const db = client.db("sample_mflix");

  try {
    const usuario = await db.collection('usuarios').findOne(
      { mail: user.mail },
      { projection: { watchlists: 1, _id: 0 } }
    );
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Transformar el array de watchlists a un objeto clave-valor
    const listas = {};
    for (const lista of usuario.watchlists || []) {
      listas[lista.nombre] = lista.peliculas || [];
    }

    res.json({ watchlist: listas });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener watchlist' });
  }
});

app.delete('/watchlist', authMiddleware, async (req, res) => {
  const { nombre } = req.body;
  if (!nombre) return res.status(400).json({ error: 'Nombre requerido' });

  const listasProtegidas = ['Favoritas', 'Ver más tarde'];
  if (listasProtegidas.includes(nombre)) {
    return res.status(403).json({ error: 'No se puede eliminar esta lista predeterminada' });
  }

  const db = client.db("sample_mflix");

  try {
    await db.collection('usuarios').updateOne(
      { mail: req.session.usuario.mail },
      { $pull: { watchlists: { nombre } } }
    );
    res.json({ mensaje: 'Watchlist eliminada' });
  } catch (err) {
    console.error("Error eliminando watchlist:", err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

//ruta para obtener listas del usuario
app.get('/watchlist/listas', async (req, res) => {
  if (!req.session.usuario) return res.status(401).send('No autenticado');
  const usuario = req.session.usuario;

  const usuarioDoc = await db.collection('usuarios').findOne({ nombre: usuario });
  if (!usuarioDoc) return res.status(404).send('Usuario no encontrado');

  const listas = usuarioDoc.watchlists.map(wl => wl.nombre);
  res.json(listas);
});



/**************************************************************
 *                   INICIAR SERVIDOR                         *
 *  **IMPORTANTE:** arrancamos servidor y conectamos mongo    *
 **************************************************************/
async function start() {
  try {
    await client.connect();
    console.log("MongoDB conectado.");

    app.listen(3000, function () {
      console.log('App escuchando en el puerto 3000');
    });
  } catch (err) {
    console.error("Error conectando a MongoDB", err);
  }
}

start();
