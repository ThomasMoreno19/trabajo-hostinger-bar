class PantallaAdministrador {
  constructor() {
    // Inicializamos el Gestor y los elementos del DOM
    this.listaEmpresas = document.getElementById("lista-empresas");
    this.listaEmpresas = document.getElementById("lista-empresas");
    this.gestor = new GestorAdministrador();
    this.botonNuevaEmpresa = document.getElementById("alta-empresa");
    window.gestorDeEmpresasCallback = (empresa) =>
      this.modalEmpresaSeleccionada(empresa);
    window.gestorDeModeradoresCallback = (moderador) =>
      this.modalModeradorSeleccionado(moderador);

    this.botonNuevaEmpresa = document.getElementById("alta-empresa");
    window.gestorDeEmpresasCallback = (empresa) =>
      this.modalEmpresaSeleccionada(empresa);
    window.gestorDeModeradoresCallback = (moderador) =>
      this.modalModeradorSeleccionado(moderador);

    this.agregarEventListeners();
  }

  async habilitarVentanaPrincipal() {
    await this.mostrarLista();
  }

  agregarEventListeners() {
    if (this.botonNuevaEmpresa) {
      this.botonNuevaEmpresa.addEventListener("click", () => {
        this.abrirModalNuevaEmpresa();
      });
    }
  }

  async mostrarLista() {
    try {
      const LISTA = await this.gestor.mostrarListaEmpresas();

      this.listaEmpresas.innerHTML = "";
      if (LISTA.length === 0) {
        this.listaEmpresas.innerHTML = `<p class="texto-vacio"> No hay empresas cargadas. </p>`;
      } else {
        LISTA.forEach((empresa) => {
          const EMPRESA = new EmpresaVista(empresa);
          this.listaEmpresas.appendChild(EMPRESA.mostrarUna());
        });
      }
    } catch (error) {
      console.error("Error en mostrarListaEmpresas:", error);
      this.listaEmpresas.innerHTML = `
      <p class="texto-error"> Error al cargar los datos: ${error.message}. Por favor, recargue la página. </p>`;
    }
  }

  async modalEmpresaSeleccionada(empresa) {
    const MODAL = empresa.modalConfigurarEmpresa();

    // Agregamos un ID al modal para poder identificarlo
    document.body.appendChild(MODAL);
    const BOTON_CONFIGURAR_HORARIOS = document.getElementById(
      "configurar-horarios",
    );
    BOTON_CONFIGURAR_HORARIOS.classList.add("hidden");
    const BOTON_SECCION_MODIFICAR =
      document.getElementById("seccion-modificar");
    const BOTON_ELIMINAR_EMPRESA = document.getElementById(
      "btn-eliminar-empresa",
    );
    const BOTON_CONFIGURAR_ESPECTACULOS = document.getElementById(
      "configurar-espectaculos",
    );

    BOTON_CONFIGURAR_ESPECTACULOS.classList.add("hidden");

    const BOTON_CONFIGURAR_MESEROS = document.getElementById("meseros");
    BOTON_CONFIGURAR_MESEROS.classList.add("hidden");

    // Se cierra el modal si se clickea afuera
    MODAL.addEventListener("click", (event) => {
      if (event.target === MODAL) {
        document.body.removeChild(MODAL);
      }
    });

    BOTON_SECCION_MODIFICAR.addEventListener("click", async (event) => {
      event.preventDefault();
      await this.abrirModalModificar(empresa, MODAL);
      document.body.removeChild(MODAL);
    });

    BOTON_ELIMINAR_EMPRESA.addEventListener("click", async (event) => {
      event.preventDefault();
      const CONFIRMACION = confirm(
        "¿Estás seguro de que deseas eliminar esta empresa? Esta acción no se puede deshacer.",
      );
      if (CONFIRMACION) {
        await this.gestor.eliminarEmpresa(empresa.id);
        document.body.removeChild(MODAL);
        this.mostrarLista();
      }
    });
  }

  abrirModalNuevaEmpresa() {
    const MODAL = EmpresaVista.modalNuevaEmpresa();

    document.body.appendChild(MODAL);

    MODAL.addEventListener("click", (event) => {
      if (event.target === MODAL) {
        document.body.removeChild(MODAL);
      }
    });

    // Listener para los botones de metodos de pago
    document.querySelectorAll(".toggle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.classList.toggle("active");
        const activo = btn.classList.contains("active");

        if (btn.id === "btnMesero") {
          document.getElementById("moduloMesero").value = activo;
        }
        if (btn.id === "btnCarrito") {
          document.getElementById("tieneCarrito").value = activo;
        }
        if (btn.id === "btnDeshabilitarExcel") {
          document.getElementById("deshabilitarExcel").value = activo;
        }
        if (btn.id === "btnEfectivo") {
          document.getElementById("efectivo").value = activo;
        }

        if (btn.id === "btnTarjeta") {
          document.getElementById("tarjeta").value = activo;
        }

        if (btn.id === "btnTransferencia") {
          document.getElementById("transferencia").value = activo;
        }
      });
    });

    const botonCerrar = document.getElementById("cerrar-wrapper");
    botonCerrar.addEventListener("click", () => {
      document.body.removeChild(MODAL);
    });
    const FORM = document.getElementById("formNuevaEmpresa");
    FORM.addEventListener("submit", async (event) => {
      event.preventDefault();

      const FORMDATA = new FormData(FORM);
      const NOMBRE = FORMDATA.get("nombre");
      const IMAGEN = FORMDATA.get("imagen");
      const TELEFONO = FORMDATA.get("telefono");
      const UBICACION = FORMDATA.get("ubicacion");
      const TIENE_CARRITO = FORMDATA.get("tieneCarrito") === "true";
      const MODULO_MESERO = FORMDATA.get("moduloMesero") === "true";
      const DESHABILITAR_EXCEL = FORMDATA.get("deshabilitarExcel") === "true";
      const EFECTIVO = FORMDATA.get("efectivo") === "true";
      const TARJETA = FORMDATA.get("tarjeta") === "true";
      const TRANSFERENCIA = FORMDATA.get("transferencia") === "true";
      const USUARIO = FORMDATA.get("usuario");
      const CONTRASENA = FORMDATA.get("contrasena");
      const CONTRASENA_MESERO = FORMDATA.get("contrasenaMesero");

      try {
        // Llamamos al método del gestor con el nombre y el archivo.
        const EMPRESA = await this.gestor.crearEmpresa(
          NOMBRE,
          TELEFONO,
          UBICACION,
          TIENE_CARRITO,
          MODULO_MESERO,
          DESHABILITAR_EXCEL,
          EFECTIVO,
          TARJETA,
          TRANSFERENCIA,
          CONTRASENA_MESERO,
          IMAGEN,
        );
        await this.gestor.crearModerador(USUARIO, EMPRESA.id, CONTRASENA);
        MODAL.classList.add("hidden");
        MODAL.classList.add("hidden");
        document.body.removeChild(MODAL);
        await this.mostrarLista();
      } catch (error) {
        alert(`Error: ${error.message}`);
      }
    });
  }

  async abrirModalModificar(empresa, modalPadre) {
    const MODERADOR = await this.gestor.obtenerModerador(empresa.id);
    const MODAL = empresa.modalModificar(MODERADOR);

    document.body.appendChild(MODAL);

    MODAL.addEventListener("click", (event) => {
      if (event.target === MODAL) {
        MODAL.classList.add("hidden");
        MODAL.classList.add("hidden");
        document.body.appendChild(modalPadre);
        document.body.removeChild(MODAL);
        document.body.removeChild(MODAL);
      }
    });

    document.querySelectorAll(".toggle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.classList.toggle("active");
        const activo = btn.classList.contains("active");

        if (btn.id === "btnMesero") {
          document.getElementById("moduloMesero").value = activo;
        }
        if (btn.id === "btnCarrito") {
          document.getElementById("tieneCarrito").value = activo;
        }
        if (btn.id === "btnDeshabilitarExcel") {
          document.getElementById("deshabilitarExcel").value = activo;
        }
        if (btn.id === "btnEfectivo") {
          document.getElementById("efectivo").value = activo;
        }

        if (btn.id === "btnTarjeta") {
          document.getElementById("tarjeta").value = activo;
        }

        if (btn.id === "btnTransferencia") {
          document.getElementById("transferencia").value = activo;
        }
      });
    });

    const botonCerrar = document.getElementById("cerrar-wrapper");
    botonCerrar.addEventListener("click", () => {
      MODAL.classList.add("hidden");
      document.body.appendChild(modalPadre);
      document.body.removeChild(MODAL);
    });

    const FORM = document.getElementById("formModificarEmpresa");
    FORM.addEventListener("submit", async (event) => {
      event.preventDefault();
      const FORMDATA = new FormData(FORM);
      const NOMBRE = FORMDATA.get("nombre");
      const TELEFONO = FORMDATA.get("telefono");
      const UBICACION = FORMDATA.get("ubicacion");
      const TIENE_CARRITO = FORMDATA.get("tieneCarrito") === "true";
      const MODULO_MESERO = FORMDATA.get("moduloMesero") === "true";
      const DESHABILITAR_EXCEL = FORMDATA.get("deshabilitarExcel") === "true";
      const EFECTIVO = FORMDATA.get("efectivo") === "true";
      const TARJETA = FORMDATA.get("tarjeta") === "true";
      const TRANSFERENCIA = FORMDATA.get("transferencia") === "true";
      const IMAGEN = document.getElementById("imagen").files[0] || null;
      const USUARIO = FORMDATA.get("usuario");
      const CONTRASENA = FORMDATA.get("contrasena");
      const CONTRASENA_MESERO = FORMDATA.get("contrasenaMesero");

      try {
        // Llamamos al método del gestor con el nombre y el archivo.
        await this.gestor.modificarModerador(MODERADOR.id, USUARIO, CONTRASENA);
        this.gestor.modificarEmpresa(
          empresa.id,
          NOMBRE,
          TELEFONO,
          UBICACION,
          TIENE_CARRITO,
          MODULO_MESERO,
          DESHABILITAR_EXCEL,
          EFECTIVO,
          TARJETA,
          TRANSFERENCIA,
          CONTRASENA_MESERO,
          IMAGEN,
        );
        MODAL.classList.add("hidden");
        document.body.removeChild(MODAL);
        await this.mostrarLista();
      } catch (error) {
        alert(`Error: ${error.message}`);
      }
    });
  }
}

// --- Inicialización ---
// Se crea una instancia de PantallaAdministrador cuando el DOM está listo
document.addEventListener("DOMContentLoaded", () => {
  const PANTALLA = new PantallaAdministrador();
  PANTALLA.habilitarVentanaPrincipal();
});
