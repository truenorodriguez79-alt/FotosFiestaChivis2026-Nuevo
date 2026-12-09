
// ======================================
// CONFIGURACIÓN DE SUPABASE
// ======================================

const SUPABASE_URL = "https://ijhhsvqmrwhcnyunnvqs.supabase.co";

const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlqaGhzdnFtcndoY255dW5udnFzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3ODM5NjcsImV4cCI6MjExMjM1OTk2N30.vKKn0JQoBR-vM5DOKtG0JE9R-7FpvlBucPOp_4tRxXs";

const BUCKET = "recuerdos";
const MAX_FILE_SIZE = 50 * 1024 * 1024;

let clienteSupabase = null;

if (window.supabase) {
    clienteSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );
} else {
    console.error("No se encontró la librería de Supabase.");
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

let archivosSeleccionados = [];
let subiendo = false;

// ======================================
// COMPROBAR ELEMENTOS
// ======================================

if (
    !selector || !lista || !boton ||
    !mensaje || !progreso || !barra || !estado
) {
    console.error("Faltan elementos HTML necesarios.");
} else {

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
                "Solo puedes seleccionar fotografías y videos.";
            return;
        }

        if (archivo.size > MAX_FILE_SIZE) {
            mensaje.textContent =
                `${archivo.name} supera el límite de 50 MB.`;
            return;
        }

        archivosSeleccionados.push(archivo);

    });

    selector.value = "";

    mostrarArchivos();

});

// ======================================
// MOSTRAR ARCHIVOS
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
            "No se pudo conectar con Supabase. Revisa la configuración.";
        return;
    }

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

            const ruta = extensionSegura
                ? `${identificador}.${extensionSegura}`
                : identificador;

            const { error } = await clienteSupabase
                .storage
                .from(BUCKET)
                .upload(ruta, archivo, {
                    contentType: archivo.type,
                    upsert: false
                });

            if (error) {
                throw error;
            }

            exitosos++;

        } catch (error) {

            console.error("Error al subir:", archivo.name, error);

            errores.push(archivo);

        }

        const porcentaje = Math.round(
            ((i + 1) / total) * 100
        );

        barra.style.width = porcentaje + "%";

    }

    // ==================================
    // RESULTADO
    // ==================================

    archivosSeleccionados = errores;

    if (errores.length === 0) {

        mensaje.textContent =
            `¡Perfecto! Se subieron ${exitosos} archivos correctamente. ❤️`;

        estado.textContent = "¡Subida completada!";

    } else {

        mensaje.textContent =
            `Se subieron ${exitosos} archivos. Fallaron ${errores.length}. Puedes reintentarlo.`;

        estado.textContent =
            "Algunos archivos no pudieron subirse.";

    }

    mostrarArchivos();

    subiendo = false;
    boton.disabled = archivosSeleccionados.length === 0;

}

}
