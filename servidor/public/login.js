//////////////////////////////////////////////////////////////////////////////////
// CÓDIGO POPUP DE LOGIN/REGISTRO
/////////////////////////
const popup = document.getElementById("popup-login");
const cerrarBtn = document.getElementById("cerrar-login");

const formLogin = document.getElementById("form-login");
const formRegistro = document.getElementById("form-registro");

const abrirLogin = document.getElementById("abrir-login");
const abrirRegistro = document.getElementById("abrir-registro");

const irARegistro = document.getElementById("ir-a-registro");
const irALogin = document.getElementById("ir-a-login");

// Mostrar pestaña deseada
function showTab(tab) {
  if (tab === "login") {
    formLogin.classList.remove("oculto");
    formRegistro.classList.add("oculto");
  } else {
    formLogin.classList.add("oculto");
    formRegistro.classList.remove("oculto");
  }
}

// Abrir popup en modo login
abrirLogin.addEventListener("click", function (e) {
  e.preventDefault();
  popup.classList.remove("oculto");
  showTab("login");
});

// Abrir popup en modo registro
if (abrirRegistro) {
  abrirRegistro.addEventListener("click", function (e) {
    e.preventDefault();
    popup.classList.remove("oculto");
    showTab("registro");
  });
}

// Cerrar popup
cerrarBtn.addEventListener("click", function () {
  popup.classList.add("oculto");
});

// Cambiar de login a registro
irARegistro.addEventListener("click", function (e) {
  e.preventDefault();
  showTab("registro");
});

// Cambiar de registro a login
irALogin.addEventListener("click", function (e) {
  e.preventDefault();
  showTab("login");
});

//////////////////////////////////////////////////////////////////////////////////
// CÓDIGO PARA MANEJAR LOGIN/REGISTRO
/////////////////////////

// Manejar envío del formulario de login
document.addEventListener("DOMContentLoaded", () => {
    const popup = document.getElementById("popup-login");
    const loginForm = document.getElementById("login-form");
    const registroForm = document.getElementById("registro-form");
    const loginError = document.getElementById("login-error");
    const registroError = document.getElementById("registro-error");
    const usuarioLogueado = document.getElementById("usuario-logueado");
    const nombreUsuario = document.getElementById("nombre-usuario");
    const btnLogout = document.getElementById("btn-logout");
  
    // Funciones para mostrar/ocultar forms
    function showLogin() {
      registroForm.parentElement.classList.add("oculto");
      loginForm.parentElement.classList.remove("oculto");
      loginError.textContent = "";
      registroError.textContent = "";
    }
    function showRegistro() {
      loginForm.parentElement.classList.add("oculto");
      registroForm.parentElement.classList.remove("oculto");
      loginError.textContent = "";
      registroError.textContent = "";
    }
  
    document.getElementById("ir-a-registro").addEventListener("click", e => {
      e.preventDefault();
      showRegistro();
    });
    document.getElementById("ir-a-login").addEventListener("click", e => {
      e.preventDefault();
      showLogin();
    });
  
    // LOGIN
    loginForm.addEventListener("submit", async e => {
      e.preventDefault();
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
  
        popup.classList.add("oculto");
        await cargarPerfil(); // cargar datos usuario
      } catch (err) {
        loginError.textContent = "Error en la conexión";
      }
    });
  
    // REGISTRO
    registroForm.addEventListener("submit", async e => {
      e.preventDefault();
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
  
    // Cargar perfil para saber si usuario está logueado
    async function cargarPerfil() {
      try {
        const res = await fetch('/perfil', { credentials: 'include' }) // Incluir credenciales para sesión
        if (!res.ok) {
          // No está logueado
          usuarioLogueado.classList.add("oculto");
          popup.classList.remove("oculto");
          showLogin();
          return;
        }
        const data = await res.json();
        nombreUsuario.textContent = data.usuario.username || "Usuario";
        usuarioLogueado.classList.remove("oculto");
        popup.classList.add("oculto");
      } catch {
        usuarioLogueado.classList.add("oculto");
        popup.classList.remove("oculto");
        showLogin();
      }
    }
  
    // LOGOUT
    btnLogout.addEventListener("click", async () => {
      await fetch("/logout", { method: "POST", credentials: 'include'}); // Incluir credenciales para sesión
      usuarioLogueado.classList.add("oculto");
      popup.classList.remove("oculto"); 
      showLogin();
    });
  
    // Al cargar página, intentamos cargar perfil
    cargarPerfil();
  });
  