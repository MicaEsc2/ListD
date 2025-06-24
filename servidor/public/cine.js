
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


  window.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes("search.html")) {
      buscarPeliculas();
    }
  });

// Para mostrar resultados solo con info básica:/ Buscar y mostrar películas con botón añadir/quitar watchlist

async function buscarPeliculas() {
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

      const info = document.createElement('div');
      info.className = "resultado-info";
      info.innerHTML = `
        <h2>${peli.title}<span class="anyo"> (${peli.year || 'Desconocido'})</span></h2>
        <p>Dirigida por: ${peli.directors?.join(', ') || 'Desconocido'}</p>
      `;

      // Botón para añadir/quitar watchlist
      const btnWatchlist = document.createElement('button');
      btnWatchlist.textContent = 'Cargando...';
      btnWatchlist.disabled = true;

      // Ver si está en watchlist para mostrar estado correcto
      const enWatchlist = await estáEnWatchlist(peli.title);
      btnWatchlist.textContent = enWatchlist ? 'Quitar de watchlist' : 'Añadir a watchlist';
      btnWatchlist.disabled = false;

      btnWatchlist.addEventListener('click', async () => {
        btnWatchlist.disabled = true;
        await toggleWatchlist(peli, (nuevoEstado) => {
          btnWatchlist.textContent = nuevoEstado ? 'Quitar de watchlist' : 'Añadir a watchlist';
          btnWatchlist.disabled = false;
        });
      });

      div.append(img, info, btnWatchlist);
      contenedor.appendChild(div);
    }
  } catch (err) {
    console.error(err);
    const contenedor = document.getElementById('resultados');
    if (contenedor) contenedor.innerText = "Error al buscar.";
  }
}


window.addEventListener('load', buscarPeliculas);

// codigo peliculas destacadas

