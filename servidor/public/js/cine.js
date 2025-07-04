
  // Busca todos los directores cuyo nombre encaje con la expresión regular asociada
  // a los caracteres introducidos en el cajetín de nombre de director
  async function buscar_directores(target) {
    const director_incompleto = target.value; // caracteres introducidos en cajetín nombre director
    const respuestaJSON = await pedir_directores(director_incompleto);
    actualizar_datalist_directores(respuestaJSON);
  }


  // Guardará las películas recibidas de un director en variable global
  let peliculasJSON;
  // Dado el director escogido del datalist y copiado automáticamente en el cajetín, se piden
  // sus películas
  async function buscar_peliculas(target) {
    const director = target.value; // nombre del director copiado desde el datalist al ser clicado
    peliculasJSON = await pedir_peliculas(director);
    actualizar_selector_titulos();
  }


  // petición al servidor de directores, proporcionando potencialmente el nombre incompleto
  async function pedir_directores(director_incompleto) {
    if (director_incompleto=="") return; 
    const URL = "directores?nombre_incompleto=" + encodeURI(director_incompleto);
    console.log("URL: ", URL);
    return await fetch (URL, {method: "GET"})
        .then( respuesta =>  respuesta.json() ) 
        .catch( error => { console.log("Error: ", error) } )
  }   

  /*************************************************************/
  // petición al servidor de las película de un director.
  async function pedir_peliculas(director) {
    const URL = "peliculas?director=" + encodeURIComponent(director);
    try {
      const respuesta = await fetch(URL);
      return await respuesta.json();
    } catch (error) {
      console.error("Error al pedir películas,", error);
      return { pelis: [] };
    }
  }




  /*  A partir de respuestaJSON se extrae la lista de directores posibles
      que encajan con lo escrito en el cajetín interpretado como una
      expresión regular.
      Con la lista se rellena a su vez una lista de elementos <option>
      que cuelgan del <datalist id="list_dirs"...>; el atributo value
      de cada uno de ellos es el nombre de uno de los directores
  */
  function actualizar_datalist_directores(respuestaJSON){

    /* Vacía el contenido del <datalist> */
    document.getElementById("list_dirs").innerHTML = "";

    // Rellenado con elementos <option value=<NOMBRE_DIRECTOR> ... >
    console.log("Numero de directores recibidos:", respuestaJSON.directores.length)  
    for (i=0; i<respuestaJSON.directores.length; i++) {
      const option = document.createElement("option");
      option.setAttribute("value", respuestaJSON.directores[i])
      document.getElementById("list_dirs").appendChild(option);    
    }
    if (respuestaJSON.directores.length==0) {
      actualizar_cartel(-1);
    }
  }


  // Actualiza el selector de títulos de películas cuando se selecciona un director del datalist
  function actualizar_selector_titulos() {
    // Vacía la lista de peliculas del director
    document.getElementById("pelis").innerHTML = "";

    // Creacion de elementos <option> que cuelgan del <select id="pelis">  
    for (i=0; i<peliculasJSON.pelis.length; i++) {
      const opcion = document.createElement("option");
      opcion.innerHTML = peliculasJSON.pelis[i].title;
      opcion.setAttribute("value", i); // valor de cada opción: índice
      document.getElementById("pelis").appendChild(opcion);
      if (i==0) { // el primero: el candidato
        document.getElementById("pelis").setAttribute("value", peliculasJSON.pelis[i].title);
        actualizar_cartel(i)
      }          
    }
    if (peliculasJSON.pelis.length==0) actualizar_cartel(-1);
  }


  // Actualiza el cartel en función de la película escogida (su índice dentro de la lista de
  // películas recibidas)
  function actualizar_cartel(i) {
    if (i==-1) { // No se pinta nada: no hay nada que pintar
      document.getElementById("pelis").innerHTML="";
      document.getElementById("pelis").setAttribute("value", "");
      document.getElementById("cartel").setAttribute("width","100");
      document.getElementById("cartel").setAttribute("src","favicon.png");
    } else { // se pinta el dibujo dada en la URL .poster
      document.getElementById("cartel").setAttribute("width","400");
      document.getElementById("cartel").setAttribute("src", peliculasJSON.pelis[i].poster)
    }
  }




  document.getElementById('busqueda').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
        iniciarBusqueda();

  }
});

const inputBusqueda = document.getElementById('busqueda');
const tipoBusqueda = document.getElementById('tipo-busqueda');
function iniciarBusqueda() {
  const query = encodeURIComponent(document.getElementById('busqueda').value.trim());
  const tipo = tipoBusqueda.value;


  if (tipo === 'usuarios') {
    window.location.href = `search.html?usuario=${query}`;
  } else {
    window.location.href = `search.html?titulo=${query}`;
  }
}



// Escuchar cambios en el texto o tipo de búsqueda
if (inputBusqueda && tipoBusqueda) {
  inputBusqueda.addEventListener('input', lanzarBusquedaAutomatica);
  tipoBusqueda.addEventListener('change', lanzarBusquedaAutomatica);
}

function lanzarBusquedaAutomatica() {
   if (!inputBusqueda || !tipoBusqueda) return; 
  const query = encodeURIComponent(inputBusqueda.value.trim());
  const tipo = tipoBusqueda.value;

  if (!query) return;

  // Actualiza la URL (sin recargar la página)
  const nuevaURL = tipo === 'usuarios'
    ? `search.html?usuario=${query}`
    : `search.html?titulo=${query}`;

  history.replaceState(null, '', nuevaURL);

  // Lanza la búsqueda adecuada
  if (tipo === 'usuarios') {
    buscarUsuarios(decodeURIComponent(query));
  } else {
    buscarPeliculas(decodeURIComponent(query));
  }
}


fetch('/watchlist', { credentials: 'include' })
  .then(res => res.json())
  .then(data => {
    listasUsuario = data;
    console.log("listasUsuario en cine.js cargado:", listasUsuario);
    // Ahora que ya tienes listasUsuario, puedes continuar
    // por ejemplo, iniciar búsqueda si ya tienes parámetros
    const params = new URLSearchParams(window.location.search);
    const titulo = params.get('titulo');
    if (titulo) {
      buscarPeliculas(titulo); // o como se llame tu función de búsqueda
    }
  })
  .catch(err => {
    console.error("Error al cargar listasUsuario desde /watchlist:", err);
  });


// Para mostrar resultados solo con
async function buscarPeliculas() {
  console.log("listasUsuario en buscarPeliculas:", listasUsuario);

  const params = new URLSearchParams(window.location.search);
  const titulo = params.get('titulo');
  if (!titulo) return;

  try {
    const res = await fetch(`/buscar?titulo=${encodeURIComponent(titulo)}`);
    const peliculas = await res.json();

    const contenedor = document.getElementById('resultados');
    contenedor.innerHTML = "";

    if (peliculas.length === 0) {
      contenedor.innerText = "No se encontraron resultados.";
      return;
    }

    for (const peli of peliculas) {
      const div = document.createElement('div');
      div.className = "resultado";

      const img = document.createElement('img');
      img.src = peli.poster || "img/placeholder.png";
      img.alt = peli.title;
      img.onerror = function () {
        this.onerror = null;
        this.src = 'img/placeholder.png';
      };

      img.addEventListener('click', () => {
        const listaSeleccionada = selectListas.value;
        mostrarModalDetalle(peli, listaSeleccionada);
      });

      const info = document.createElement('div');
      info.className = "resultado-info";
      let directorHTML = "";
      if (peli.directors && peli.directors.length > 0) {
        directorHTML = peli.directors.map(dir => 
          `<a href="#" class="enlace-director" data-director="${dir}">${dir}</a>`
        ).join(', ');
      } else {
        directorHTML = "Desconocido";
      }

    info.innerHTML = `
      <h2> ${peli.title} <span class="anyo">(${peli.year || 'Año deconocido'})</span></h2>
      <p>Dirigida por: ${directorHTML}</p>
    `;

    let acciones;
    if (listasUsuario && !listasUsuario.error) {
      // Crear el select para elegir la lista (usar listasUsuario keys)
      const selectListas = document.createElement('select');
      selectListas.className = 'watchlist-select';
      selectListas.id = 'watchlist-select';

      for (const nombreLista of Object.keys(listasUsuario)) {
        const option = document.createElement('option');
        option.value = nombreLista;
        option.textContent = nombreLista.charAt(0).toUpperCase() + nombreLista.slice(1);
        if (nombreLista === listaActual) option.selected = true;
        selectListas.appendChild(option);
      }

      // Crear botón para añadir o quitar (bookmark icon)
      const btnWatchlist = document.createElement('button');
      btnWatchlist.className = 'watchlist-btn';
      btnWatchlist.disabled = true; // hasta saber estado
      btnWatchlist.innerHTML = '<i class="fa-regular fa-bookmark"></i>';

      // Función para actualizar estado (ícono) según si está en lista seleccionada
      function actualizarEstadoBoton() {
        const listaSeleccionada = selectListas.value;
        const lista = listasUsuario[listaSeleccionada] || [];
        const enLista = lista.some(p => p.title === peli.title);
        btnWatchlist.innerHTML = enLista
          ? '<i class="fa-solid fa-bookmark"></i>'
          : '<i class="fa-regular fa-bookmark"></i>';
        btnWatchlist.disabled = false;
      }

      // Actualizar cuando cambie el select
      selectListas.addEventListener('change', () => {
        actualizarEstadoBoton();
      });

      // Acción click botón: añadir o quitar según estado actual
      btnWatchlist.addEventListener('click', async () => {
        btnWatchlist.disabled = true;
        const listaSeleccionada = selectListas.value;
        const lista = listasUsuario[listaSeleccionada] || [];
        const enLista = lista.some(p => p.title === peli.title);

        if (!enLista) {
          console.log(`Añadiendo "${peli.title}" a la lista "${listaSeleccionada}"`);
          await añadirALista(listaSeleccionada, peli);
          console.log(`Añadida "${peli.title}" a la lista "${listaSeleccionada}"`);
        } else {
          await quitarDeLista(listaSeleccionada, peli.title);
        }
        // Recargar listasUsuario
        await cargarWatchlist();

        actualizarEstadoBoton();
        btnWatchlist.disabled = false;
      });

      actualizarEstadoBoton();

      const acciones = document.createElement('div');
      acciones.className = 'acciones-watchlist';
      acciones.appendChild(selectListas);
      acciones.appendChild(btnWatchlist);

      div.append(img, info, acciones);
    } else {

      div.append(img, info);
    }
      contenedor.appendChild(div);
      div.querySelectorAll('.enlace-director').forEach(enlace => {
        enlace.addEventListener('click', async (e) => {
          e.preventDefault();
          const nombreDirector = e.target.dataset.director;
          const pelisDirector = await pedir_peliculas(nombreDirector);
          mostrarPeliculasDirector(nombreDirector, pelisDirector.pelis);
        });
      });
    }
  } catch (error) {
    console.error(error);
    const contenedor = document.getElementById('resultados');
    if (contenedor) contenedor.innerText = "Error al buscar.";
  }
}

function mostrarPeliculasDirector(director, pelis) {
  const contenedor = document.getElementById('resultados');
  contenedor.innerHTML = `<h3>Películas dirigidas por <span class="nombre-director">${director}</span></h3>`;

  if (!pelis || pelis.length === 0) {
    contenedor.innerHTML += "<p>No se encontraron películas.</p>";
    return;
  }

  for (const peli of pelis) {
    const div = document.createElement('div');
    div.className = "resultado";

    const img = document.createElement('img');
    img.src = peli.poster || "img/placeholder.png";
    img.alt = peli.title;
    img.onerror = function () {
      this.onerror = null;
      this.src = 'img/placeholder.png';
    };

    img.addEventListener('click', () => {
      const listaSeleccionada = selectListas.value;
      mostrarModalDetalle(peli, listaSeleccionada);
    });

    const info = document.createElement('div');
    info.className = "resultado-info";

    // Director HTML (igual que en buscarPeliculas)
    let directorHTML = "";
    if (peli.directors && peli.directors.length > 0) {
      directorHTML = peli.directors.map(dir => 
        `<a href="#" class="enlace-director" data-director="${dir}">${dir}</a>`
      ).join(', ');
    } else {
      directorHTML = "Desconocido";
    }

    info.innerHTML = `
      <h2> ${peli.title} <span class="anyo">(${peli.year || 'Año deconocido'})</span></h2>
      <p>Dirigida por: ${directorHTML}</p>
    `;

    // WATCHLIST: select de listas
    const selectListas = document.createElement('select');
    selectListas.className = 'watchlist-select';
    selectListas.id = 'watchlist-select';

    for (const nombreLista of Object.keys(listasUsuario)) {
      const option = document.createElement('option');
      option.value = nombreLista;
      option.textContent = nombreLista.charAt(0).toUpperCase() + nombreLista.slice(1);
      if (nombreLista === listaActual) option.selected = true;
      selectListas.appendChild(option);
    }

    // Botón de watchlist
    const btnWatchlist = document.createElement('button');
    btnWatchlist.className = 'watchlist-btn';
    btnWatchlist.disabled = true;
    btnWatchlist.innerHTML = '<i class="fa-regular fa-bookmark"></i>';

    function actualizarEstadoBoton() {
      const listaSeleccionada = selectListas.value;
      const lista = listasUsuario[listaSeleccionada] || [];
      const enLista = lista.some(p => p.title === peli.title);
      btnWatchlist.innerHTML = enLista
        ? '<i class="fa-solid fa-bookmark"></i>'
        : '<i class="fa-regular fa-bookmark"></i>';
      btnWatchlist.disabled = false;
    }

    selectListas.addEventListener('change', () => {
      actualizarEstadoBoton();
    });

    btnWatchlist.addEventListener('click', async () => {
      btnWatchlist.disabled = true;
      const listaSeleccionada = selectListas.value;
      const lista = listasUsuario[listaSeleccionada] || [];
      const enLista = lista.some(p => p.title === peli.title);

      if (!enLista) {
        await añadirALista(listaSeleccionada, peli);
      } else {
        await quitarDeLista(listaSeleccionada, peli.title);
      }

      await cargarWatchlist();
      actualizarEstadoBoton();
      btnWatchlist.disabled = false;
    });

    actualizarEstadoBoton();

    const acciones = document.createElement('div');
    acciones.className = 'acciones-watchlist';
    acciones.appendChild(selectListas);
    acciones.appendChild(btnWatchlist);

    div.append(img, info, acciones);
    contenedor.appendChild(div);
  }

  // Añadir listeners a los nombres de directores
  contenedor.querySelectorAll('.enlace-director').forEach(enlace => {
    enlace.addEventListener('click', async (e) => {
      e.preventDefault();
      const nombreDirector = e.target.dataset.director;
      const pelisDirector = await pedir_peliculas(nombreDirector);
      mostrarPeliculasDirector(nombreDirector, pelisDirector.pelis);
    });
  });
}


window.addEventListener('DOMContentLoaded', async () => {
  if (window.location.pathname.includes("search.html")) {
    await cargarWatchlist();
    const params = new URLSearchParams(window.location.search);
    const titulo = params.get('titulo');
    const usuario = params.get('usuario');

    if (titulo) {
      buscarPeliculas(titulo);
      document.getElementById('tipo-busqueda').value = 'peliculas';
      document.getElementById('busqueda').value = decodeURIComponent(titulo);
    } else if (usuario) {
      buscarUsuarios(usuario); // tendrás que definir esta función
      document.getElementById('tipo-busqueda').value = 'usuarios';
      document.getElementById('busqueda').value = decodeURIComponent(usuario);
    }
  }
});

async function buscarUsuarios(nombre) {
  try {
    const res = await fetch(`/buscar_usuarios?nombre=${encodeURIComponent(nombre)}`);
    const usuarios = await res.json();

    const contenedor = document.getElementById('resultados');
    contenedor.innerHTML = "";
    console.log("Usuarios encontrados:", usuarios);

    if (!usuarios.length) {
      contenedor.innerText = "No se encontraron usuarios.";
      return;
    }

    for (const user of usuarios) {
      const div = document.createElement('div');
      div.className = "resultado";

      div.innerHTML = `
        <h2><i class="fa-regular fa-user"></i> ${user.username}</h2>
        <p>${user.descripcion || 'Sin descripción'}</p>
        <button class="btn-ver-perfil" data-username="${user.username}">Ver perfil</button>
      `;

      contenedor.appendChild(div);
       // Aquí asignamos los event listeners a los botones
    document.querySelectorAll('.btn-ver-perfil').forEach(btn => {
      btn.addEventListener('click', () => {
        const username = btn.dataset.username;
        window.history.replaceState(null, "", `profile.html?username=${username}`);
        window.location.href = `profile.html?username=${username}`;
      });
    });
    
    }
  } catch (error) {
    console.error("Error buscando usuarios:", error);
    document.getElementById('resultados').innerText = "Error al buscar usuarios.";
  }
}

//window.addEventListener('load', buscarPeliculas);

// codigo peliculas destacadas

