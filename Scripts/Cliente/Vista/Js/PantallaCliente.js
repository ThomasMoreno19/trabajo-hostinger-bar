// Scripts/Cliente/Vista/Js/PantallaCliente.js
class PantallaCliente {
  constructor() {
    // Inicializamos el Gestor y los elementos del DOM
    this.header = document.getElementById("header");
    this.imagenHeader = document.getElementById("imagen-header");
    this.tituloPagina = document.getElementById("titulo-pagina");
    this.botonVolver = document.getElementById("boton-volver");
    this.infoExtra = document.getElementById("info-extra");
    this.gestor = new GestorCliente();
    this.listaArticulos = document.getElementById("lista-articulos");
    this.listaRubros = document.getElementById("lista-rubros");
    this.filtroLetrasRubros = document.getElementById("filtro-letras-rubros");
    this.barraBusqueda = document.getElementById("barra-busqueda");
    this.contenedorBarraBusqueda = document.getElementById(
      "contenedor-busqueda",
    );
    this.botonLlamarMesero = document.getElementById("boton-llamar-mesero");
    this.botonPedirCuenta = document.getElementById("boton-pedir-cuenta");
    this.onBuscarGeneral = this.filtrarArticulos.bind(this);
    this.onBuscarRubro = null;
    this.onClickVolver = this.eventClickVolver.bind(this);
    this.onClickVolverArriba = this.volverArribaRapido.bind(this);
    this.onClickTelefono = this.eventClickTelefono.bind(this);
    this.onClickModalCarrito = this.abrirModalCarrito.bind(this);
    this.onPopState = this.eventPopState.bind(this);
    this.tituloRubros = document.getElementById("titulo-rubros");
    this.loader = document.getElementById("loader");
    this.botonCarrito = document.getElementById("boton-carrito");
    this.botonVolverArriba = document.getElementById("boton-volver-arriba");
    this.cantidadArticulosCarrito = document.getElementById(
      "cantidad-articulos-carrito",
    );
    this.horarios = [];

    this.listaCentral = document.getElementById("lista-central");
    this.listaCentral = document.getElementById("lista-central");

    this.carrito = new Carrito();
    this.articulo = null;
    this.listaArticulosSeleccionados = [];
    this.horarios = { horarios: [], noLab: [] };
    // Almacenamiento de referencias a los elementos del DOM
    this.todosLosArticulos = [];
    this.clonesSeleccionados = [];
    this.todosLosRubros = [];
    this.letraRubroSeleccionada = null;
    this.enVistaRubro = false;

    this.MINUTOS_DIA = 1440;

    this.agregarEventListeners();
  }

  async init() {
    this.soloLectura = this.conocerSlug(3) === "consulta";
    document.body.classList.toggle("carta-solo-lectura", this.soloLectura);
    const data = await this.gestor.conocerEmpresa(this.conocerSlug(2));
    this.empresa = new EmpresaVista(data);
    if (this.empresa.tieneCarrito && !this.soloLectura) {
      window.gestorDeArticulosCallback = (articulo) => {
        this.articuloSeleccionado(articulo);
      };
      this.botonCarrito.removeEventListener("click", this.onClickModalCarrito);
      this.botonCarrito.addEventListener("click", this.onClickModalCarrito);
      if (!document.getElementById("css-articulo-seleccionado")) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "/Scripts/Cliente/Vista/Css/articuloSeleccionado.css";
        link.id = "css-articulo-seleccionado";
        document.head.appendChild(link);
      }
    }
    if (this.conocerEsMesero()) {
      const sesionActiva = await this.gestor.validarSesionMesero(
        this.empresa.id,
      );

      if (!sesionActiva) {
        if (this.empresa.tieneContrasenaMesero) {
          this.solicitarContrasenaMesero();
        } else {
          const tieneMeseros = await this.gestor.hayMeserosRegistrados(
            this.empresa.id,
          );

          if (tieneMeseros) {
            await this.modalIniciarSesionMesero();
          } else {
            await this.solicitarContrasenaMesero();
          }
        }
      }
    }

    try {
      this.horarios = await this.gestor.obtenerHorarios(this.empresa.id);
      this.espectaculos = await this.gestor.obtenerEspectaculos(
        this.empresa.id,
      );
      this.aplicarCooldown("mesero", this.botonLlamarMesero);

      this.aplicarCooldown("cuenta", this.botonPedirCuenta);
    } catch (error) {
      console.warn("No se pudieron cargar horarios/no laborables:", error);
      this.horarios = { horarios: [], noLab: [] };
    }

    const textoAdicional = "- Carta";
    this.horarios = await this.gestor.obtenerHorarios(this.empresa.id);

    await this.mostrarLogoEmpresa();
    await this.empresa.asignarIconoYPagina(textoAdicional);
  }

  agregarEventListeners() {
    this.limpiarBusqueda();
    this.barraBusqueda.removeEventListener("input", this.onBuscarGeneral);
    this.barraBusqueda.addEventListener("input", this.onBuscarGeneral);

    this.botonVolver.removeEventListener("click", this.onClickVolver);
    this.botonVolver.addEventListener("click", this.onClickVolver);

    this.botonVolverArriba.removeEventListener(
      "click",
      this.onClickVolverArriba,
    );
    this.botonVolverArriba.addEventListener(
      "click",
      this.onClickVolverArriba,
    );

    window.removeEventListener("popstate", this.onPopState);
    window.addEventListener("popstate", this.onPopState);
  }

  actualizarBotonVolverArriba(posicionScroll) {
    this.botonVolverArriba.classList.toggle("hidden", posicionScroll <= 400);
  }

  volverArribaRapido() {
    const posicionInicial = window.scrollY;
    const duracion = 400;
    const inicio = performance.now();

    const animarScroll = (ahora) => {
      const progreso = Math.min((ahora - inicio) / duracion, 1);
      const progresoSuavizado = 1 - Math.pow(1 - progreso, 3);

      window.scrollTo(0, posicionInicial * (1 - progresoSuavizado));

      if (progreso < 1) {
        requestAnimationFrame(animarScroll);
      }
    };

    requestAnimationFrame(animarScroll);
  }

  async habilitarVentanaPrincipal() {
    // Cargar y mostrar los rubros y artículos
    this.loader.classList.remove("hidden");
    this.tituloRubros.classList.add("hidden");
    this.filtroLetrasRubros.classList.add("hidden");
    this.barraBusqueda.classList.add("hidden");
    this.contenedorBarraBusqueda.classList.add("hidden");
    this.listaArticulos.classList.add("hidden");
    this.listaRubros.classList.add("hidden");
    this.botonVolver.classList.add("hidden");
    this.carrito.vaciarCarrito();
    this.botonCarrito.classList.add("hidden");

    this.esDelivery = this.conocerEsDelivery() && this.empresa.tieneCarrito;
    if ((!this.esDelivery || this.conocerEsMesero()) && !this.soloLectura) {
      this.precioActual = await this.calcularPrecioActual();
      this.observarPrecioActual();
      if (!this.conocerEsMesero()) {
        const numeroMesa = this.conocerSlug(4);

        // =========================
        // LLAMAR MESERO
        // =========================

        this.botonLlamarMesero.classList.remove("hidden");

        this.botonLlamarMesero.addEventListener("click", () => {
          if (numeroMesa) {
            this.modalConfirmacion("¿Deseás llamar al mesero?", () =>
              this.llamarMesero(numeroMesa),
            );
          } else {
            this.modalNumeroMesa("mesero", "¿Deseas llamar al mesero?");
          }
        });

        // =========================
        // PEDIR CUENTA
        // =========================

        if (this.empresa.botonPedirCuenta)
          this.botonPedirCuenta.classList.remove("hidden");
        else this.botonPedirCuenta.classList.add("hidden");
        if (this.empresa.botonLlamarMesero) {
          this.botonLlamarMesero.classList.remove("hidden");
        } else this.botonLlamarMesero.classList.add("hidden");

        this.botonPedirCuenta.addEventListener("click", () => {
          if (numeroMesa) {
            this.modalConfirmacion("¿Deseás pedir la cuenta?", () =>
              this.pedirCuenta(numeroMesa),
            );
          } else {
            this.modalNumeroMesa("cuenta", "¿Deseas pedir la cuenta?");
          }
        });
      }
    } else {
      this.precioActual = this.empresa.precio_delivery;
    }

    await this.mostrarTodo();
    this.aplicarColoresAlternados(this.listaArticulos);
    this.loader.classList.add("hidden");
    this.tituloRubros.classList.remove("hidden");
    this.filtroLetrasRubros.classList.remove("hidden");
    this.barraBusqueda.classList.remove("hidden");
    this.contenedorBarraBusqueda.classList.remove("hidden");
    this.listaArticulos.classList.remove("hidden");
    this.listaRubros.classList.remove("hidden");
  }

  async mostrarTodo() {
    if (!this.listaArticulos || !this.listaRubros) return;
    try {
      // Limpiar las listas antes de cargar nuevos datos
      this.listaRubros.innerHTML = "";
      this.filtroLetrasRubros.innerHTML = "";
      this.listaArticulos.innerHTML = "";
      this.todosLosArticulos = [];
      this.todosLosRubros = [];

      // Obtener la lista de todos los rubros
      const rubrosRecibidos = await this.gestor.mostrarListaRubros(
        this.empresa.id,
      );

      // Si no hay rubros, mostrar mensaje y salir
      if (rubrosRecibidos.length === 0) {
        this.listaArticulos.innerHTML = `<p class="texto-vacio"> No se encontraron artículos. </p>`;
        return;
      }

      // 1. Generar la lista de rubros como botones y guardar las referencias
      let indiceRubrosSinImagen = 0;
      rubrosRecibidos.forEach((rubro) => {
        const rubroVista = new RubroVista(rubro);
        const rubroBoton = rubroVista.mostrarUno(true); // 'mostrarUno' ahora actúa como un botón
        const logoRubro = String(rubro.logo_url || "").trim();
        const rubroSinImagen =
          !logoRubro || /(?:^|\/)Vacio\.png(?:[?#].*)?$/i.test(logoRubro);
        if (rubroSinImagen) {
          rubroBoton.classList.add("sin-imagen");
          const esImpar = indiceRubrosSinImagen % 2 === 0;
          rubroBoton.classList.toggle("fondo-impar", esImpar);
          rubroBoton.classList.toggle("fondo-par", !esImpar);
          indiceRubrosSinImagen += 1;
        }
        rubroBoton.dataset.nombreRubro = rubro.nombre;
        rubroBoton.onclick = () => {
          this.letraRubroSeleccionada = null;
          this.filtroLetrasRubros.querySelectorAll("button").forEach((boton) => {
            boton.classList.remove("seleccionado");
            boton.setAttribute("aria-pressed", "false");
          });
          this.filtroLetrasRubros.classList.add("hidden");
          this.barraBusqueda.value = "";
          this.tituloRubros.classList.add("hidden");
          this.filtrarArticulosPorRubro(rubro.id);
          this.cambiarHeaderPorRubro(rubro.nombre, rubro.logo_url);
        };
        this.listaRubros.appendChild(rubroBoton);
        this.todosLosRubros.push(rubroBoton);
      });
      this.mostrarFiltroLetrasRubros(rubrosRecibidos);

      const articulosRecibidos =
        await this.gestor.mostrarListaArticulosPorEmpresa(this.empresa.id);
      const articulosPorRubro = articulosRecibidos.reduce((acc, articulo) => {
        const idRubro = String(articulo.id_rubro);
        if (!acc[idRubro]) {
          acc[idRubro] = [];
        }
        acc[idRubro].push(articulo);
        return acc;
      }, {});

      // 2. Generar la lista de artículos agrupados por rubro
      for (const rubro of rubrosRecibidos) {
        const id_rubro = rubro["id"];

        // Crear el contenedor para el rubro
        const containerRubro = document.createElement("div");
        containerRubro.classList.add("container-rubro");
        containerRubro.classList.add("hidden");
        containerRubro.dataset.rubroId = id_rubro; // Asignar el ID del rubro para filtrar

        // Obtener la lista de artículos para el rubro actual (ya cargada en bloque)
        const listaArticulosRecibidos =
          articulosPorRubro[String(id_rubro)] || [];

        const listaArticulosDiv = document.createElement("div");
        listaArticulosDiv.classList.add("lista-articulos-rubro");

        if (listaArticulosRecibidos.length > 0) {
          listaArticulosRecibidos.forEach((articulo) => {
            const articuloRecibido = new ArticuloVista(articulo);
            const elementoArticulo = articuloRecibido.mostrarUna(
              this.precioActual,
              true,
              !this.soloLectura,
            );

            listaArticulosDiv.appendChild(elementoArticulo);
            this.todosLosArticulos.push(elementoArticulo);
          });
        } else {
          const noArticulosMsg = document.createElement("p");
          noArticulosMsg.textContent = "No hay artículos en este rubro.";
          listaArticulosDiv.appendChild(noArticulosMsg);
        }

        containerRubro.appendChild(listaArticulosDiv);
        this.listaArticulos.appendChild(containerRubro);
        this.listaArticulos.classList.add("hidden");
      }
    } catch (error) {
      console.error("Error en mostrarTodo:", error);
      this.listaArticulos.innerHTML = `<p class="texto-error"> Error al cargar los datos: ${error.message}. Por favor, recargue la página. </p>`;
    }
  }

  mostrarFiltroLetrasRubros(rubros) {
    const inicialDe = (nombre) => {
      const inicial = String(nombre || "").trim()[0] || "";
      return inicial.toLocaleLowerCase("es") === "ñ"
        ? "ñ"
        : this.normalizarTexto(inicial);
    };
    const letras = [...new Set(
      rubros
        .map((rubro) => inicialDe(rubro.nombre))
        .filter(Boolean),
    )].sort((a, b) => a.localeCompare(b, "es"));

    this.filtroLetrasRubros.innerHTML = "";
    letras.forEach((letra) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = letra.toLocaleUpperCase("es");
      boton.setAttribute("aria-label", `Rubros que comienzan con ${boton.textContent}`);
      boton.setAttribute("aria-pressed", "false");
      boton.addEventListener("click", () => {
        this.letraRubroSeleccionada =
          this.letraRubroSeleccionada === letra ? null : letra;
        const filtrados = this.todosLosRubros
          .filter((rubro) => {
            const inicial = inicialDe(rubro.dataset.nombreRubro);
            return !this.letraRubroSeleccionada || inicial === this.letraRubroSeleccionada;
          })
          .sort((a, b) => a.dataset.nombreRubro.localeCompare(
            b.dataset.nombreRubro,
            "es",
            { sensitivity: "base" },
          ));
        this.listaRubros.replaceChildren(...filtrados);
        this.filtroLetrasRubros.querySelectorAll("button").forEach((otroBoton) => {
          const activo = otroBoton === boton && this.letraRubroSeleccionada !== null;
          otroBoton.classList.toggle("seleccionado", activo);
          otroBoton.setAttribute("aria-pressed", String(activo));
        });
      });
      this.filtroLetrasRubros.appendChild(boton);
    });
  }

  // Al clickear un rubro, mostrar los artículos de ese rubro
  filtrarArticulosPorRubro(idRubroSeleccionado) {
    this.registrarNavegacionRubro(idRubroSeleccionado);
    this.limpiarBusqueda();
    this.botonVolver.classList.remove("hidden");
    this.barraBusqueda.classList.remove("hidden");
    this.contenedorBarraBusqueda.classList.remove("hidden");
    this.listaRubros.classList.add("hidden");
    this.listaArticulos.classList.remove("hidden");

    // Ocultar todos los contenedores de rubros
    document.querySelectorAll(".container-rubro").forEach((containerRubro) => {
      if (containerRubro.dataset.rubroId !== idRubroSeleccionado.toString())
        containerRubro.classList.add("hidden");
      else containerRubro.classList.remove("hidden");
    });

    // Crear y registrar el nuevo listener para este rubro
    this.onBuscarRubro = () =>
      this.filtrarArticulosEnRubro(idRubroSeleccionado);
    this.barraBusqueda.removeEventListener("input", this.onBuscarRubro);
    this.barraBusqueda.addEventListener("input", this.onBuscarRubro);
  }

  limpiarBusqueda() {
    if (this.onBuscarGeneral) {
      this.barraBusqueda.removeEventListener("input", this.onBuscarGeneral);
    }
    if (this.onBuscarRubro) {
      this.barraBusqueda.removeEventListener("input", this.onBuscarRubro);
      this.onBuscarRubro = null;
    }
  }

  filtrarArticulos() {
    this.tituloRubros.classList.add("hidden");
    const textoBusqueda = this.normalizarTexto(this.barraBusqueda.value);

    if (textoBusqueda.length === 0) {
      this.tituloRubros.classList.remove("hidden");
      this.restaurarVistaOriginal();
      return;
    }

    this.ocultarRubrosYPrepararLista();

    const listaPlana = this.crearListaPlana(textoBusqueda);
    this.listaArticulos.appendChild(listaPlana);

    this.aplicarColoresAlternados(listaPlana);
  }

  /* Restaura la vista original (rubros visibles, sin búsqueda activa) */
  restaurarVistaOriginal() {
    // Mostrar todo nuevamente
    this.todosLosArticulos.forEach((articulo) =>
      articulo.classList.remove("hidden"),
    );
    document
      .querySelectorAll(".container-rubro")
      .forEach((container) => container.classList.remove("hidden"));

    // Volver a mostrar la vista inicial
    this.listaArticulos.classList.add("hidden");
    this.listaRubros.classList.remove("hidden");
    this.filtroLetrasRubros.classList.remove("hidden");
    this.botonVolver.classList.add("hidden");

    // Eliminar cualquier lista plana residual
    const listaPlana = this.listaArticulos.querySelector(".lista-plana");
    if (listaPlana) listaPlana.remove();

    this.aplicarColoresAlternados(this.todosLosArticulos);
  }

  /* Oculta rubros y prepara el contenedor principal */
  ocultarRubrosYPrepararLista() {
    this.listaRubros.classList.add("hidden");
    this.filtroLetrasRubros.classList.add("hidden");
    this.botonVolver.classList.remove("hidden");
    this.listaArticulos.classList.remove("hidden");

    document
      .querySelectorAll(".container-rubro")
      .forEach((c) => c.classList.add("hidden"));

    const listaPlanaAnterior =
      this.listaArticulos.querySelector(".lista-plana");
    if (listaPlanaAnterior) listaPlanaAnterior.remove();
  }

  crearListaPlana(textoBusqueda) {
    const listaPlana = document.createElement("div");
    listaPlana.classList.add("lista-plana");

    this.todosLosArticulos.forEach((articulo) => {
      const nombre = this.normalizarTexto(articulo.dataset.nombre || "");
      if (!nombre.includes(textoBusqueda)) return;

      const clon = articulo.cloneNode(true);
      this.agregarListenerSeleccionArticulo(clon);

      listaPlana.appendChild(clon);
    });

    return listaPlana;
  }

  agregarListenerSeleccionArticulo(elemento) {
    if (this.soloLectura) return;
    const noProcesado =
      elemento.dataset.no_procesado === "1" ||
      elemento.dataset.no_procesado === "true" ||
      elemento.classList.contains("no-procesado");
    if (noProcesado) return;

    elemento.addEventListener("click", (event) => {
      if (event.target.closest(".btn-ver-video")) return;
      this.articuloSeleccionado(this.articuloDesdeElemento(elemento), elemento);
    });
  }

  articuloDesdeElemento(elemento) {
    let variantes = [];
    try {
      variantes = JSON.parse(elemento.dataset.variantes || "[]");
    } catch (error) {
      console.error("No se pudieron leer las variantes del artículo:", error);
    }
    return {
      id: Number(elemento.dataset.articuloId),
      id_rubro: Number(elemento.dataset.idRubro),
      nombre: elemento.dataset.nombre || "",
      descripcion: elemento.dataset.descripcion || "",
      precio1: elemento.dataset.precio1 || "0",
      precio2: elemento.dataset.precio2 || elemento.dataset.precio1 || "0",
      precio3: elemento.dataset.precio3 || elemento.dataset.precio1 || "0",
      codigo_carta: elemento.dataset.codigoCarta || "",
      video_url: elemento.dataset.videoUrl || "",
      logo_url: elemento.dataset.logoUrl || "",
      no_procesado:
        elemento.dataset.no_procesado === "1" ||
        elemento.dataset.no_procesado === "true",
      variantes,
    };
  }

  seleccionarArticulo(id) {
    this.todosLosArticulos.forEach((articulo) => {
      if (articulo.dataset.articuloId == id)
        articulo.classList.add("seleccionado");
    });
  }

  sacarArticulo(id) {
    this.todosLosArticulos.forEach((articulo) => {
      if (articulo.dataset.articuloId == id)
        articulo.classList.remove("seleccionado");
    });
  }

  actualizarSeleccionVisual(id, seleccionado) {
    const elementos = [
      ...this.todosLosArticulos,
      ...this.listaArticulos.querySelectorAll(".lista-plana .articulo"),
    ];
    elementos.forEach((elemento) => {
      if (String(elemento.dataset.articuloId) !== String(id)) return;
      elemento.classList.toggle("seleccionado", seleccionado);
      if (!seleccionado) elemento.classList.remove("pulse");
    });
  }

  removerClon(clon) {
    const index = this.listaArticulosSeleccionados.findIndex((id) => {
      if (id) return id === clon.dataset.articuloId;
    });
    if (index !== -1) this.listaArticulosSeleccionados.splice(index, 1);
  }

  /* Filtra artículos dentro de un rubro específico según la barra de búsqueda */
  filtrarArticulosEnRubro(idRubroSeleccionado) {
    const textoBusqueda = this.normalizarTexto(this.barraBusqueda.value);

    if (textoBusqueda.length === 0) {
      // Si no hay texto, solo mostramos el rubro seleccionado
      this.mostrarSoloRubro(idRubroSeleccionado);
      return;
    }

    this.ocultarRubrosYPrepararLista();

    const containerRubro = this.obtenerContainerRubro(idRubroSeleccionado);
    if (!containerRubro) return;
    const articulosRubro = this.obtenerArticulosDeRubro(containerRubro);
    const articulosFiltrados = articulosRubro.filter((articulo) => {
      const nombre = this.normalizarTexto(articulo.dataset.nombre);
      return nombre.includes(textoBusqueda);
    });

    const listaPlana = this.crearListaPlanaDesdeArticulos(
      articulosFiltrados,
      "No se encontraron artículos de este rubro con el texto buscado.",
    );
    this.mostrarListaPlana(listaPlana);
    this.aplicarColoresAlternados(listaPlana);
  }

  /* Obtiene el container del rubro por su id */
  obtenerContainerRubro(idRubro) {
    return document.querySelector(
      `.container-rubro[data-rubro-id="${idRubro}"]`,
    );
  }

  /* Obtiene todos los artículos dentro de un container de rubro */
  obtenerArticulosDeRubro(containerRubro) {
    return Array.from(containerRubro.querySelectorAll(".articulo"));
  }

  /* Crea una lista plana a partir de artículos filtrados (no usa texto, reutiliza lógica) */
  crearListaPlanaDesdeArticulos(articulosFiltrados, mensajeVacio) {
    const listaPlana = document.createElement("div");
    listaPlana.classList.add("lista-plana");

    if (articulosFiltrados.length === 0) {
      listaPlana.id = "lista-vacia";
      listaPlana.textContent = mensajeVacio;
      return listaPlana;
    }

    articulosFiltrados.forEach((a) => {
      const clon = a.cloneNode(true);
      this.agregarListenerSeleccionArticulo(clon);
      listaPlana.appendChild(clon);
    });

    return listaPlana;
  }

  /* Muestra únicamente el rubro seleccionado sin filtrar artículos */
  mostrarSoloRubro(idRubroSeleccionado) {
    this.listaRubros.classList.add("hidden");
    this.botonVolver.classList.remove("hidden");
    this.listaArticulos.classList.remove("hidden");

    // Ocultar todos los demás rubros
    document.querySelectorAll(".container-rubro").forEach((c) => {
      if (c.dataset.rubroId === idRubroSeleccionado.toString()) {
        c.classList.remove("hidden");
      } else {
        c.classList.add("hidden");
      }
    });

    // Eliminar cualquier lista plana previa
    const listaPlanaAnterior =
      this.listaArticulos.querySelector(".lista-plana");
    if (listaPlanaAnterior) listaPlanaAnterior.remove();

    // Aplicar colores alternados al rubro visible
    const container = this.obtenerContainerRubro(idRubroSeleccionado);
    if (container) this.aplicarColoresAlternados(container);
  }

  /* Inserta la lista plana en el DOM y elimina la anterior si existía */
  mostrarListaPlana(listaPlana) {
    const listaPlanaAnterior =
      this.listaArticulos.querySelector(".lista-plana");
    if (listaPlanaAnterior) listaPlanaAnterior.remove();

    this.listaArticulos.appendChild(listaPlana);
  }

  volverAtras() {
    this.enVistaRubro = false;
    this.limpiarBusqueda();
    this.letraRubroSeleccionada = null;
    this.listaRubros.replaceChildren(...this.todosLosRubros);
    this.filtroLetrasRubros.querySelectorAll("button").forEach((boton) => {
      boton.classList.remove("seleccionado");
      boton.setAttribute("aria-pressed", "false");
    });
    this.filtroLetrasRubros.classList.remove("hidden");

    // Hide the back button and search bar
    this.botonVolver.classList.add("hidden");
    this.listaArticulos.classList.add("hidden");
    this.listaRubros.classList.remove("hidden");
    this.tituloRubros.classList.remove("hidden");

    // Hide ALL article containers
    document.querySelectorAll(".container-rubro").forEach((container) => {
      container.classList.remove("hidden");
    });

    if (this.headerOriginal) {
      this.infoExtra.classList.remove("hidden");
      this.tituloPagina.textContent = this.headerOriginal.titulo;
      this.imagenHeader.src = this.headerOriginal.logo;
      this.imagenHeader.style.opacity = "1";
      delete this.headerOriginal; // limpiar
    }

    this.agregarEventListeners();
  }

  conocerSlug(texto) {
    const url_segmentada = window.location.pathname.split("/");
    const slug = url_segmentada[texto];
    return slug;
  }

  conocerEsMesero() {
    const slug = this.conocerSlug(3);
    return slug === "mesero" && this.empresa.moduloMesero;
  }

  conocerEsDelivery() {
    const slug = this.conocerSlug(3);
    return slug !== "local";
  }

  async solicitarContrasenaMesero() {
    const key = `mesero_auth_${this.conocerSlug(2)}`;
    if (sessionStorage.getItem(key) === "ok") return;

    const wrapper = document.createElement("div");
    wrapper.id = "modal-contrasena-mesero";
    wrapper.style.position = "fixed";
    wrapper.style.inset = "0";
    wrapper.style.background = "rgba(0,0,0,0.88)";
    wrapper.style.zIndex = "9999";
    wrapper.style.display = "flex";
    wrapper.style.alignItems = "center";
    wrapper.style.justifyContent = "center";

    wrapper.innerHTML = `
        <div style="
          width:min(92vw,420px);
          background:#1f1f1f;
          border:1px solid #444;
          border-radius:12px;
          padding:22px;
          color:#fff;
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:12px;
        ">
          <h2 style="margin:0;text-align:center;">Acceso Mesero</h2>

          <p style="margin:0;opacity:.9;text-align:center;">
            Ingresá la contraseña para continuar.
          </p>

          <input id="input-contrasena-mesero" type="password" placeholder="Contraseña" style="
            width:90%;
            height:44px;
            border-radius:10px;
            border:1px solid #555;
            background:#2c2c2c;
            color:#fff;
            padding:0 12px;
            box-sizing:border-box;
          ">

          <button id="btn-validar-contrasena-mesero" style="
            height:44px;
            border:none;
            border-radius:10px;
            background:#e89e13;
            color:#fff;
            font-weight:700;
            cursor:pointer;
            padding:0 24px;
          ">Ingresar</button>

          <p id="error-contrasena-mesero" style="
            min-height:20px;
            color:#ff7b7b;
            margin:0;
            width:100%;
            text-align:center;
          " class="hidden"></p>
        </div>
      `;

    document.body.appendChild(wrapper);

    const input = wrapper.querySelector("#input-contrasena-mesero");
    const btn = wrapper.querySelector("#btn-validar-contrasena-mesero");
    const error = wrapper.querySelector("#error-contrasena-mesero");

    const validar = async () => {
      const contrasena = input.value.trim();

      btn.disabled = true;
      btn.textContent = "Validando...";

      try {
        const resp = await this.gestor.verificarContrasenaMesero(
          this.empresa.id,
          contrasena,
        );
        if (resp.valida) {
          error.classList.add("hidden");
          sessionStorage.setItem(key, "ok");
          wrapper.remove();
          return;
        }
        error.classList.remove("hidden");
        error.textContent = "Contraseña incorrecta.";
      } catch (e) {
        error.classList.remove("hidden");
        error.textContent = "No se pudo validar la contraseña.";
      } finally {
        btn.disabled = false;
        btn.textContent = "Ingresar";
      }
    };

    btn.addEventListener("click", validar);
    input.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        await validar();
      }
    });

    input.focus();

    while (document.body.contains(wrapper)) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  async mostrarLogoEmpresa() {
    try {
      // 1. Mostrar el logo de la empresa
      if (this.empresa.logo_url) {
        this.imagenHeader.src = this.empresa.logo_url;
      }

      // 2. Mostrar el nombre de la empresa en el título
      if (this.tituloPagina && this.empresa.nombre) {
        this.tituloPagina.textContent = this.empresa.nombre;
      }

      // 3. Mostrar ubicación y teléfono en info-extra
      if (this.infoExtra) {
        let infoHTML = "";

        if (this.empresa.ubicacion) {
          infoHTML += `<span class="info-ubicacion">📍 ${this.empresa.ubicacion}</span>`;
        }

        if (this.empresa.telefono) {
          // Icono SVG de WhatsApp (color verde oficial)
          const whatsappIcon = `
              <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="20" height="15" viewBox="0 0 48 48">
                <path fill="#fff" d="M4.868,43.303l2.694-9.835C5.9,30.59,5.026,27.324,5.027,23.979C5.032,13.514,13.548,5,24.014,5c5.079,0.002,9.845,1.979,13.43,5.566c3.584,3.588,5.558,8.356,5.556,13.428c-0.004,10.465-8.522,18.98-18.986,18.98c-0.001,0,0,0,0,0h-0.008c-3.177-0.001-6.3-0.798-9.073-2.311L4.868,43.303z"></path><path fill="#fff" d="M4.868,43.803c-0.132,0-0.26-0.052-0.355-0.148c-0.125-0.127-0.174-0.312-0.127-0.483l2.639-9.636c-1.636-2.906-2.499-6.206-2.497-9.556C4.532,13.238,13.273,4.5,24.014,4.5c5.21,0.002,10.105,2.031,13.784,5.713c3.679,3.683,5.704,8.577,5.702,13.781c-0.004,10.741-8.746,19.48-19.486,19.48c-3.189-0.001-6.344-0.788-9.144-2.277l-9.875,2.589C4.953,43.798,4.911,43.803,4.868,43.803z"></path><path fill="#cfd8dc" d="M24.014,5c5.079,0.002,9.845,1.979,13.43,5.566c3.584,3.588,5.558,8.356,5.556,13.428c-0.004,10.465-8.522,18.98-18.986,18.98h-0.008c-3.177-0.001-6.3-0.798-9.073-2.311L4.868,43.303l2.694-9.835C5.9,30.59,5.026,27.324,5.027,23.979C5.032,13.514,13.548,5,24.014,5 M24.014,42.974C24.014,42.974,24.014,42.974,24.014,42.974C24.014,42.974,24.014,42.974,24.014,42.974 M24.014,4C24.014,4,24.014,4,24.014,4C12.998,4,4.032,12.962,4.027,23.979c-0.001,3.367,0.849,6.685,2.461,9.622l-2.585,9.439c-0.094,0.345,0.002,0.713,0.254,0.967c0.19,0.192,0.447,0.297,0.711,0.297c0.085,0,0.17-0.011,0.254-0.033l9.687-2.54c2.828,1.468,5.998,2.243,9.197,2.244c11.024,0,19.99-8.963,19.995-19.98c0.002-5.339-2.075-10.359-5.848-14.135C34.378,6.083,29.357,4.002,24.014,4L24.014,4z"></path><path fill="#40c351" d="M35.176,12.832c-2.98-2.982-6.941-4.625-11.157-4.626c-8.704,0-15.783,7.076-15.787,15.774c-0.001,2.981,0.833,5.883,2.413,8.396l0.376,0.597l-1.595,5.821l5.973-1.566l0.577,0.342c2.422,1.438,5.2,2.198,8.032,2.199h0.006c8.698,0,15.777-7.077,15.78-15.776C39.795,19.778,38.156,15.814,35.176,12.832z"></path><path fill="#fff" fill-rule="evenodd" d="M19.268,16.045c-0.355-0.79-0.729-0.806-1.068-0.82c-0.277-0.012-0.593-0.011-0.909-0.011c-0.316,0-0.83,0.119-1.265,0.594c-0.435,0.475-1.661,1.622-1.661,3.956c0,2.334,1.7,4.59,1.937,4.906c0.237,0.316,3.282,5.259,8.104,7.161c4.007,1.58,4.823,1.266,5.693,1.187c0.87-0.079,2.807-1.147,3.202-2.255c0.395-1.108,0.395-2.057,0.277-2.255c-0.119-0.198-0.435-0.316-0.909-0.554s-2.807-1.385-3.242-1.543c-0.435-0.158-0.751-0.237-1.068,0.238c-0.316,0.474-1.225,1.543-1.502,1.859c-0.277,0.317-0.554,0.357-1.028,0.119c-0.474-0.238-2.002-0.738-3.815-2.354c-1.41-1.257-2.362-2.81-2.639-3.285c-0.277-0.474-0.03-0.731,0.208-0.968c0.213-0.213,0.474-0.554,0.712-0.831c0.237-0.277,0.316-0.475,0.474-0.791c0.158-0.317,0.079-0.594-0.04-0.831C20.612,19.329,19.69,16.983,19.268,16.045z" clip-rule="evenodd"></path>
              </svg>
            `;

          infoHTML += `
              <span id="info-telefono" class="info-telefono" style="cursor:pointer; user-select:none;">
                ${whatsappIcon}${this.empresa.telefono}
              </span>
            `;
        }

        if (!infoHTML) {
          infoHTML =
            '<span class="info-vacia">Información no disponible</span>';
        }

        this.infoExtra.innerHTML = infoHTML;
        this.botonTelefono();
      }
    } catch (error) {
      console.error("Error al cargar el logo y datos de la empresa:", error);
      if (this.tituloPagina) this.tituloPagina.textContent = "Carta";
      if (this.infoExtra)
        this.infoExtra.innerHTML =
          '<span class="info-error">Error al cargar datos</span>';
    }
  }

  botonTelefono() {
    const telefono = document.getElementById("info-telefono");
    if (!telefono) return;

    telefono.classList.add("copiable");
    telefono.removeEventListener("click", this.onClickTelefono);
    telefono.addEventListener("click", this.onClickTelefono);
  }

  normalizarTexto(texto) {
    return texto
      .normalize("NFD") // Descompone caracteres con tildes
      .replace(/[\u0300-\u036f]/g, "") // Elimina marcas diacríticas (tildes)
      .toLowerCase(); // Convierte a minúsculas
  }

  cambiarHeaderPorRubro(nombreRubro, logoRubro) {
    // Guardar estado original si no existe
    if (!this.headerOriginal) {
      this.headerOriginal = {
        titulo: this.tituloPagina.textContent,
        logo: this.imagenHeader.src,
      };
    }
    this.infoExtra.classList.add("hidden");

    // Cambiar título
    this.tituloPagina.textContent = nombreRubro;

    // Cambiar logo (con fallback)
    if (logoRubro && logoRubro.trim() !== "") {
      this.imagenHeader.src = logoRubro;
      this.imagenHeader.style.transition =
        "height 0.3s ease, transform 0.3s ease, opacity 0.8s ease";
      this.imagenHeader.style.opacity = "0";
      this.imagenHeader.onload = () => {
        this.imagenHeader.style.opacity = "1";
      };
    }
  }

  articuloSeleccionado(articulo, elementoOrigen = null) {
    const articuloId = articulo.id;
    const index = this.listaArticulosSeleccionados.findIndex(
      (id) => String(id) === String(articuloId),
    );
    const elementoOriginal = this.todosLosArticulos.find(
      (e) => e.dataset.articuloId == articuloId,
    );

    const elemento = elementoOrigen || elementoOriginal;
    if (!elemento) return;

    const articuloCarrito = index !== -1
      ? this.carrito.mostrarArticulos().find(
          (item) => String(item.id) === String(articuloId),
        )
      : null;
    if (Array.isArray(articulo.variantes) && articulo.variantes.length > 0) {
      this.mostrarModalVariantes(articulo, elemento, {
        mostrarExtras: this.conocerEsMesero(),
        articuloCarrito,
        onGuardar: () => this.modalCarrito?.renderCarrito(),
      });
      return;
    }

    this.mostrarModalArticulo(articulo, elemento, articuloCarrito);
  }

  actualizarContadorCarrito() {
    this.cantidadArticulosCarrito.textContent =
      this.listaArticulosSeleccionados.length;
    this.botonCarrito.classList.toggle(
      "hidden",
      this.listaArticulosSeleccionados.length === 0,
    );
  }

  crearBotonQuitarArticulo(articulo, cerrarModal, despuesDeQuitar) {
    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.className = "boton-quitar-articulo";
    quitar.setAttribute("aria-label", `Quitar ${articulo.nombre} del carrito`);
    quitar.title = "Quitar del carrito";
    quitar.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M6 7H5v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7H6zm10.618-3L15 2H9L7.382 4H3v2h18V4z"></path>
      </svg>
    `;
    quitar.addEventListener("click", () => {
      this.carrito.eliminarArticulo(articulo.id);
      this.removerSeleccionVisual(articulo.id);
      cerrarModal();
      despuesDeQuitar?.();
    });
    return quitar;
  }

  mostrarModalArticulo(articulo, elementoArticulo, articuloCarrito = null) {
    document.getElementById("modal-seleccion-articulo")?.remove();

    const modal = document.createElement("div");
    modal.id = "modal-seleccion-articulo";
    modal.className = "modal modal-variantes";
    const scrollYAlAbrir = window.scrollY;
    const estilosBodyAlAbrir = {
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
    };
    const overflowHtmlAlAbrir = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollYAlAbrir}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";

    const panel = document.createElement("section");
    panel.className = "panel-variantes";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "titulo-modal-articulo");

    const contenido = document.createElement("div");
    contenido.className = "contenido-modal-variantes";
    const encabezado = document.createElement("div");
    encabezado.className = "encabezado-articulo-variantes";
    const titulo = document.createElement("h2");
    titulo.id = "titulo-modal-articulo";
    titulo.textContent = articulo.nombre;
    encabezado.appendChild(titulo);

    const cantidadWrap = document.createElement("div");
    cantidadWrap.className = "cantidad-articulo-variantes";
    const stepper = document.createElement("div");
    stepper.className = "stepper-cantidad";
    const bajar = document.createElement("button");
    bajar.type = "button";
    bajar.className = "btn-cant menos";
    bajar.textContent = "−";
    const cantidad = document.createElement("input");
    cantidad.className = "cantidad cantidad-articulo-input";
    cantidad.type = "number";
    cantidad.min = "0";
    cantidad.max = "15";
    cantidad.step = "1";
    cantidad.value = String(articuloCarrito?.cantidad ?? 1);
    cantidad.setAttribute("aria-label", "Cantidad del artículo");
    const subir = document.createElement("button");
    subir.type = "button";
    subir.className = "btn-cant mas";
    subir.textContent = "+";
    stepper.append(bajar, cantidad, subir);
    cantidadWrap.appendChild(stepper);
    contenido.appendChild(encabezado);

    if (articulo.descripcion) {
      const descripcion = document.createElement("p");
      descripcion.className = "descripcion-modal-variantes";
      descripcion.textContent = articulo.descripcion;
      contenido.appendChild(descripcion);
    }
    contenido.appendChild(cantidadWrap);

    const observaciones = [];
    const observacionesWrap = document.createElement("div");
    observacionesWrap.className = "observaciones-modal-articulo";
    for (let i = 0; i < 3; i += 1) {
      const observacion = document.createElement("textarea");
      observacion.className = "observacion-modal-articulo";
      observacion.maxLength = 50;
      observacion.rows = 3;
      observacion.placeholder = i === 0 ? "Observaciones del platillo" : "Más observaciones";
      observacion.value = articuloCarrito?.observaciones?.[i] || "";
      if (
        i > 0 &&
        String(articuloCarrito?.observaciones?.[i - 1] || "").length <= 35
      ) {
        observacion.classList.add("hidden");
      }
      observaciones.push(observacion);
      observacionesWrap.appendChild(observacion);
      observacion.addEventListener("input", () => {
        if (i < 2 && observacion.value.length > 35) {
          observaciones[i + 1].classList.remove("hidden");
        } else if (i < 2 && observacion.value.length <= 35) {
          for (let siguiente = i + 1; siguiente < 3; siguiente += 1) {
            observaciones[siguiente].value = "";
            observaciones[siguiente].classList.add("hidden");
          }
        }
      });
    }
    contenido.appendChild(observacionesWrap);

    const acciones = document.createElement("div");
    acciones.className = "acciones-modal-variantes";
    const cancelar = document.createElement("button");
    cancelar.type = "button";
    cancelar.className = "boton-cancelar-variantes";
    cancelar.textContent = "Cancelar";
    const agregar = document.createElement("button");
    agregar.type = "button";
    agregar.className = "boton-agregar-variantes";
    agregar.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="9" cy="21" r="1"></circle>
        <circle cx="20" cy="21" r="1"></circle>
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
      </svg>
      <span>Aceptar</span>
    `;
    acciones.append(cancelar, agregar);
    contenido.appendChild(acciones);
    panel.appendChild(contenido);
    modal.appendChild(panel);
    document.body.appendChild(modal);

    const cerrarModal = () => {
      if (!modal.isConnected) return;
      modal.remove();
      document.documentElement.style.overflow = overflowHtmlAlAbrir;
      document.body.style.position = estilosBodyAlAbrir.position;
      document.body.style.top = estilosBodyAlAbrir.top;
      document.body.style.width = estilosBodyAlAbrir.width;
      document.body.style.overflow = estilosBodyAlAbrir.overflow;
      window.scrollTo(0, scrollYAlAbrir);
    };
    if (articuloCarrito) {
      encabezado.insertBefore(
        this.crearBotonQuitarArticulo(
          articulo,
          cerrarModal,
          () => this.modalCarrito?.renderCarrito(),
        ),
        titulo,
      );
    }
    cancelar.addEventListener("click", cerrarModal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) cerrarModal();
    });
    modal.addEventListener("keydown", (event) => {
      if (event.key === "Escape") cerrarModal();
    });
    modal.tabIndex = -1;
    modal.focus();

    const normalizarCantidad = () => {
      const valor = Number.parseInt(cantidad.value, 10);
      const normalizada = Number.isFinite(valor)
        ? Math.min(15, Math.max(0, valor))
        : 0;
      cantidad.value = String(normalizada);
      bajar.disabled = normalizada <= 0;
      subir.disabled = normalizada >= 15;
    };
    cantidad.addEventListener("input", normalizarCantidad);
    cantidad.addEventListener("change", normalizarCantidad);
    bajar.addEventListener("click", () => {
      cantidad.value = String(Number(cantidad.value) - 1);
      normalizarCantidad();
    });
    subir.addEventListener("click", () => {
      cantidad.value = String(Number(cantidad.value) + 1);
      normalizarCantidad();
    });
    normalizarCantidad();

    agregar.addEventListener("click", () => {
      const cantidadFinal = Number(cantidad.value);
      if (articuloCarrito) {
        if (cantidadFinal === 0) {
          this.carrito.eliminarArticulo(articulo.id);
          this.listaArticulosSeleccionados = this.listaArticulosSeleccionados.filter(
            (id) => String(id) !== String(articulo.id),
          );
          this.actualizarSeleccionVisual(articulo.id, false);
        } else {
          articuloCarrito.cantidad = cantidadFinal;
          articuloCarrito.observaciones = observaciones.map(
            (observacion) => observacion.value,
          );
        }
      } else if (cantidadFinal > 0) {
        this.carrito.agregarArticulo(
          articulo,
          this.precioActual,
          cantidadFinal,
          [],
          observaciones.map((observacion) => observacion.value),
        );
        this.listaArticulosSeleccionados.push(articulo.id);
        this.actualizarSeleccionVisual(articulo.id, true);
      }
      this.actualizarContadorCarrito();
      cerrarModal();
      if (articuloCarrito) this.modalCarrito?.renderCarrito();
    });
  }

  mostrarModalVariantes(articulo, elementoArticulo, opciones = {}) {
    document.getElementById("modal-seleccion-variantes")?.remove();

    const modal = document.createElement("div");
    modal.id = "modal-seleccion-variantes";
    modal.className = "modal modal-variantes";
    const scrollYAlAbrir = window.scrollY;
    const estilosBodyAlAbrir = {
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      overflow: document.body.style.overflow,
    };
    const overflowHtmlAlAbrir = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollYAlAbrir}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";

    const panel = document.createElement("section");
    panel.className = "panel-variantes";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "titulo-modal-variantes");

    const contenido = document.createElement("div");
    contenido.className = "contenido-modal-variantes";

    const titulo = document.createElement("h2");
    titulo.id = "titulo-modal-variantes";
    titulo.textContent = articulo.nombre;
    const encabezadoArticulo = document.createElement("div");
    encabezadoArticulo.className = "encabezado-articulo-variantes";
    encabezadoArticulo.appendChild(titulo);
    contenido.appendChild(encabezadoArticulo);

    const observacionesGuardadas =
      opciones.articuloCarrito?.observaciones || ["", "", ""];
    const entradasObservacion = [];
    const observacionesWrap = document.createElement("div");
    observacionesWrap.className = "observaciones-modal-articulo";
    for (let i = 0; i < 3; i += 1) {
      const observacion = document.createElement("textarea");
      observacion.className = "observacion-modal-articulo";
      observacion.maxLength = 50;
      observacion.rows = 3;
      observacion.placeholder =
        i === 0 ? "Observaciones del platillo" : "Más observaciones";
      observacion.value = observacionesGuardadas[i] || "";
      if (
        i > 0 &&
        String(observacionesGuardadas[i - 1] || "").length <= 35
      ) {
        observacion.classList.add("hidden");
      }
      entradasObservacion.push(observacion);
      observacionesWrap.appendChild(observacion);
      observacion.addEventListener("input", () => {
        if (i < 2 && observacion.value.length > 35) {
          entradasObservacion[i + 1].classList.remove("hidden");
        } else if (i < 2 && observacion.value.length <= 35) {
          for (let siguiente = i + 1; siguiente < 3; siguiente += 1) {
            entradasObservacion[siguiente].value = "";
            entradasObservacion[siguiente].classList.add("hidden");
          }
        }
      });
    }
    contenido.appendChild(observacionesWrap);

    const esImagen = (url) =>
      /\.(png|jpe?g|gif|webp)(?:[?#].*)?$/i.test(url || "");
    const logoDisponible =
      esImagen(articulo.logo_url) &&
      !/(?:^|\/)Vacio\.png(?:[?#].*)?$/i.test(articulo.logo_url);
    const rutaImagen = logoDisponible
      ? articulo.logo_url
      : esImagen(articulo.video_url)
        ? articulo.video_url
        : "";
    const mediaUrl =
      rutaImagen && !/^(?:https?:|data:)/i.test(rutaImagen)
        ? `/${rutaImagen.replace(/^\/+/, "")}`
        : rutaImagen;
    if (mediaUrl) {
      const imagen = document.createElement("img");
      imagen.className = "imagen-modal-variantes";
      imagen.src = mediaUrl;
      imagen.alt = articulo.nombre;
      contenido.appendChild(imagen);
    }

    if (articulo.descripcion) {
      const descripcion = document.createElement("p");
      descripcion.className = "descripcion-modal-variantes";
      descripcion.textContent = articulo.descripcion;
      contenido.appendChild(descripcion);
    }

    const cantidadWrap = document.createElement("div");
    cantidadWrap.className = "cantidad-articulo-variantes";
    const controlCantidadArticulo = document.createElement("div");
    controlCantidadArticulo.className = "stepper-cantidad";
    const bajarCantidadArticulo = document.createElement("button");
    bajarCantidadArticulo.type = "button";
    bajarCantidadArticulo.className = "btn-cant menos";
    bajarCantidadArticulo.textContent = "−";
    const cantidadArticulo = document.createElement("input");
    cantidadArticulo.className = "cantidad cantidad-articulo-input";
    cantidadArticulo.type = "number";
    cantidadArticulo.min = "0";
    cantidadArticulo.max = "15";
    cantidadArticulo.step = "1";
    cantidadArticulo.value = String(opciones.articuloCarrito?.cantidad || 1);
    cantidadArticulo.setAttribute("aria-label", "Cantidad del artículo");
    const subirCantidadArticulo = document.createElement("button");
    subirCantidadArticulo.type = "button";
    subirCantidadArticulo.className = "btn-cant mas";
    subirCantidadArticulo.textContent = "+";
    controlCantidadArticulo.append(
      bajarCantidadArticulo,
      cantidadArticulo,
      subirCantidadArticulo,
    );
    cantidadWrap.appendChild(controlCantidadArticulo);
    contenido.appendChild(cantidadWrap);

    const mostrarExtras =
      opciones.mostrarExtras ?? this.conocerEsMesero();
    const variantes = articulo.variantes
      .map((variante) => ({
        ...variante,
        independiente:
          variante.independiente === true ||
          Number(variante.independiente) === 1,
        no_procesa:
          variante.no_procesa === true || Number(variante.no_procesa) === 1,
      }))
      .filter((variante) => mostrarExtras || !variante.independiente);
    const variantesGuardadas = opciones.articuloCarrito?.variantes || [];
    const fijas = variantes.filter((variante) => !variante.independiente);
    const independientes = variantes.filter(
      (variante) => variante.independiente,
    );
    const entradasCantidad = [];

    const crearGrupo = (nombre, lista, independiente) => {
      if (!lista.length) return;
      const grupo = document.createElement("section");
      grupo.className = independiente
        ? "grupo-variantes grupo-variantes-independientes"
        : "grupo-variantes grupo-variantes-fijas";
      const encabezado = document.createElement("h3");
      encabezado.textContent = nombre;
      grupo.appendChild(encabezado);

      lista.forEach((variante) => {
        const fila = document.createElement("div");
        fila.className = "fila-variante";
        if (variante.no_procesa) fila.classList.add("no-procesado");

        const nombreVariante = document.createElement("span");
        nombreVariante.className = "nombre-variante";
        nombreVariante.textContent = variante.nombre;
        fila.appendChild(nombreVariante);

        const stepper = document.createElement("div");
        stepper.className = "stepper-cantidad";
        const bajar = document.createElement("button");
        bajar.type = "button";
        bajar.className = "btn-cant menos";
        bajar.textContent = "−";
        const cantidad = document.createElement("input");
        cantidad.className = "cantidad cantidad-variante";
        cantidad.type = "number";
        cantidad.min = "0";
        cantidad.max = "15";
        cantidad.step = "1";
        const varianteGuardada = variantesGuardadas.find(
          (guardada) =>
            (guardada.id != null &&
              String(guardada.id) === String(variante.id)) ||
            guardada.nombre === variante.nombre,
        );
        cantidad.value = String(varianteGuardada?.cantidad || 0);
        cantidad.disabled = variante.no_procesa;
        cantidad.setAttribute(
          "aria-label",
          `Cantidad de ${variante.nombre}`,
        );
        const subir = document.createElement("button");
        subir.type = "button";
        subir.className = "btn-cant mas";
        subir.textContent = "+";
        bajar.disabled = variante.no_procesa;
        subir.disabled = variante.no_procesa;
        stepper.append(bajar, cantidad, subir);
        fila.appendChild(stepper);
        entradasCantidad.push({
          variante,
          cantidad,
          independiente,
          bajar,
          subir,
        });
        grupo.appendChild(fila);
      });
      contenido.appendChild(grupo);
    };

    crearGrupo("Variantes", fijas, false);
    if (mostrarExtras) crearGrupo("Extras", independientes, true);

    const acciones = document.createElement("div");
    acciones.className = "acciones-modal-variantes";
    const cancelar = document.createElement("button");
    cancelar.type = "button";
    cancelar.className = "boton-cancelar-variantes";
    cancelar.textContent = "Cancelar";
    const agregar = document.createElement("button");
    agregar.type = "button";
    agregar.className = "boton-agregar-variantes";
    agregar.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="9" cy="21" r="1"></circle>
        <circle cx="20" cy="21" r="1"></circle>
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
      </svg>
      <span>Aceptar</span>
    `;
    acciones.append(cancelar, agregar);
    contenido.appendChild(acciones);

    panel.appendChild(contenido);
    modal.appendChild(panel);
    document.body.appendChild(modal);

    const cerrarModal = () => {
      if (!modal.isConnected) return;
      modal.remove();
      document.documentElement.style.overflow = overflowHtmlAlAbrir;
      document.body.style.position = estilosBodyAlAbrir.position;
      document.body.style.top = estilosBodyAlAbrir.top;
      document.body.style.width = estilosBodyAlAbrir.width;
      document.body.style.overflow = estilosBodyAlAbrir.overflow;
      window.scrollTo(0, scrollYAlAbrir);
    };
    if (opciones.articuloCarrito) {
      encabezadoArticulo.insertBefore(
        this.crearBotonQuitarArticulo(
          articulo,
          cerrarModal,
          opciones.onGuardar,
        ),
        titulo,
      );
    }
    cancelar.addEventListener("click", cerrarModal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) cerrarModal();
    });
    const escape = (event) => {
      if (event.key === "Escape" && modal.isConnected) cerrarModal();
    };
    modal.addEventListener("keydown", escape);
    modal.tabIndex = -1;
    modal.focus();

    const normalizarCantidad = (input, minimo, maximo) => {
      const parsed = Number.parseInt(input.value, 10);
      const cantidad = Number.isFinite(parsed)
        ? Math.min(maximo, Math.max(minimo, parsed))
        : minimo;
      input.value = String(cantidad);
      return cantidad;
    };

    const validar = () => {
      const cantidadProducto = normalizarCantidad(
        cantidadArticulo,
        0,
        15,
      );
      let totalFijas = 0;
      entradasCantidad.forEach((entrada) => {
        const { variante, cantidad, independiente, bajar, subir } = entrada;
        if (variante.no_procesa) {
          cantidad.value = "0";
          cantidad.max = "0";
          bajar.disabled = true;
          subir.disabled = true;
          return;
        }

        const otrasFijas = independiente
          ? 0
          : entradasCantidad.reduce((total, otra) => {
              if (
                otra === entrada ||
                otra.independiente ||
                otra.variante.no_procesa
              ) {
                return total;
              }
              return total + (Number.parseInt(otra.cantidad.value, 10) || 0);
            }, 0);
        const maximo = independiente
          ? 15
          : Math.max(0, cantidadProducto - otrasFijas);
        cantidad.max = String(maximo);
        const valor = normalizarCantidad(cantidad, 0, maximo);
        bajar.disabled = valor <= 0;
        subir.disabled = valor >= maximo;
        if (!independiente) totalFijas += valor;
      });

      const hayFijasDisponibles = fijas.some(
        (variante) => !variante.no_procesa,
      );
      const valido =
        cantidadProducto === 0 ||
        !hayFijasDisponibles ||
        totalFijas === cantidadProducto;
      agregar.disabled = !valido;
      bajarCantidadArticulo.disabled = cantidadProducto <= 0;
      subirCantidadArticulo.disabled = cantidadProducto >= 15;
      return valido;
    };

    cantidadArticulo.addEventListener("input", validar);
    cantidadArticulo.addEventListener("change", validar);
    bajarCantidadArticulo.addEventListener("click", () => {
      cantidadArticulo.value = String(Number(cantidadArticulo.value) - 1);
      validar();
    });
    subirCantidadArticulo.addEventListener("click", () => {
      cantidadArticulo.value = String(Number(cantidadArticulo.value) + 1);
      validar();
    });
    entradasCantidad.forEach(({ cantidad, bajar, subir }) => {
      cantidad.addEventListener("input", validar);
      cantidad.addEventListener("change", validar);
      bajar.addEventListener("click", () => {
        cantidad.value = String(Number(cantidad.value) - 1);
        validar();
      });
      subir.addEventListener("click", () => {
        cantidad.value = String(Number(cantidad.value) + 1);
        validar();
      });
    });
    validar();

    agregar.addEventListener("click", () => {
      if (!validar()) return;
      const cantidadProducto = Number(cantidadArticulo.value);
      const seleccionadas = entradasCantidad
        .filter(
          ({ variante, cantidad }) =>
            !variante.no_procesa && Number(cantidad.value) > 0,
        )
        .map(({ variante, cantidad, independiente }) => ({
          id: variante.id,
          nombre: variante.nombre,
          independiente,
          cantidad: Number(cantidad.value),
        }));

      if (opciones.articuloCarrito) {
        if (cantidadProducto === 0) {
          this.carrito.eliminarArticulo(articulo.id);
          this.listaArticulosSeleccionados = this.listaArticulosSeleccionados.filter(
            (id) => String(id) !== String(articulo.id),
          );
          this.actualizarSeleccionVisual(articulo.id, false);
          this.actualizarContadorCarrito();
        } else {
          opciones.articuloCarrito.cantidad = cantidadProducto;
          opciones.articuloCarrito.variantes = seleccionadas;
          opciones.articuloCarrito.observaciones = entradasObservacion.map(
            (observacion) => observacion.value,
          );
        }
      } else {
        if (cantidadProducto > 0) {
          this.carrito.agregarArticulo(
            articulo,
            this.precioActual,
            cantidadProducto,
            seleccionadas,
            entradasObservacion.map((observacion) => observacion.value),
          );
          this.listaArticulosSeleccionados.push(articulo.id);
          this.actualizarSeleccionVisual(articulo.id, true);
          this.actualizarContadorCarrito();
        }
      }
      cerrarModal();
      opciones.onGuardar?.();
    });
  }

  editarVariantesDesdeCarrito(articuloCarrito) {
    const elemento = this.todosLosArticulos.find(
      (articulo) =>
        String(articulo.dataset.articuloId) === String(articuloCarrito.id),
    );
    if (!elemento) return false;

    const articulo = this.articuloDesdeElemento(elemento);
    if (!articulo.variantes.length) return false;

    this.mostrarModalVariantes(articulo, elemento, {
      articuloCarrito,
      mostrarExtras: this.conocerEsMesero(),
      onGuardar: () => this.modalCarrito?.renderCarrito(),
    });
    return true;
  }

  articuloSeleccionadoPorId(idArticulo) {
    const articulo = this.todosLosArticulos.find(
      (a) => a.dataset.articuloId == idArticulo,
    );
    if (!articulo) return;
    this.articuloSeleccionado(this.articuloDesdeElemento(articulo));
  }

  abrirModalCarrito() {
    this.modalCarrito = new ModalCarrito(
      this.carrito,
      this.empresa,
      (idEliminado) => {
        this.removerSeleccionVisual(idEliminado);
      },
      () => {
        this.carrito.vaciarCarrito();
        this.listaArticulosSeleccionados = [];
        this.borrarSeleccion();
        this.cantidadArticulosCarrito.textContent = 0;
        this.botonCarrito.classList.add("hidden");
      },
      this.conocerEsMesero(),
      this.horarios,
      this.empresa.tieneCarrito,
      this.esDelivery,
      (articulo) => this.editarVariantesDesdeCarrito(articulo),
    );
    this.listaCentral.classList.add("hidden");
    this.modalCarrito.abrirModalCarrito();
  }

  borrarSeleccion() {
    this.todosLosArticulos.forEach((articulo) => {
      articulo.classList.remove("seleccionado");
      articulo.classList.remove("pulse");
    });
    this.volverAtras();
    this.barraBusqueda.value = "";
  }

  removerSeleccionVisual(idArticulo) {
    this.listaArticulosSeleccionados = this.listaArticulosSeleccionados.filter(
      (id) => String(id) !== String(idArticulo),
    );

    this.clonesSeleccionados = this.clonesSeleccionados.filter(
      (clon) => String(clon.dataset.articuloId) !== String(idArticulo),
    );
    this.actualizarSeleccionVisual(idArticulo, false);

    // actualizar contador del carrito
    this.cantidadArticulosCarrito.textContent =
      this.listaArticulosSeleccionados.length;
    // ocultar botón si no quedan artículos
    if (this.listaArticulosSeleccionados.length === 0) {
      this.botonCarrito.classList.add("hidden");
    }
  }

  /* Aplica colores alternados a los artículos visibles */
  aplicarColoresAlternados(lista) {
    let articulos = [];

    if (Array.isArray(lista)) {
      // Si es un array de elementos ya obtenidos
      articulos = lista;
    } else if (lista instanceof HTMLElement) {
      // Si es un contenedor del DOM
      articulos = Array.from(lista.querySelectorAll(".articulo"));
    } else {
      console.warn("aplicarColoresAlternados: argumento no válido", lista);
      return;
    }

    articulos.forEach((a, i) => {
      a.classList.toggle("fondo-par", i % 2 === 0);
      a.classList.toggle("fondo-impar", i % 2 === 1);
    });
  }

  eventClickVolver() {
    if (this.enVistaRubro && window.history.state?.vistaCarta === "rubro") {
      window.history.back();
      return;
    }

    this.restaurarVistaOriginal();
    this.barraBusqueda.value = "";
    this.volverAtras();
  }

  registrarNavegacionRubro(idRubro) {
    if (window.history.state?.vistaCarta === "rubro") {
      window.history.replaceState(
        { vistaCarta: "rubro", idRubro },
        "",
        window.location.href,
      );
    } else {
      window.history.pushState(
        { vistaCarta: "rubro", idRubro },
        "",
        window.location.href,
      );
    }

    this.enVistaRubro = true;
  }

  eventPopState() {
    if (!this.enVistaRubro) return;

    this.restaurarVistaOriginal();
    this.barraBusqueda.value = "";
    this.volverAtras();
  }

  // Devuelve segmentos en "timeline semanal"
  // Ej: Lunes 19:00-02:00 => [{start:1140, end:1560}]
  toSegments(diaIndex, apertura, cierre) {
    const startMin = diaIndex * this.MINUTOS_DIA + this.timeToMinutes(apertura);
    let endMin = diaIndex * this.MINUTOS_DIA + this.timeToMinutes(cierre);

    // Si cierre <= apertura => cruza medianoche
    if (this.timeToMinutes(cierre) <= this.timeToMinutes(apertura)) {
      endMin += this.MINUTOS_DIA;
    }

    return [{ start: startMin, end: endMin }];
  }

  // Detecta si dos rangos se pisan
  overlap(a, b) {
    return a.start < b.end && b.start < a.end;
  }

  formatearFechaCompleta(fechaISO) {
    if (!fechaISO) return null;
    const fecha = String(fechaISO).trim();
    const partesNumericas = fecha.match(/\d+/g) || [];

    if (partesNumericas.length === 3) {
      const [a, b, c] = partesNumericas;
      let dd = "";
      let mm = "";
      let yyyy = "";

      if (a.length === 4) {
        yyyy = a;
        mm = b;
        dd = c;
      } else {
        dd = a;
        mm = b;
        yyyy = c;
      }

      const ddNorm = String(parseInt(dd, 10)).padStart(2, "0");
      const mmNorm = String(parseInt(mm, 10)).padStart(2, "0");
      const yyyyNorm = String(parseInt(yyyy, 10)).padStart(4, "0");
      if (!this.esFechaCompletaValida(ddNorm, mmNorm, yyyyNorm)) return null;
      return `${ddNorm}/${mmNorm}/${yyyyNorm}`;
    }

    if (/^\d{8}$/.test(fecha)) {
      const dd = fecha.slice(0, 2);
      const mm = fecha.slice(2, 4);
      const yyyy = fecha.slice(4, 8);
      if (!this.esFechaCompletaValida(dd, mm, yyyy)) return null;
      return `${dd}/${mm}/${yyyy}`;
    }

    return null;
  }

  esFechaCompletaValida(dia, mes, anio) {
    const dd = Number(dia);
    const mm = Number(mes);
    const yyyy = Number(anio);
    if (
      !Number.isInteger(dd) ||
      !Number.isInteger(mm) ||
      !Number.isInteger(yyyy)
    )
      return false;
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;
    if (yyyy < 1000 || yyyy > 9999) return false;

    const fecha = new Date(yyyy, mm - 1, dd);
    return (
      fecha.getFullYear() === yyyy &&
      fecha.getMonth() + 1 === mm &&
      fecha.getDate() === dd
    );
  }

  async calcularPrecioActual() {
    if (
      this.empresa.precio_espectaculo === 1 &&
      this.empresa.precio_delivery === 1
    ) {
      return 1;
    }

    const now = new Date();
    // Día de la semana (0-6)
    const diaIndex = now.getDay();

    // Fecha en formato dd/mm/yyyy
    const fechaActual = this.formatearFechaCompleta(
      now.toISOString().slice(0, 10),
    );

    // Hora en HH:mm
    const horaActual = now.toTimeString().slice(0, 5);

    const ahoraMin =
      diaIndex * this.MINUTOS_DIA + this.timeToMinutes(horaActual);

    const semana = 7 * this.MINUTOS_DIA;
    const ahoraSeg = { start: ahoraMin, end: ahoraMin + 1 };

    // =========================
    // 1. CANCELADAS
    // =========================
    for (const e of this.espectaculos.excepciones) {
      if (e.fecha === fechaActual && e.cancelada) {
        return 1;
      }
    }

    // =========================
    // 2. HABILITADAS
    // =========================
    for (const e of this.espectaculos.excepciones) {
      if (e.cancelada) continue;
      const fechaAyer = this.obtenerFechaAnterior(fechaActual);

      if (e.fecha === fechaActual || e.fecha === fechaAyer) {
        const diaIndexExcepcion = this.dateToDayIndex(e.fecha);

        for (const r of e.rangos) {
          const segs = this.toSegments(
            diaIndexExcepcion,
            r.horaInicio,
            r.horaFin,
          );

          for (const seg of segs) {
            if (this.overlap(ahoraSeg, seg)) {
              return this.empresa.precio_espectaculo;
            }

            const segPlus = {
              start: seg.start + semana,
              end: seg.end + semana,
            };

            if (this.overlap(ahoraSeg, segPlus)) {
              return this.empresa.precio_espectaculo;
            }
          }
        }
      }
    }

    // =========================
    // 3. HORARIO BASE
    // =========================
    for (const h of this.espectaculos.espectaculo) {
      for (const r of h.rangos) {
        const segs = this.toSegments(h.diaIndex, r.horaInicio, r.horaFin);

        for (const seg of segs) {
          if (this.overlap(ahoraSeg, seg)) {
            return this.empresa.precio_espectaculo;
          }

          const segPlus = {
            start: seg.start + semana,
            end: seg.end + semana,
          };

          if (this.overlap(ahoraSeg, segPlus)) {
            return this.empresa.precio_espectaculo;
          }
        }
      }
    }
    return 1;
  }

  dateToDayIndex(fecha) {
    const [d, m, y] = fecha.split("/").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCDay(); // 0 domingo - 6 sábado
  }

  obtenerFechaAnterior(fecha) {
    const [d, m, y] = fecha.split("/").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));

    date.setUTCDate(date.getUTCDate() - 1);

    const dia = String(date.getUTCDate()).padStart(2, "0");
    const mes = String(date.getUTCMonth() + 1).padStart(2, "0");
    const anio = date.getUTCFullYear();

    return `${dia}/${mes}/${anio}`;
  }

  timeToMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  }

  eventClickTelefono() {
    navigator.clipboard.writeText(this.empresa.telefono).then(() => {
      const numero = this.empresa.telefono.replace(/[^0-9]/g, "");
      const esMovil = /Android|iPhone/i.test(navigator.userAgent);
      const url = esMovil
        ? `https://wa.me/${numero}`
        : `https://web.whatsapp.com/send?phone=${numero}`;
      window.open(url, "_blank");
    });
  }

  async modalIniciarSesionMesero() {
    // Evitar duplicados
    this.listaCentral.classList.add("hidden");
    if (document.getElementById("modal-mesero")) return;

    const modal = document.createElement("div");
    modal.id = "modal-mesero";
    modal.classList.add("modal");

    modal.innerHTML = `
      <div class="login-container">
        
        <h2 id="titulo-modal-mesero">Iniciar sesión Mesero</h2>

        <form id="login-form">
          
          <div class="form-group-login">
            <label for="nombre-mesero">Usuario:</label>
            <input type="text" id="nombre-mesero" name="nombre">
          </div>
          
          <div class="form-group-login">
            <label for="contrasena-mesero">Contraseña:</label>
            <div class="password-container">
              <input type="password" id="contrasena-mesero" name="contrasena">
              
              <button type="button" id="togglePasswordMesero" class="toggle-password">
                👁
              </button>
            </div>
          </div>

          <button type="submit" class="submit-button-login">Acceder</button>
        </form>

        <p id="mensaje-error-mesero" class="error-message hidden"></p>
      </div>
    `;

    document.body.appendChild(modal);

    // Toggle contraseña
    const toggle = document.getElementById("togglePasswordMesero");
    const passwordInput = document.getElementById("contrasena-mesero");
    const error = document.getElementById("mensaje-error-mesero");

    toggle.addEventListener("click", () => {
      const type = passwordInput.type === "password" ? "text" : "password";
      passwordInput.type = type;
    });

    document
      .getElementById("login-form")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        error.classList.add("hidden");

        const nombre = document.getElementById("nombre-mesero").value;
        const contrasena = document.getElementById("contrasena-mesero").value;

        try {
          const response = await this.gestor.iniciarSesionMesero(
            this.empresa.id,
            nombre,
            contrasena,
          );

          if (response) {
            document.body.removeChild(modal);
            this.listaCentral.classList.remove("hidden");
            sessionStorage.setItem(`mesero_auth_${this.conocerSlug(2)}`, "ok");
            return;
          }

          if (response === false) {
            error.textContent = "Credenciales incorrectas";
            error.classList.remove("hidden");
          }
        } catch (err) {
          error.textContent = err.message;
          error.classList.remove("hidden");
        }
      });
  }

  async observarPrecioActual() {
    let precio = await this.calcularPrecioActual();

    setInterval(async () => {
      if (this.conocerEsMesero() || !this.esDelivery) {
        this.precioActual = await this.calcularPrecioActual();

        if (this.precioActual !== precio) {
          location.reload();
        }
      } else {
        this.precioActual = this.empresa.precio_delivery;
      }
    }, 2000);
  }

  modalConfirmacion(texto, callbackConfirmar) {
    const modal = document.createElement("div");

    modal.classList.add("modal");

    modal.innerHTML = `
      <div class="modal-box">
        <p>${texto}</p>

        <div class="modal-actions">
          <button id="cancelar" class="boton-modal">Cancelar</button>
          <button id="confirmar" class="boton-modal">Confirmar</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#confirmar").addEventListener("click", () => {
      callbackConfirmar();
      modal.remove();
    });

    modal.querySelector("#cancelar").addEventListener("click", () => {
      modal.remove();
    });
  }

  llamarMesero(numeroMesa) {
    this.iniciarCooldown("mesero", this.botonLlamarMesero);
    const mensaje = `¡Hola! Solicito llamar al mesero para la mesa: ${numeroMesa}`;

    const url = `https://wa.me/${this.empresa.telefono}?text=${encodeURIComponent(mensaje)}`;

    window.open(url, "_blank");
  }

  modalNumeroMesa(tipo, texto) {
    const modal = document.createElement("div");

    modal.classList.add("modal");

    modal.innerHTML = `
      <div class="modal-box">
        <h3 class="texto-modal-mesa">${texto}</h3>

        <input 
          type="number"
          id="numero-mesa"
          class="input"
          min="0"
          max="500"
          placeholder="Número de mesa"
        />

        <div class="modal-actions">
          <button id="cancelar" class="boton-modal">Cancelar</button>
          <button id="confirmar" class="boton-modal">Confirmar</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#confirmar").addEventListener("click", () => {
      const numeroMesa = modal.querySelector("#numero-mesa").value;

      if (!numeroMesa) {
        alert("Ingresá un número de mesa");
        return;
      }

      if (tipo === "mesero") {
        this.llamarMesero(numeroMesa);
      } else {
        this.pedirCuenta(numeroMesa);
      }

      modal.remove();
    });

    modal.querySelector("#cancelar").addEventListener("click", () => {
      modal.remove();
    });
  }

  pedirCuenta(numeroMesa) {
    this.iniciarCooldown("cuenta", this.botonPedirCuenta);
    const mensaje = `¡Hola! Solicito pedir la cuenta para la mesa: ${numeroMesa}`;

    const url = `https://wa.me/${this.empresa.telefono}?text=${encodeURIComponent(mensaje)}`;

    window.open(url, "_blank");
  }

  iniciarCooldown(tipo, boton) {
    const DURACION = 60 * 1000; // 1 minuto

    const expiracion = Date.now() + DURACION;

    localStorage.setItem(`cooldown_${tipo}`, expiracion.toString());

    this.aplicarCooldown(tipo, boton);
  }

  aplicarCooldown(tipo, boton) {
    const expiracion = localStorage.getItem(`cooldown_${tipo}`);

    if (!expiracion) return;

    const restante = Number(expiracion) - Date.now();

    if (restante <= 0) {
      localStorage.removeItem(`cooldown_${tipo}`);

      boton.disabled = false;
      boton.classList.remove("cooldown");

      return;
    }

    boton.disabled = true;
    boton.classList.add("cooldown");

    const actualizarTexto = () => {
      const segundos = Math.ceil((Number(expiracion) - Date.now()) / 1000);

      if (segundos <= 0) {
        clearInterval(intervalo);

        localStorage.removeItem(`cooldown_${tipo}`);

        boton.disabled = false;
        boton.classList.remove("cooldown");

        boton.innerText = tipo === "mesero" ? "Mesero" : "Pedir cuenta";

        return;
      }

      boton.innerText = `\n ${segundos}s \n`;
    };

    actualizarTexto();

    const intervalo = setInterval(actualizarTexto, 1000);
  }
}

// --- Inicialización ---
// Se crea una instancia de PantallaCliente cuando el DOM está listo
document.addEventListener("DOMContentLoaded", async () => {
  const pantalla = new PantallaCliente();
  await pantalla.init();
  await pantalla.habilitarVentanaPrincipal();
  if (!window.history.state || window.history.state.vistaCarta !== "home") {
    window.history.replaceState(
      { vistaCarta: "home" },
      "",
      window.location.href,
    );
  }

  let ultimaPosicionScroll = 0;

  window.addEventListener("scroll", () => {
    header = document.getElementById("header");
    tituloPagina = document.getElementById("titulo-pagina");
    imagenHeader = document.getElementById("imagen-header");
    infoExtra = document.getElementById("info-extra");
    botonVolver = document.getElementById("boton-volver");
    botonLlamarMesero = document.getElementById("boton-llamar-mesero");
    botonPedirCuenta = document.getElementById("boton-pedir-cuenta");
    const posicionActual = window.scrollY;
    pantalla.actualizarBotonVolverArriba(posicionActual);

    if (20 > posicionActual) {
      header.classList.remove("minimizado");
      tituloPagina.classList.remove("minimizado");
      imagenHeader.classList.remove("minimizado");
      botonLlamarMesero.classList.remove("minimizado");
      botonPedirCuenta.classList.remove("minimizado");
      botonVolver.classList.remove("minimizado");
      infoExtra.classList.remove("minimizado");
      infoExtra.classList.remove("oculto");
    } else {
      header.classList.add("minimizado");
      tituloPagina.classList.add("minimizado");
      imagenHeader.classList.add("minimizado");
      botonLlamarMesero.classList.add("minimizado");
      botonPedirCuenta.classList.add("minimizado");
      botonVolver.classList.add("minimizado");
      infoExtra.classList.add("oculto");
    }

    ultimaPosicionScroll = posicionActual;
  });
  pantalla.actualizarBotonVolverArriba(window.scrollY);
});
