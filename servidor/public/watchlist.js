// watchlist.js
// Gestión de la watchlist del usuario

// Cargar la watchlist y mostrarla en el contenedor con id 'mi-watchlist'
async function cargarWatchlist() {
    if (!window.usuarioLogueado) {
      const cont = document.getElementById('mi-watchlist');
      if (cont) cont.innerHTML = '<p>Inicia sesión para ver tu watchlist.</p>';
      return;
    }
  
    try {
      const res = await fetch('/watchlist', { credentials: 'include' });
  
      if (!res.ok) {
        const cont = document.getElementById('mi-watchlist');
        if (cont) cont.innerHTML = '<p>Inicia sesión para ver tu watchlist.</p>';
        return;
      }
      const { watchlist } = await res.json();
  
      const cont = document.getElementById('mi-watchlist');
      if (!cont) return;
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
  
        const info = document.createElement('div');
        info.className = 'resultado-info';
        info.innerHTML = `
          <h2>${peli.title}<span class="anyo"> (${peli.year || '--'})</span></h2>
          <p>Dirigida por: ${peli.directors?.join(', ') || 'Desconocido'}</p>
        `;
  
        const acciones = document.createElement('div');
        acciones.className = 'resultado-acciones';
  
        const btnQuitar = document.createElement('button');
        btnQuitar.textContent = 'Quitar';
        btnQuitar.addEventListener('click', async () => {
          await quitarDeWatchlist(peli.title);
          cargarWatchlist();
        });
  
        acciones.appendChild(btnQuitar);
        card.append(img, info, acciones);
        cont.appendChild(card);
      });
    } catch (err) {
      console.error('Error cargando watchlist:', err);
    }
  }
  
  
  async function añadirAWatchlist(peli) {
    if (!window.usuarioLogueado) {
      mostrarPopupLogin();
      return;
    }
    try {
      const res = await fetch('/watchlist', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(peli)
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
      const enLista = await estáEnWatchlist(peli.title);
      if (!enLista) {
        await añadirAWatchlist(peli);
      } else {
        await quitarDeWatchlist(peli.title);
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
  
  
  