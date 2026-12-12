
// ======================================
// CONFIGURACION DE SUPABASE
// ======================================

const SUPABASE_URL = "https://ijhhsvqmrwhcnyunnvqs.supabase.co";

const SUPABASE_KEY = "sb_publishable_WsKsS5er51P5afCjYI7MbA_vV9V-myl";

const BUCKET = "recuerdos";
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const INTERVALO_ACTUALIZACION = 10000;

let clienteSupabase = null;

if (window.supabase) {
    clienteSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );
} else {
    console.error("No se encontro la libreria de Supabase.");
}

// ======================================
// ELEMENTOS HTML
// ======================================

const selector = document.getElementById("archivos");
const lista = document.getElementById("listaArchivos");
const boton = document.getElementById("botonSubir");
const nombre = document.getElementById("nombre");
const mensaje = document.getElementById("mensaje");
const progreso = document.getElementById("progreso");
const barra = document.getElementById("barra");
const estado = document.getElementById("estado");

const botonGaleria = document.getElementById("botonGaleria");
const botonVolver = document.getElementById("botonVolver");
const panelSubida = document.getElementById("panelSubida");
const panelGaleria = document.getElementById("panelGaleria");
const gridGaleria = document.getElementById("gridGaleria");
const contadorGaleria = document.getElementById("contadorGaleria");
const mensajeGaleria = document.getElementById("mensajeGaleria");

// ======================================
// VARIABLES DEL PROYECTO
// ======================================

let archivosSeleccionados = [];
let subiendo = false;

let intervaloGaleria = null;
let cargandoGaleria = false;

// ======================================
// SELECCIONAR ARCHIVOS
// ======================================

selector.addEventListener("change", () => {

    const nuevos = Array.from(selector.files);

    nuevos.forEach(archivo => {

        const esImagen = archivo.type.startsWith("image/");
        const esVideo = archivo.type.startsWith("video/");

        if (!esImagen && !esVideo) {
            mensaje.textContent =
                "Solo puedes seleccionar fotografias y videos.";
            return;
        }

        if (archivo.size > MAX_FILE_SIZE) {
            mensaje.textContent =
                `${archivo.name} supera el limite de 50 MB.`;
            return;
        }

        archivosSeleccionados.push(archivo);
    });

    selector.value = "";
    mostrarArchivos();
});

// ======================================
// MOSTRAR ARCHIVOS SELECCIONADOS
// ======================================

function mostrarArchivos() {

    lista.innerHTML = "";

    archivosSeleccionados.forEach(archivo => {

        const elemento = document.createElement("div");
        elemento.className = "archivo";

        const nombreArchivo = document.createElement("span");
        nombreArchivo.textContent = archivo.name;

        const peso = document.createElement("span");
        peso.textContent =
            (archivo.size / (1024 * 1024)).toFixed(2) + " MB";

        elemento.append(nombreArchivo, peso);
        lista.appendChild(elemento);
    });

    boton.disabled =
        archivosSeleccionados.length === 0 || subiendo;

    if (archivosSeleccionados.length > 0) {
        mensaje.textContent =
            `${archivosSeleccionados.length} archivos seleccionados.`;
    }
}

// ======================================
// SUBIR ARCHIVOS A SUPABASE
// ======================================

boton.addEventListener("click", subirArchivos);

async function subirArchivos() {

    if (subiendo || archivosSeleccionados.length === 0) {
        return;
    }

    if (!clienteSupabase) {
        mensaje.textContent =
            "No se pudo conectar con Supabase.";
        return;
    }

    const nombreInvitado = nombre.value.trim() || "Invitado";

    subiendo = true;
    boton.disabled = true;

    progreso.hidden = false;
    barra.style.width = "0%";
    mensaje.textContent = "";

    const archivos = [...archivosSeleccionados];
    const total = archivos.length;

    let exitosos = 0;
    const errores = [];

    for (let i = 0; i < total; i++) {

        const archivo = archivos[i];

        estado.textContent =
            `Subiendo archivo ${i + 1} de ${total}: ${archivo.name}`;

        try {

            const extension = archivo.name.includes(".")
                ? archivo.name.split(".").pop().toLowerCase()
                : "";

            const extensionSegura =
                extension.replace(/[^a-z0-9]/g, "");

            const identificador = crypto.randomUUID();

            // Guardar el nombre del invitado.
            const autorSeguro = encodeURIComponent(nombreInvitado);

            const nombreGuardado = extensionSegura
                ? `${autorSeguro}__${identificador}.${extensionSegura}`
                : `${autorSeguro}__${identificador}`;

            const { error } = await clienteSupabase
                .storage
                .from(BUCKET)
                .upload(nombreGuardado, archivo, {
                    contentType: archivo.type,
                    upsert: false
                });

            if (error) {
                throw error;
            }

            exitosos++;

        } catch (error) {

            console.error(
                "Error al subir:",
                archivo.name,
                error
            );

            errores.push({
                archivo: archivo,
                motivo: error.message || "Error desconocido"
            });
        }

        const porcentaje = Math.round(
            ((i + 1) / total) * 100
        );

        barra.style.width = porcentaje + "%";
    }

    // Conservar los archivos que no pudieron subirse.
    archivosSeleccionados = errores.map(
        item => item.archivo
    );

    if (errores.length === 0) {

        mensaje.textContent =
            `¡Perfecto! Se subieron ${exitosos} archivos correctamente. ❤️`;

        estado.textContent = "¡Subida completada!";

    } else {

        const primerError = errores[0].motivo;

        mensaje.textContent =
            `Se subieron ${exitosos} archivos. Fallaron ${errores.length}. Motivo: ${primerError}`;

        estado.textContent =
            "Algunos archivos no pudieron subirse.";
    }

    subiendo = false;
    mostrarArchivos();

}

// ======================================
// ABRIR GALERIA
// ======================================

botonGaleria.addEventListener("click", async () => {

    panelSubida.hidden = true;
    panelGaleria.hidden = false;

    // Cargar fotografias inmediatamente.
    await cargarGaleria();

    // Evitar intervalos duplicados.
    clearInterval(intervaloGaleria);

    // Actualizar cada 10 segundos.
    intervaloGaleria = setInterval(() => {

        if (
            !panelGaleria.hidden &&
            !document.hidden
        ) {
            cargarGaleria();
        }

    }, INTERVALO_ACTUALIZACION);

});

// ======================================
// REGRESAR A SUBIDA
// ======================================

botonVolver.addEventListener("click", () => {

    // Detener actualizacion automatica.
    clearInterval(intervaloGaleria);
    intervaloGaleria = null;

    panelGaleria.hidden = true;
    panelSubida.hidden = false;

});

// ======================================
// CARGAR FOTOGRAFIAS
// ======================================

async function cargarGaleria() {

    if (!clienteSupabase) {
        mensajeGaleria.textContent =
            "No se pudo conectar con Supabase.";
        return;
    }

    // Evitar consultas simultaneas.
    if (cargandoGaleria) {
        return;
    }

    cargandoGaleria = true;

    try {

        const { data, error } = await clienteSupabase
            .storage
            .from(BUCKET)
            .list("", {
                limit: 1000,
                sortBy: {
                    column: "created_at",
                    order: "desc"
                }
            });

        if (error) {
            throw error;
        }

        // Filtrar solamente fotografias.
        const fotografias = (data || []).filter(archivo => {

            const tipo = archivo.metadata?.mimetype || "";

            const extension = archivo.name
                .split(".")
                .pop()
                .toLowerCase();

            return tipo.startsWith("image/") ||
                [
                    "jpg",
                    "jpeg",
                    "png",
                    "gif",
                    "webp",
                    "heic",
                    "avif"
                ].includes(extension);
        });

        contadorGaleria.textContent =
            `${fotografias.length} fotografías compartidas`;

        if (fotografias.length === 0) {

            gridGaleria.innerHTML = "";

            mensajeGaleria.textContent =
                "Todavía no hay fotografías para mostrar.";

            return;
        }

        // Crear la galeria sin borrar la anterior
        // hasta tener todos los elementos preparados.
        const fragmento = document.createDocumentFragment();

        fotografias.forEach(archivo => {

            const { data: urlData } = clienteSupabase
                .storage
                .from(BUCKET)
                .getPublicUrl(archivo.name);

            const tarjeta = document.createElement("article");
            tarjeta.className = "foto-card";

            const imagen = document.createElement("img");
            imagen.src = urlData.publicUrl;
            imagen.alt = "Fotografía compartida";
            imagen.loading = "lazy";

            const autor = document.createElement("p");
            autor.className = "foto-autor";

            const parteNombre = archivo.name.split("__")[0];

            let nombreAutor = "Nombre no registrado";

            if (archivo.name.includes("__")) {

                try {
                    nombreAutor = decodeURIComponent(parteNombre);
                } catch {
                    nombreAutor = parteNombre;
                }

            }

            autor.textContent =
                `Compartida por: ${nombreAutor}`;

            tarjeta.append(imagen, autor);
            fragmento.appendChild(tarjeta);

        });

        // Actualizar el contenido de una sola vez.
        gridGaleria.replaceChildren(fragmento);

        mensajeGaleria.textContent = "";

    } catch (error) {

        console.error(
            "Error al cargar galeria:",
            error
        );

        mensajeGaleria.textContent =
            `No se pudieron cargar las fotografías: ${error.message || "Error desconocido"}`;

    } finally {

        cargandoGaleria = false;

    }

}

// ======================================
// ACTUALIZAR AL VOLVER A LA PESTAÑA
// ======================================

document.addEventListener("visibilitychange", () => {

    if (
        !document.hidden &&
        panelGaleria &&
        !panelGaleria.hidden
    ) {
        cargarGaleria();
    }

});
