// watchlist.js
// Gestión de la watchlist del usuario

let listasUsuario = {};  // objeto con listas y sus películas
let listaActual = 'pelis favoritas';  // lista seleccionada por defecto

// Cargar la watchlist y mostrarla en el contenedor con id 'mi-watchlist'
async function cargarWatchlist() {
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
      mostrarLista(listaActual);
    } catch (err) {
      console.error('Error cargando watchlists:', err);
    }
  }
  
  function mostrarSelectorListas() {
    const contSelector = document.getElementById('selector-listas');
    if (!contSelector) return;
  
    contSelector.innerHTML = '';
  
    // Crear un botón para cada lista
    Object.keys(listasUsuario).forEach(nombreLista => {
      const btn = document.createElement('button');
      btn.textContent = nombreLista;
      btn.className = (nombreLista === listaActual) ? 'lista-activa' : '';
      btn.onclick = () => {
        console.log(`Cambiando a lista: ${nombreLista}`);

        listaActual = nombreLista;
        mostrarSelectorListas();
        console.log(`Mostrando lista: ${listaActual}`);
        mostrarLista(listaActual);
      };
      contSelector.appendChild(btn);
    });
  
    // Botón para añadir nueva lista
    const btnNueva = document.createElement('button');
    btnNueva.textContent = '+ Nueva lista';
    btnNueva.onclick = () => {
      const nombre = prompt('Nombre para la nueva lista:');
      if (nombre && !listasUsuario[nombre]) {
        listasUsuario[nombre] = [];
        listaActual = nombre;
        mostrarSelectorListas();
        mostrarLista(listaActual);

        añadirAWatchlist(listaActual);
      } else if (listasUsuario[nombre]) {
        alert('Ya existe una lista con ese nombre.');
      }
    };
    contSelector.appendChild(btnNueva);
  }
  
  // Mostrar pelis de la lista actual
  function mostrarLista(nombreLista) {
    const cont = document.getElementById('watchlist-lista');
    if (!cont) return;
  
    const lista = listasUsuario[nombreLista] || [];
    cont.innerHTML = '';
  
    if (lista.length === 0) {
      cont.innerHTML = `<p>La lista "${nombreLista}" está vacía.</p>`;
      return;
    }
  
    lista.forEach(peli => {
      const card = document.createElement('div');
      card.className = 'resultado';
  
      const img = document.createElement('img');
      img.src = peli.poster || 'img/placeholder.png';
      img.alt = peli.title;
  
      //const info = document.createElement('div');
      //info.className = 'resultado-info';
      //info.id = 'info-peli';
      //info.innerHTML = `
      //  <h2>${peli.title}<span class="anyo"> (${peli.year || '--'})</span></h2>
      //  <p>Dirigida por: ${peli.directors?.join(', ') || 'Desconocido'}</p>
      //`;
  
      const acciones = document.createElement('div');
      acciones.className = 'resultado-acciones';
  
      const btnQuitar = document.createElement('button');
      btnQuitar.textContent = 'Quitar';
      btnQuitar.onclick = async () => {
        await quitarDeLista(nombreLista, peli.title);
        mostrarLista(nombreLista);
      };
  
      acciones.appendChild(btnQuitar);
      //card.append(img, info, acciones);
      card.append(img, acciones);
      cont.appendChild(card);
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
        body: JSON.stringify({nombre:nombreLista})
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
