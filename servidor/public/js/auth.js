async function verificarSesion({ redirigirSiNo = false, mostrarPopup = false } = {}) {
    try {
      const res = await fetch('/perfil', { credentials: 'include' });
      if (!res.ok) throw new Error("No logueado");
  
      const usuario = await res.json();
      window.usuarioLogueado = true;
      return usuario;
    } catch (err) {
      window.usuarioLogueado = false;
  
      if (redirigirSiNo) {
        window.location.href = "/"; // O a "/login.html" si tienes una
      } else if (mostrarPopup && typeof mostrarPopupLogin === "function") {
        mostrarPopupLogin(); // asegúrate de que esta función existe
      }
  
      return null;
    }
  }
  