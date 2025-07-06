// watchlist.js
// Gestión de la watchlist del usuario

let listasUsuario = {};  // objeto con listas y sus películas
let listaActual = 'pelis favoritas';  // lista seleccionada por defecto

// Cargar la watchlist y mostrarla en el contenedor con id 'mi-watchlist'
async function cargarWatchlist() {
  const params = new URLSearchParams(window.location.search);
  const usuarioCompartido = params.get("usuario");
  const listaCompartida = params.get("lista");

  if (usuarioCompartido && listaCompartida) {
    try {
      const res = await fetch(`/watchlist/${usuarioCompartido}/${listaCompartida}`);
      if (!res.ok) {
        const errorTexto = await res.text();
        throw new Error(`Error ${res.status}: ${errorTexto}`);
      }

      const data = await res.json();
      listasUsuario = { [listaCompartida]: data.peliculas || [] };
      mostrarWatchlistsComoCarrusel(true); // modo compartido
      return;
    } catch (err) {
      console.error("Error al cargar lista compartida:", err);
      const cont = document.getElementById('watchlist-carousel-container');
      if (cont) cont.innerHTML = `<p>No se pudo cargar la lista compartida.</p>`;
      return;
    }
  }
  if (!window.usuarioLogueado) {
    const cont = document.getElementById('watchlist-content');
    if (cont) cont.innerHTML = '<p>Inicia sesión para ver tu watchlist.</p>';
    return;
  }

  try {
    const res = await fetch('/watchlist', { credentials: 'include' });

    if (!res.ok) {
      const cont = document.getElementById('watchlist-content');
      if (cont) cont.innerHTML = '<p>Inicia sesión para ver tu watchlist.</p>';
      return;
    }
    const data = await res.json();

    listasUsuario = data.watchlist || {};
    console.log('Watchlists cargadas:', listasUsuario);
    mostrarSelectorListas();
    mostrarWatchlistsComoCarrusel();
  } catch (err) {
    console.error('Error cargando watchlists:', err);
  }
}

function mostrarSelectorListas() {
  const contSelector = document.getElementById('selector-listas');
  if (!contSelector) return;

  contSelector.innerHTML = '';


  // Botón para añadir nueva lista
  const btnNueva = document.createElement('button');
  btnNueva.textContent = '+ Nueva lista';
  btnNueva.onclick = () => {
    const nombre = prompt('Nombre para la nueva lista:');
    if (nombre && !listasUsuario[nombre]) {
      listasUsuario[nombre] = [];
      listaActual = nombre;
      mostrarSelectorListas();
      mostrarWatchlistsComoCarrusel();
      añadirAWatchlist(listaActual);
    } else if (listasUsuario[nombre]) {
      alert('Ya existe una lista con ese nombre.');
    }
  };
  contSelector.appendChild(btnNueva);
}

function mostrarModalDetalle(peli, nombreLista) {
  // Rellenar datos
  const img = document.getElementById('widget-img');
  img.src = peli.poster || 'img/placeholder.png';
  img.onerror = function () {
    this.onerror = null;
    this.src = 'img/placeholder.png';
  };

  document.getElementById('widget-titulo').innerHTML = peli.title;
  document.getElementById('widget-year').innerHTML = (peli.year || 'N/A') + '<br>' + '<br>';
  document.getElementById('widget-director').innerHTML = (peli.directors || 'Desconocido') + '<br>' + '<br>';
  document.getElementById('widget-genres').innerHTML = (peli.genres?.join(', ') || 'N/A') + '<br>' + '<br>';
  document.getElementById('widget-plot').innerHTML = (peli.fullplot || 'Sin descripción disponible');

  const widget = document.getElementById('widget-detalle');
  widget.classList.remove('oculto');

  // Cerrar widget
  document.querySelector('.cerrar-widget').onclick = () => {
    widget.classList.add('oculto');
  };

  // Eliminar de la lista
  const btnEliminar = document.getElementById('btn-eliminar-peli');
  btnEliminar.onclick = async () => {
    await quitarDeLista(nombreLista, peli.title);
    widget.classList.add('oculto');
  };
}

// Mostrar pelis de la lista actual
function mostrarWatchlistsComoCarrusel(modoCompartido = false) {
  const contenedor = document.getElementById('watchlist-carousel-container');
  if (!contenedor) return;
  contenedor.innerHTML = '';

  Object.entries(listasUsuario).forEach(([nombreLista, pelis]) => {
    const seccion = document.createElement('section');
    seccion.className = 'watchlist-seccion';

    const titulo = document.createElement('h3');
    titulo.style.display = 'flex';
    titulo.style.alignItems = 'center';
    titulo.style.justifyContent = 'space-between';

    // Contenedor de nombre + botón eliminar
const contNombre = document.createElement('div');
contNombre.style.display = 'flex';
contNombre.style.alignItems = 'center';
contNombre.style.gap = '10px';
    // Texto del nombre
    const nombreSpan = document.createElement('span');
    nombreSpan.textContent = nombreLista;
contNombre.appendChild(nombreSpan);

// Botón eliminar lista (sólo si no es modo compartido)
if (!modoCompartido && window.usuarioLogueado && !['Favoritas', 'Ver más tarde'].includes(nombreLista)) {
  const btnEliminarLista = document.createElement('button');
  btnEliminarLista.innerHTML = '<i class="fas fa-trash-alt"></i>';
  btnEliminarLista.title = 'Eliminar esta lista';
  btnEliminarLista.className = 'btn-eliminar-lista';
  btnEliminarLista.onclick = async () => {
    if (confirm(`¿Seguro que quieres eliminar la lista "${nombreLista}"?`)) {
      try {
        const res = await fetch('/watchlist', {
          method: 'DELETE',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nombre: nombreLista })
        });
        if (!res.ok) throw new Error('Error eliminando lista');
        delete listasUsuario[nombreLista];
        if (listaActual === nombreLista) {
          listaActual = Object.keys(listasUsuario)[0] || 'pelis favoritas';
        }
        mostrarSelectorListas();
        mostrarWatchlistsComoCarrusel();
      } catch (err) {
        console.error('Error eliminando lista:', err);
        alert('No se pudo eliminar la lista.');
      }
    }
  };
  contNombre.appendChild(btnEliminarLista);
}

titulo.appendChild(contNombre);

    // Solo mostrar botón compartir si NO es modo compartido
    if (!modoCompartido && window.usuarioLogueado) {
      const btnCompartir = document.createElement('button');
      btnCompartir.innerHTML = '<i class="fas fa-share-alt"></i>';
      btnCompartir.title = 'Compartir esta watchlist';
      btnCompartir.className = 'btn-compartir';
      btnCompartir.style.marginLeft = '10px';
      btnCompartir.onclick = () => {
        console.log(`Compartiendo lista: ${nombreLista}`);
        console.log(`Usuario logueado: ${window.usuarioData.username}`);
        const url = `${window.location.origin}/watchlist.html?usuario=${window.usuarioData.username}&lista=${encodeURIComponent(nombreLista)}`;
        navigator.clipboard.writeText(url)
          .then(() => alert('¡Enlace copiado al portapapeles!'))
          .catch(() => alert('Error al copiar enlace.'));
      };
      titulo.appendChild(btnCompartir);
    }

    seccion.appendChild(titulo);

    // Contenedor con botones + carrusel
    const carruselWrapper = document.createElement('div');
    carruselWrapper.className = 'carrusel-wrapper';

    const carrusel = document.createElement('div');
    carrusel.className = 'watchlist-carrusel';

    const btnIzq = crearBotonCarrusel('left', carrusel);
    const btnDer = crearBotonCarrusel('right', carrusel);


    // Agregar al wrapper
    carruselWrapper.appendChild(btnIzq);
    carruselWrapper.appendChild(carrusel);
    carruselWrapper.appendChild(btnDer);

    if (pelis.length === 0) {
      carrusel.innerHTML = `<p>La lista "${nombreLista}" está vacía.</p>`;
    } else {
      pelis.forEach(peli => {
        const card = document.createElement('div');
        card.className = 'peli-carrusel';

        const imgWrapper = document.createElement('div');
        imgWrapper.className = 'img-wrapper';

        const img = document.createElement('img');
        img.src = peli.poster || 'img/placeholder.png';
        img.alt = peli.title;
        img.title = peli.title;
        img.onerror = function () {
          this.onerror = null;
          this.src = 'img/placeholder.png';
        };

        const overlay = document.createElement('div');
        overlay.className = 'titulo-overlay';
        overlay.textContent = peli.title;

        imgWrapper.appendChild(img);
        imgWrapper.appendChild(overlay);
        card.appendChild(imgWrapper);

        card.addEventListener('click', () => {
          mostrarModalDetalle(peli, nombreLista);
        });


        carrusel.appendChild(card);
      });
    }

    seccion.appendChild(carruselWrapper);
    contenedor.appendChild(seccion);
    actualizarVisibilidadBotones();

  });
}
let scrollInterval; // global para controlar movimiento continuo

function crearBotonCarrusel(direccion, carrusel) {
  const btn = document.createElement('button');
  btn.className = `btn-carrusel ${direccion}`;
  btn.innerHTML = direccion === 'left' ? '&#10094;' : '&#10095;';

  const scrollStep = direccion === 'left' ? -10 : 10;

  // Scroll continuo en hover
  btn.addEventListener('mouseenter', () => {
    scrollInterval = setInterval(() => {
      carrusel.scrollBy({ left: scrollStep, behavior: 'auto' });
      actualizarVisibilidadBotones(); // actualiza visibilidad mientras se desplaza
    }, 20);
  });

  btn.addEventListener('mouseleave', () => clearInterval(scrollInterval));
  btn.addEventListener('click', () => {
    carrusel.scrollBy({ left: scrollStep * 20, behavior: 'smooth' });
    setTimeout(actualizarVisibilidadBotones, 400);
  });

  return btn;
}

function actualizarVisibilidadBotones() {
  document.querySelectorAll('.carrusel-wrapper').forEach(wrapper => {
    const carrusel = wrapper.querySelector('.watchlist-carrusel');
    const btnIzq = wrapper.querySelector('.btn-carrusel.left');
    const btnDer = wrapper.querySelector('.btn-carrusel.right');

    const scrollLeft = carrusel.scrollLeft;
    const maxScrollLeft = carrusel.scrollWidth - carrusel.clientWidth;

    if (scrollLeft <= 0) {
      btnIzq.style.display = 'none';
    } else {
      btnIzq.style.display = '';
    }

    if (scrollLeft >= maxScrollLeft - 1) {
      btnDer.style.display = 'none';
    } else {
      btnDer.style.display = '';
    }
  });
}


//LISTAS
async function añadirALista(nombreLista, peli) {
  if (!window.usuarioLogueado) {
    mostrarPopupLogin();
    return;
  }

  try {
    const res = await fetch('/watchlist', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nombreLista, titulo: peli })
    });
    if (!res.ok) throw new Error('Error añadiendo a lista');
    await cargarWatchlist();
  } catch (error) {
    console.error('Error añadiendo a lista:', error);
  }
}


async function quitarDeLista(nombreLista, titulo) {
  if (!window.usuarioLogueado) {
    mostrarPopupLogin();
    return;
  }
  try {
    const res = await fetch('/watchlist/eliminar', {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nombreLista, titulo: titulo })
    });
    if (!res.ok) throw new Error('Error quitando de lista');
    await cargarWatchlist();
  } catch (error) {
    console.error('Error quitando de lista:', error);
  }
}


async function añadirAWatchlist(nombreLista) {
  if (!window.usuarioLogueado) {
    mostrarPopupLogin();
    return;
  }
  try {
    const res = await fetch('/watchlist/nuevaR', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nombreLista })
    });
    if (res.status === 401) {
      mostrarPopupLogin();
      return;
    }
    if (!res.ok) {
      throw new Error('Error añadiendo a watchlist');
    }
  } catch (error) {
    console.error('Error añadiendo a watchlist:', error);
  }
}


async function quitarDeWatchlist(titulo) {
  if (!window.usuarioLogueado) {
    mostrarPopupLogin();
    return;
  }
  try {
    const res = await fetch(`/watchlist?title=${encodeURIComponent(titulo)}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (res.status === 401) {
      mostrarPopupLogin();
      return;
    }
    if (!res.ok) {
      throw new Error('Error quitando de watchlist');
    }
  } catch (error) {
    console.error('Error quitando de watchlist:', error);
  }
}



async function estáEnWatchlist(titulo) {
  if (!window.usuarioLogueado) return false;

  try {
    const res = await fetch('/watchlist', { credentials: 'include' });
    if (res.status === 401) {
      return false;
    }
    if (!res.ok) return false;
    const { watchlist } = await res.json();
    return watchlist.some(peli => peli.title === titulo);
  } catch {
    return false;
  }
}

async function toggleWatchlist(peli, callbackCambioEstado) {
  if (!window.usuarioLogueado) {
    mostrarPopupLogin();
    if (callbackCambioEstado) callbackCambioEstado(false);  // Habilita el botón y estado sin cambio
    return;
  }
  try {
    listasUsuario = {};
    Object.entries(data.watchlist || {}).forEach(([nombre, pelis]) => {
      listasUsuario[nombre] = Array.isArray(pelis) ? pelis : [];
    });
    console.log(`Toggling watchlist for "${peli.title}" in list "${listaActual}"`);
    const enLista = lista.some(p => p.title === peli.title);
    if (!enLista) {
      await añadirAWatchlist(listaActual, peli);
    } else {
      await quitarDeWatchlist(listaActual, peli.title);
    }
    if (callbackCambioEstado) callbackCambioEstado(!enLista);
  } catch (error) {
    console.error('Error toggling watchlist:', error);
    if (callbackCambioEstado) callbackCambioEstado(false); // También habilita si hay error
  }
}




function mostrarPopupLogin() {
  const popup = document.getElementById("popup-login");
  if (popup) {
    popup.classList.remove("oculto");
    window.showTab?.("login");
  } else {
    alert("Debes iniciar sesión para usar esta función.");
  }

  // Asegurarse que el botón esté habilitado
  const btnWatchlist = document.getElementById("btn-watchlist");
  if (btnWatchlist) {
    btnWatchlist.disabled = false;
  }
}

// Verfificarusuario logueado y cargar la watchlist
document.addEventListener("usuarioCargado", (e) => {
  if (e.detail.logueado) {
    console.log("Usuario logueado, cargando watchlist...");
    cargarWatchlist();
  } else {
    // Usuario NO logueado, mostrar mensaje o manejar UI
    const contenedor = document.querySelector(".main-container");
    if (contenedor) {
      contenedor.innerHTML = `
        <div class="error-acceso">
          <h2>Acceso no autorizado</h2>
          <p>Debes iniciar sesión para ver tu Watchlist.</p>
          <a href="index.html" style="color: blue;">Volver al inicio</a>
        </div>
      `;
    }
  }

});
