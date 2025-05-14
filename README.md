
<!-- markdownlint-disable MD033 -->


<div style="background-color:white; color:black">

<h3 align="center"> <em>Frameworks</em> para el desarrollo completo de aplicaciones web</h3>



<img src="./figuras/UPVcolor300.png" align="left" height="40">
<img src="./figuras/DCOM.png" align="right" height="40">

<img src="./figuras/Teleco.png"       align="left" style="clear:left; padding-top:10px" height="40">

<img src="./figuras/GTDM.png"       align="right" style="clear:right; padding-top: 10px" height="40">

<h1 align="center"><b>Aplicación web con selectores actualizables</b></h1>
<h3 align="center"><b>Propuesta de trabajo de asignatura</b></h3>


<h4 align="center"><b>F. J. Martínez Zaldívar</b>
</h4>

<h3 align="center">Grado en Tecnología Digital y Multimedia</h3>
<h3 align="center">ETSIT-UPV</h3>

# 1. Introducción y objetivos

El presente documento es una propuesta de trabajo de la asignatura Frameworks para el desarrollo completo de aplicaciones web para todos aquellos grupos que no tengan una idea forjada sobre qué aplicación desarrollar, por lo que se insiste en que **no** es obligatorio realizar este trabajo, solo es una propuesta para quien no tenga todavía una idea prefijada sobre lo que desarrollar.

El objetivo de su realización es doble: practicar la interacción entre HTML-CSS-JavaScript-Node.js/Express-MongoDB con una aplicación sencilla que se describirá a continuación y proponer con su ampliación y mejora un posible trabajo de asignatura.
Se va a proporcionar código parcialmente funcional siendo el objetivo que se finalice el mismo definitivamente. Se valorará el incremento en la funcionalidad y la mejora de la estética del trabajo entregado a partir de la propuesta.

El trabajo debe realizarse en grupo y este pueden intervenir entre una y cuatro personas.


## 1.1. Entrega

Independientemente del tema elegido, se debe entregar el presente repositorio con el trabajo completamente realizado.

Adicionalmente, en una carpeta que deberá crearse con el nombre `doc`, deberá entregarse en un fichero PDF la descripción de la funcionalidad del trabajo y los detalles más importantes de su implementación. El fichero deberá denominarse `doc/documentacion.pdf`. Su extensión debe ser del orden de unas cuatro o cinco páginas.

Síganse todas las indicaciones descritas para evitar cualquier merma en la calificación del trabajo.

La fecha tope de entrega del trabajo es el día 6 de julio a las 23:59 h.

## 1.2. Clonación de repositorio

En este caso **no** está desacoplado el enunciado de la propuesta con el resultado a entregar como trabajo de asignatura. De modo que tras clonar el repositorio con la instrucción

```bash
$ git clone <REPO> <DIR>
```

Se debe obtener bajo el directorio local una estructura de ficheros y directorios como la que sigue:

```text
├── README.md
├── figuras
└── servidor
    ├── package-lock.json
    ├── package.json
    ├── public
    │   ├── cine.js
    │   ├── favicon.png
    │   └── index.html
    └── servidor.js
```

En la carpeta `servidor` se halla todo lo necesario para desplegar un servidor de consulta a una base de datos cinematográfica en la URL `http://localhost:3000/index.html`. Para que todo sea operativo, recuérdese, primero instalar los módulos necesarios y después arrancar el servidor:

```bash
$ cd servidor
$ npm install
$ npm start  # o bien: node servidor.js
```

Con esto se disponen de servicios parcialmente implementados que habría que completar. Se sugiere que se eche un vistazo a todo el código para poder entender mínimamente el funcionamiento de la aplicación globalmente. 

Recuérdese que el trabajo debe entregarse en este mismo repositorio.

## 1.3. Situación de partida y objetivo parcial

Con el software proporcionado, si se abre en un navegador la aplicación web (`http://localhost:3000/index.html`) habrá un cajetín de entrada de texto (dedicado a introducir el nombre o partes del nombre de un director de cine) con un _datalist_ con elementos `<option>` que sugieran posibles nombres completos de directores a partir de los caracteres que ya hayamos introducido en el citado cajetín del nombre del director. Los nombres completos de los directores que encajen con la expresión regular `/<NOMBRE_PARCIAL>/i`, siendo `<NOMBRE_PARCIAL>` algunos de los caracteres incluidos en el nombre del director (con independiencia de si son en mayúscula o minúscula), se emplearán como elementos `<option>` del _datalist_ asociado. Así por ejemplo, si se introduce en el cajetín de directores los caracteres `george l`, entonces se muestran todos los directores en cuyo nombre aparecen dichos caracteres:

<div id="fig:peli1">
<p align="center"><br/>
<img src="figuras/peli1.svg" width="400" >
</p>
<p align="center"><b>Figura 1</b>: situación inicial con la escritura de algunos caracteres del nombre del director y aparición de propuestas en el <em>datalist</em></p><br/>
</div>

> Obsérvese en los ficheros `index.html` y `cine.js` cómo se lleva a cabo la gestión de los caracteres introducidos y cómo se pide al servidor la lista de directores, cómo se reciben y cómo se actualizan en la lista de opciones. Asimismo, obsérvese en el fichero `servidor.js` del servidor de Node, cómo se lleva a cabo la petición de los directores.

Una vez elegido el director del _datalist_ se muestra el mismo en el cajetín del nombre y a partir de aquí, el objetivo sería pedir las películas dirigidas por el director escogido y visualizar en el cajetín de películas a escoger la primera de ellas, así como un poco más abajo su cartel.

<div id="fig:peli2">
<p align="center"><br/>
<img src="figuras/peli2.svg" width="400" >
</p>
<p align="center"><b>Figura 2</b>: situación tras selección de opción dentro del <em>datalist</em>, con la aparición del primer título de película y su cartel</p><br/>
</div>



Clicando sobre el selector de películas deberíamos poder elegir una alternativa (si existe) actualizándose consecuentemente el cartel.

<div id="fig:peli3">
<p align="center"><br/>
<img src="figuras/peli3.svg" width="800" >
</p>
<p align="center"><b>Figura 3</b>: cambio de película</p><br/>
</div>

> ...Parece que no existe en la base de datos el cartel del Episodio IV.


La plantilla entregada con una solución (parcial) no contempla toda la funcionalidad comentada en los párrafos anteriores, teniendo, por tanto, que completarla como objetivo inicial en la realización del trabajo. Puede observarse a partir de los comentarios en el propio código que sólo es necesario completar la función `async function pedir_peliculas(director)` en el _script_ `cine.js` invocado desde `index.html` y la función `async function getPeliculas(client, director)` en el _script_ `servidor.js` ejecutado desde Node.js. Con ello, en principio, todo debería ser completamente operativo. 
> Sugerencia: obsérvese cómo se hace la gestión para obtener los directores y utilícese para obtener las películas.  

Recuérdese que en esta práctica intervienen tres entidades tal y como la siguiente figura muestra gráficamente:

<div id="fig:peli3">
<p align="center"><br/>
<img src="figuras/esquema.svg" width="800" alt="Esquema">
</p>
<p align="center"><b>Figura 4</b>: esquema de aplicación</p><br/>
</div>

- El _front-end_ con una sencilla página web en la que aparecen un par de selectores y una imagen. En la solución parcial proporcionada se debe completar la función `async function pedir_peliculas(director)`  dentro del fichero `servidor/public/cine.js`, para que cumpla definitivamente su cometido.

- El _back-end_ en el que tenemos a Express bajo la batuta de Node.js sirviendo las páginas web y proporcionando los servicios que estas demandan. Aquí queda pendiente de implementación la función `async function getPeliculas(client, director)` dentro del fichero `servidor/servidor.js`.

- Asimismo está en contacto con una base de datos ubicada en la nube, concretamente de tipo MongoDB alojada en la plataforma Atlas y que será la misma que se empleó en la última práctica: `sample_mflix` con la colección `movies`. Para acceder a ella ya se ha proporcionado en la solución parcial la parte de código necesaria. 
> **IMPORTANTE**: para que no aparezcan explícitamente el nombre del usuario y sobre todo la clave de acceso a la base de datos en Atlas, se ha empleado el paquete `dotenv` de Node.js que permite leer estos variables desde el conjunto de  _variables de entorno_ o desde ficheros, como es el caso. Debe editarse el fichero `.env` ubicado en la raíz del servidor para proporcionar ambos valores, además del identificativo del servidor de Atlas.
> Así por ejemplo, si dentro del sitio ATLAS, estando en el ítem `Database`, si se clica `Connect` y se selecciona `Drivers` escogiendo `Node.js`, entonces la sugerencia de URI que se indica es:
    ```javascript
    mongodb+srv://<USUARIO>:<PASSWORD>@<SERVIDOR>/?retryWrites=true&w=majority&appName=Cluster0
    ```

    Para que estos datos no aparezcan explícitamente en el script de Node, se puede emplear un fichero con variables de entorno, denominado en este caso, `.env` cuyo contenido debería ser:
    ```bash
    # contenido de fichero .env 
    USUARIO_BD=<USUARIO>
    CLAVE_BD=<PASSWORD>
    SERVIDOR_BD=<SERVIDOR>
    ```
    
    y después, leer esta información desde el _script_ de Node.js tal y como se muestra a continuación:

    ```
    // en servidor.js
    ...
    require('dotenv').config();
    const USUARIO  = process.env.USUARIO_BD;
    const CLAVE    = process.env.CLAVE_BD;
    const SERVIDOR = process.env.SERVIDOR_BD;
    ...
    ```


El correcto diseño de las dos funciones indicadas deberían dar lugar a obtener ya una versión operativa con las características mostradas anteriormente, con lo que se habría finalizado la presente práctica.

El contexto y la comparación con otras partes de la solución proporcionada devberían dar suficientes pistas para conseguir completar el código y que este sea perfectamente operativo.



# 2. Propuesta de trabajo de asignatura

Extendiendo la realización de la propuesta, añadiendo elementos funcionales adicionales (mostrando actores, guionistas, etc., mostrar películas en las que ha aparecido un actor, o películas en las que ha intervenido algún guionista, ...) y también estéticos, puede formar perfectamente el trabajo de la asignatura.


Hay que decir que no es necesario que el trabajo sea algo sobredimensionado y descomunal: un trabajo modesto y bien resuelto tendrá una muy buena calificación sin necesidad de que sea algo espectacular: la intención es simplemente mostrar y demostrar que se han adquirido mínimamente los conceptos que se han ido cubriendo en la asignatura a lo largo del cuatrimestre.

Hay que insistir en que no hay ningún problema, sino todo lo contrario, en utilizar plantillas o partes de software de terceros siempre y cuando sea algo legal y sea referenciado.

> **IMPORTANTE**: independientemente de que se elija como trabajo la ampliación de la presente práctica o cualquier otra temática, el repositorio del trabajo de asignatura debe ser este y no otro, ya que este repositorio será el que se corrija.



# 5. Resultados 

Súbase a GitHub y en este mismo repositorio el resultado de completar todo el código exigido en los apartados anteriores. 




  
</div>