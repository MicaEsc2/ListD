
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

async function buscarPeliculas() {
  const params = new URLSearchParams(window.location.search);
  const titulo = params.get('titulo');

  try {
    //get watchlist
    const resWatchlist = await fetch("/watchlist", { credentials: "include" });
    const { watchlist } = await resWatchlist.json();

    const res = await fetch(`/buscar?titulo=${encodeURIComponent(titulo)}`);
    const peliculas = await res.json();

    const contenedor = document.getElementById('resultados');
    contenedor.innerHTML = "";

    if (peliculas.length === 0) {
      contenedor.innerText = "No se encontraron resultados.";
      return;
    }

    peliculas.forEach(peli => {
      const div = document.createElement('div');
      div.className = "resultado";

      const img = document.createElement('img');
      img.src = peli.poster || "img/placeholder.png";
      img.alt = peli.title;
      img.onerror = function () {
        this.onerror = null;
        this.src = 'img/placeholder.png';
      };

      const info = document.createElement('div');
      info.className = "resultado-info";
      info.innerHTML = `
        <h2>${peli.title}<span class="anyo"> (${peli.year || 'Desconocido'})</span></h2>
        <p>Dirigida por: ${peli.directors?.join(', ') || 'Desconocido'}</p>`;
      const acciones = document.createElement('div');
      acciones.className = "resultado-acciones";

      const contenedorTexto = document.createElement('div');
      contenedorTexto.className = 'watchlist-container';

      //Watchlist
      const iconoWatchlist = document.createElement('img');
      iconoWatchlist.className = 'icono watchlist-icon';

      const textoWatchlist = document.createElement('span');
      textoWatchlist.className = 'watchlist-text';

      let enWatchlist = watchlist.some(p => p.title === peli.title);
      if (enWatchlist) {
        iconoWatchlist.src = 'img/watchlist_added.png';
        textoWatchlist.innerText = 'Remove';
      } else {
        iconoWatchlist.src = 'img/watchlist.png';
        textoWatchlist.innerText = 'Watchlist';
      }

      iconoWatchlist.addEventListener('mouseenter', () => {
        textoWatchlist.style.color = '#ff9800';
      });

      iconoWatchlist.addEventListener('mouseleave', () => {
        textoWatchlist.style.color = '';
      });

      iconoWatchlist.addEventListener('click', async () => {
        try {
          if (!enWatchlist) {
            await fetch('/watchlist', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(peli)
            });
            iconoWatchlist.src = 'img/watchlist_added.png';
            textoWatchlist.innerText = 'Remove';
          } else {
            await fetch(`/watchlist?title=${encodeURIComponent(peli.title)}`, {
              method: 'DELETE',
              credentials: 'include'
            });
            iconoWatchlist.src = 'img/watchlist.png';
            textoWatchlist.innerText = 'Watchlist';
          }
          enWatchlist = !enWatchlist;
        } catch (error) {
          console.error('Error al actualizar watchlist:', error);
        }
      });

      //Save to List
      const iconoLista = document.createElement('img');
      iconoLista.src = 'img/savelist.png';
      iconoLista.className = 'icono savelist-icon';

      const textosavelist = document.createElement('span');
      textosavelist.className = 'savelist-text';
      textosavelist.innerText = 'Save to list';

      //bloque para Watchlist
      const bloqueWatch = document.createElement('div');
      bloqueWatch.className = 'icono-container';
      bloqueWatch.appendChild(iconoWatchlist);
      bloqueWatch.appendChild(textoWatchlist);

      //bloque para Save to list
      const bloqueSave = document.createElement('div');
      bloqueSave.className = 'icono-container';
      bloqueSave.appendChild(iconoLista);
      bloqueSave.appendChild(textosavelist);

      //Añadir ambos al contenedor
      acciones.appendChild(bloqueWatch);
      acciones.appendChild(bloqueSave);


      div.appendChild(img);
      div.appendChild(info);
      div.appendChild(acciones);

      contenedor.appendChild(div);
    });
  } catch (err) {
    console.error(err);
    if (window.location.pathname.includes("search.html")) {
      document.getElementById('resultados').innerText = "Error al buscar.";
    }
  }
}

async function cargarWatchlist() {
  try {
    const res = await fetch('/watchlist', { credentials: 'include' });
    if (!res.ok) throw new Error('No autorizado');
    const { watchlist } = await res.json();

    const cont = document.getElementById('mi-watchlist');
    cont.innerHTML = '';

    if (!watchlist.length) {
      cont.innerHTML = '<p>No tienes películas en tu watchlist.</p>';
      return;
    }

    watchlist.forEach(peli => {
      const card = document.createElement('div');
      card.className = 'resultado';

      const img = document.createElement('img');
      img.src = peli.poster || 'img/placeholder.png';
      img.alt = peli.title;
      img.onerror = () => img.src = 'img/placeholder.png';

      const info = document.createElement('div');
      info.className = 'resultado-info';
      info.innerHTML = `
        <h2>${peli.title}<span class="anyo"> (${peli.year||'--'})</span></h2>
        <p>Dirigida por: ${peli.directors?.join(', ')||'Desconocido'}</p>
      `;

      // Opción de quitar de watchlist:
      const acciones = document.createElement('div');
      acciones.className = 'resultado-acciones';
      const btnQuitar = document.createElement('button');
      btnQuitar.textContent = 'Quitar';
      btnQuitar.addEventListener('click', async () => {
        await fetch(`/watchlist?title=${encodeURIComponent(peli.title)}`, {
          method: 'DELETE', credentials: 'include'
        });
        cargarWatchlist(); // recarga
      });
      acciones.appendChild(btnQuitar);

      card.append(img, info, acciones);
      cont.appendChild(card);
    });
  } catch (err) {
    console.error('Error cargando watchlist:', err);
  }

}

// codigo peliculas destacadas

