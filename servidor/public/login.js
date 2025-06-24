//////
// LOGIN.JS
//////
// Este script maneja el popup de login/registro y la carga del perfil del usuario

// Variables globales, chequeo existencia para evitar errores si no están en el DOM
const usuarioLogueado = document.getElementById("usuario-logueado");
const nombreUsuario = document.getElementById("nombre-usuario");
const navLoginIcon = document.getElementById("abrir-login");
const navUsuario = document.getElementById("nav-usuario"); // ojo: id correcto
const imgPerfilNav = document.getElementById("img-perfil-nav");

window.usuarioLogueado = false; // variable global para el estado

document.addEventListener("DOMContentLoaded", () => {

  ////////////////////////////////////////////////////////////////////////////////
  // POPUP LOGIN/REGISTRO - REFERENCIAS Y FUNCIONES
  ////////////////////////////////////////////////////////////////////////////////

  const popup = document.getElementById("popup-login");
  const formLogin = document.getElementById("form-login");
  const formRegistro = document.getElementById("form-registro");
  const abrirLogin = document.getElementById("abrir-login");
  const abrirRegistro = document.getElementById("abrir-registro");
  const cerrarBtn = document.getElementById("cerrar-login");
  const irARegistro = document.getElementById("ir-a-registro");
  const irALogin = document.getElementById("ir-a-login");
  const loginForm = document.getElementById("login-form");
  const registroForm = document.getElementById("registro-form");
  const loginError = document.getElementById("login-error");
  const registroError = document.getElementById("registro-error");
  const btnLogout = document.getElementById("cerrar-sesion");
  const navIcons = document.getElementById("nav-icons");

  // Mostrar pestaña de login o registro
  window.showTab = function(tab) {
    if (!formLogin || !formRegistro) return; // Validar que existan
    if (tab === "login") {
      formLogin.classList.remove("oculto");
      formRegistro.classList.add("oculto");
    } else {
      formLogin.classList.add("oculto");
      formRegistro.classList.remove("oculto");
    }
  };

  // Abrir popup en modo login
  if (abrirLogin && popup) {
    abrirLogin.addEventListener("click", (e) => {
      e.preventDefault();
      popup.classList.remove("oculto");
      showTab("login");
    });
  }

  // Abrir popup en modo registro
  if (abrirRegistro && popup) {
    abrirRegistro.addEventListener("click", (e) => {
      e.preventDefault();
      popup.classList.remove("oculto");
      showTab("registro");
    });
  }

  // Cerrar popup
  if (cerrarBtn && popup) {
    cerrarBtn.addEventListener("click", () => {
      popup.classList.add("oculto");
    });
  }

  // Cambiar de login a registro
  if (irARegistro) {
    irARegistro.addEventListener("click", (e) => {
      e.preventDefault();
      showTab("registro");
    });
  }

  // Cambiar de registro a login
  if (irALogin) {
    irALogin.addEventListener("click", (e) => {
      e.preventDefault();
      showTab("login");
    });
  }

  ////////////////////////////////////////////////////////////////////////////////
  // MANEJO DE LOGIN Y REGISTRO
  ////////////////////////////////////////////////////////////////////////////////

  // Funciones para mostrar/ocultar forms y limpiar mensajes de error
  function showLogin() {
    if (registroForm && loginForm && loginError && registroError) {
      registroForm.parentElement.classList.add("oculto");
      loginForm.parentElement.classList.remove("oculto");
      loginError.textContent = "";
      registroError.textContent = "";
    }
  }

  function showRegistro() {
    if (loginForm && registroForm && loginError && registroError) {
      loginForm.parentElement.classList.add("oculto");
      registroForm.parentElement.classList.remove("oculto");
      loginError.textContent = "";
      registroError.textContent = "";
    }
  }

  // Event listeners para cambiar entre login y registro
  if (irARegistro) {
    irARegistro.addEventListener("click", (e) => {
      e.preventDefault();
      showRegistro();
    });
  }

  if (irALogin) {
    irALogin.addEventListener("click", (e) => {
      e.preventDefault();
      showLogin();
    });
  }

  // Login: enviar datos y manejar respuesta
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!loginError) return;
      loginError.textContent = "";
      const formData = new FormData(loginForm);
      const data = Object.fromEntries(formData.entries());

      try {
        const res = await fetch("/login", {
          method: "POST",
          credentials: 'include', // Incluir cookies de sesión
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const result = await res.json();

        if (!res.ok) {
          loginError.textContent = result.error || "Error al iniciar sesión";
          return;
        }

        if (popup) popup.classList.add("oculto");
        await cargarPerfil(); // cargar datos usuario
      } catch (err) {
        loginError.textContent = "Error en la conexión";
      }
    });
  }

  // Registro: validar términos y enviar datos
  if (registroForm) {
    registroForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!registroError) return;
      registroError.textContent = "";
      const formData = new FormData(registroForm);
      const data = Object.fromEntries(formData.entries());

      if (!registroForm.terminos.checked) {
        registroError.textContent = "Debes aceptar términos y condiciones.";
        return;
      }

      try {
        const res = await fetch("/registro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const result = await res.json();

        if (!res.ok) {
          registroError.textContent = result.error || "Error al registrarse";
          return;
        }

        // Registro ok, pasar a login
        showLogin();
        alert("Registro exitoso, ahora inicia sesión.");
      } catch (err) {
        registroError.textContent = "Error en la conexión";
      }
    });
  }

  ////////////////////////////////////////////////////////////////////////////////
  // FUNCIONES DE PERFIL Y SESIÓN
  ////////////////////////////////////////////////////////////////////////////////

  // Cargar perfil para saber si usuario está logueado
  async function cargarPerfil() {
    try {
      const res = await fetch('/perfil', { credentials: 'include' }); // Incluir credenciales para sesión
      if (!res.ok) {
        // No está logueado
        window.usuarioLogueado = false;
        if (popup) {
          popup.classList.remove("oculto");
          showTab("login");
        }
        return;
      }

      const data = await res.json();
      window.usuarioLogueado = true;

      // Ocultar popup si está visible
      if (popup) popup.classList.add("oculto");
      if (document.getElementById("bienvenida")) document.getElementById("bienvenida").classList.remove("oculto");

      // Mostrar contenido de usuario, ocultar público
      if (document.getElementById("public-content")) {
        document.getElementById("public-content").classList.add("oculto");
      }
      if (document.getElementById("users-content")) {
        document.getElementById("users-content").classList.remove("oculto");
      }

      // UI nav 
      if (navLoginIcon) navLoginIcon.style.display = "none";
      if (navUsuario) navUsuario.classList.remove("oculto");

      // Imagen perfil
      if (imgPerfilNav) {
        if (data.usuario.fotoPerfilUrl) {
          imgPerfilNav.src = data.usuario.fotoPerfilUrl;
        } else {
          imgPerfilNav.src = "img/default-avatar.jpg";
        }
      }

      // Mostrar nombre usuario en saludo
      if (nombreUsuario && data.usuario.username) {
        nombreUsuario.textContent = data.usuario.username;
      }
      if (data.usuario) cargarContenidoUsuario(data.usuario);


    } catch (err) {
      console.error("Error al cargar perfil:", err);
      window.usuarioLogueado = false;
      // Mostrar contenido público y ocultar usuario
      if (document.getElementById("public-content")) {
        document.getElementById("public-content").classList.remove("oculto");
      }
      if (document.getElementById("users-content")) {
        document.getElementById("users-content").classList.add("oculto");
      }
      if (document.getElementById("bienvenida")) document.getElementById("bienvenida").classList.add("oculto");
      if (navUsuario) navUsuario.classList.add("oculto");
      if (navLoginIcon) navLoginIcon.style.display = "inline";
      if (popup) {
        popup.classList.remove("oculto");
        showTab("login");
      }
    }
  }

  // Mostrar/Ocultar menú de perfil al hacer click en la imagen
  if (imgPerfilNav) {
    imgPerfilNav.addEventListener("click", () => {
      const menu = document.getElementById("menu-perfil");
      if (menu) menu.classList.toggle("oculto");
    });
  }
  // Ocultar menú de perfil al hacer click fuera
  document.addEventListener("mousedown", (e) => {
    const menu = document.getElementById("menu-perfil");
    const perfilIcon = document.getElementById("img-perfil-nav");

    if (!menu || !perfilIcon) return;

    if (!menu.contains(e.target) && !perfilIcon.contains(e.target)) {
      menu.classList.add("oculto");
    }
  });

  // Logout: cerrar sesión y limpiar UI
  if (btnLogout) {
    btnLogout.addEventListener("click", async () => {
      const res = await fetch("/logout", { method: "POST", credentials: 'include' }); // Incluir credenciales para sesión
      if (res.ok) {
        // Restaurar el nav
        if (navUsuario) navUsuario.classList.add("oculto");
        if (navLoginIcon) navLoginIcon.style.display = "inline";
        const menuPerfil = document.getElementById("menu-perfil");
        if (menuPerfil) menuPerfil.classList.add("oculto");
        localStorage.clear(); // Opcional: limpia datos locales
        window.location.reload(); // Opcional: refresca para limpiar sesión completamente
      }
      showLogin();
    });
  }

  ////////////////////////////////////////////////////////////////////////////////
  // CARGA Y ORDENAMIENTO DE WATCHLISTS
  ////////////////////////////////////////////////////////////////////////////////

  if (document.getElementById("orden-watchlist")) {
    document.getElementById("orden-watchlist").addEventListener("change", (e) => {
      const orden = e.target.value;
      if (window.watchlistsGlobal) {  // Guarda la lista en global
        const ordenadas = [...window.watchlistsGlobal].sort((a, b) => {
          if (orden === "nombre") return a.nombre.localeCompare(b.nombre);
          if (orden === "fecha") return new Date(b.fechaCreacion) - new Date(a.fechaCreacion);
        });
        mostrarWatchlists(ordenadas);
      }
    });
  }

  // Cargar contenido del usuario (watchlists)
  async function cargarContenidoUsuario(usuario) {
    console.log("Usuario recibido en cargarContenidoUsuario:", usuario);
    if (!usuario || !usuario.id) {
      console.error("Usuario inválido o sin id.");
      return; 
    }

    if (document.getElementById("inicio-usuario")) {
      document.getElementById("inicio-usuario").classList.remove("oculto");
    }

    try {
      const res = await fetch('watchlist');
      const watchlists = await res.json();

      window.watchlistsGlobal = watchlists;  // Guardar globalmente
      mostrarWatchlists(watchlists);

    } catch (err) {
      console.error("Error cargando watchlists:", err);
    }
  }

  // Botón para mostrar watchlist en el navegador
  const btnWatchlist = document.getElementById("btn-watchlist");
  if (btnWatchlist) {
    btnWatchlist.addEventListener("click", () => {
      const bienvenida = document.getElementById("bienvenida");
      const inicioUsuario = document.getElementById("inicio-usuario");

      if (bienvenida) bienvenida.classList.remove("oculto");
      if (inicioUsuario) {
        inicioUsuario.classList.remove("oculto");
        inicioUsuario.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  ////////////////////////////////////////////////////////////////////////////////
  // INICIO: CARGAR PERFIL AL CARGAR PÁGINA
  ////////////////////////////////////////////////////////////////////////////////

  cargarPerfil();

});
