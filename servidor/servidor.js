const express = require('express');
const session = require('express-session');

const app = express();
const fileServerMiddleware = express.static('public');

const bodyParser = require('body-parser');
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

/////////
//  configurarar sesión 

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
/////////

const MAX_DIRECTORES = 45; // maximo número de respuestas de base de datos
const MAX_PELICULAS  = 45;

require('dotenv').config();
const USUARIO = process.env.USUARIO_BD;
const CLAVE   = process.env.CLAVE_BD;
const SERVIDOR = process.env.SERVIDOR_BD;

console.log("USUARIO", USUARIO);
console.log("CLAVE", CLAVE);
console.log("SERVIDOR", SERVIDOR);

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

// servicio estático desde public 
app.use('/', fileServerMiddleware);   

// Ruta y query para la búsqueda de directores: /directores?nombre_incompleto=...
app.get('/directores', async (req, res)=> {
  console.log("URL:", req.url, "Query: ", req.query);
  try {
    let results = await getDirectores(req.query.nombre_incompleto || '');
    res.json( { directores: results } ); 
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
    res.json( { pelis: peliculas } );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en la búsqueda de películas' });
  }
});

// Peliculas mas populares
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


// Funciones de peticion de info a MongoDB

// getDirectores:
// - client: cliente MongoDB
// - regexp_nombre: expresión regular para búsqueda de director en forma de regex /<regexp_nombre>/i
async function getDirectores(regexp_nombre) {

  const re = new RegExp(`${regexp_nombre}`, "i"); //  exp. reg.  /<regexp_nombre>/i
  console.log("expresión regular: ", re);
  
  let resultados = await client.db("sample_mflix")
    .collection("movies")
    .find({ directors: {$elemMatch: {$regex: re}}})
    .project({_id:0, directors:1})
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

  console.log("resultados: directores ("+directores.length+"), regex: ["+regexp_nombre+"]: ", directores);      
  return directores.sort().slice(0, MAX_DIRECTORES);
}


/************************************************************ */
// Devuelve las películas de cierto director
// - cliente: cliente MongoDB
// - director: nombre  del director
async function getPeliculas(director) {
  try {
    const peliculas = await client.db("sample_mflix").collection("movies")
      .find({ directors: director })
      .project({ _id: 0, title: 1, year: 1, directors: 1, poster: 1 })
      .limit(MAX_PELICULAS)
      .toArray();

    return peliculas;
  } catch (err) {
    console.error("Error pidiento películas de ", director, ",", err);
    return [];
  }
}

//añadimos la ruta y query para la búsqueda de películas mediante la barra de búsqueda en la página principal
app.get('/buscar', async (req, res) => {
  const titulo = req.query.titulo;
  try {
    const peliculas = await client.db("sample_mflix").collection("movies")
      .find({ title: { $regex: titulo, $options: 'i' } })
      .project({ _id: 0, title: 1, year: 1, directors: 1, poster: 1 })
      .limit(MAX_PELICULAS)
      .toArray();

    res.json(peliculas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

////////////////////////////////////////////////////////////////////
// LOG IN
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
    await usuarios.insertOne({ username, mail, password: hash });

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

// Midleware para rutas protegidas
function authMiddleware(req, res, next) {
  if (req.session && req.session.usuario) {
    next();
  } else {
    res.status(401).json({ error: 'No autorizado. Por favor inicia sesión.' });
  }
}

// Ruta privada personalizada
app.get('/perfil', authMiddleware, async (req, res) => {
  try {
    const db = client.db("sample_mflix");
    const usuarios = db.collection("usuarios");

    // Verificar si el usuario existe en la sesión
    const usuario = await usuarios.findOne({ _id: new ObjectId(req.session.usuario.id) });

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    res.json({ usuario: { username: usuario.username, mail: usuario.mail } });
  } catch (error) {
    res.status(500).json({ error: "Error interno" });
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

// Requiere autenticación previa
app.post('/watchlist', async (req, res) => {
  const user = req.session.usuario;
  if (!user) return res.status(401).json({ error: 'No autenticado' });

  const peli = req.body;
  const db = client.db("sample_mflix");  // <-- aquí

  try {
    await db.collection('usuarios').updateOne(
      { mail: user.mail },  // Mejor usar mail o id en lugar de nombre
      { $addToSet: { watchlist: peli } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al añadir a watchlist' });
  }
});


app.delete('/watchlist', async (req, res) => {
  const user = req.session.usuario;
  const titulo = req.query.title;
  if (!user || !titulo) return res.status(400).json({ error: 'Datos faltantes' });

  const db = client.db("sample_mflix");

  try {
    await db.collection('usuarios').updateOne(
      { mail: user.mail },  // usar mail o id
      { $pull: { watchlist: { title: titulo } } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar de watchlist' });
  }
});

app.get('/watchlist', authMiddleware, async (req, res) => {
  const user = req.session.usuario;
  const db = client.db("sample_mflix");

  try {
    const usuario = await db.collection('usuarios').findOne(
      { mail: user.mail },
      { projection: { watchlist: 1, _id: 0 } }
    );
    res.json({ watchlist: usuario.watchlist || [] });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener watchlist' });
  }
});


// **IMPORTANTE:** arrancamos servidor y conectamos mongo SOLO UNA VEZ, para evitar errores EADDRINUSE y conexión múltiple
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
