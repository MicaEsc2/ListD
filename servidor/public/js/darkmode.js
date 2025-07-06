document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('light-mode-toggle');
    const icon = document.getElementById('light-mode-icon');
    const logo = document.getElementById('logo');

    function updateLogo(isLight) {
        if (isLight) {
            logo.src = 'img/ListD.png';  // Logo para fondo claro
        } else {
            logo.src = 'img/ListD_c.png';   // Logo para fondo oscuro
        }
    }

    // Cargar modo guardado en localStorage
    const savedMode = localStorage.getItem('theme');

    // Si no hay nada guardado, asumimos modo claro (sin clase)
    if (savedMode === 'light') {
        document.body.classList.remove('light-mode');
        icon.classList.replace('fa-sun', 'fa-moon');
        updateLogo(true);
    } else {
        // Modo oscuro por defecto
        document.body.classList.add('light-mode');
        icon.classList.replace('fa-moon', 'fa-sun');
        updateLogo(false);
    }

    toggleBtn.addEventListener('click', () => {
        const isLight = document.body.classList.toggle('light-mode') === false; // Si quitamos dark-mode, es modo claro

        if (isLight) {
            icon.classList.replace('fa-sun', 'fa-moon');
            localStorage.setItem('theme', 'light');
        } else {
            icon.classList.replace('fa-moon', 'fa-sun');
            localStorage.setItem('theme', 'dark');
        }
        updateLogo(isLight);
    });
    window.addEventListener('scroll', function () {
        const nav = document.querySelector('.nav');
        nav.classList.toggle('scroll-activo', window.scrollY > 50);
    });


});
