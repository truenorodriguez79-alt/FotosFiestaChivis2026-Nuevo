// ======================================
// CONFIGURACIÓN DE SUPABASE
// ======================================

const SUPABASE_URL = "PEGA_AQUI_TU_URL";
const SUPABASE_KEY = "PEGA_AQUI_TU_CLAVE_PUBLICA";
const BUCKET = "recuerdos";

let clienteSupabase = null;

if (
    SUPABASE_URL !== "PEGA_AQUI_TU_URL" &&
    SUPABASE_KEY !== "PEGA_AQUI_TU_CLAVE_PUBLICA"
) {
    clienteSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );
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
        peso.textContent = (
            archivo.size / (1024 * 1024)
        ).toFixed(2) + " MB";

        elemento.append(nombreArchivo, peso);

        lista.appendChild(elemento);

    });

    boton.disabled =
        archivosSeleccionados.length === 0 || subiendo;

    if (archivosSeleccionados.length > 0) {
        mensaje.textContent =
            archivosSeleccionados.length +
            " archivos seleccionados.";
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
            "Primero debemos conectar Supabase.";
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

            const extension =
                archivo.name.split(".").pop().toLowerCase();

            const nombreSeguro = extension.replace(/[^a-z0-9]/g, "");

            const identificador =
                crypto.randomUUID();

            const ruta =
                `${Date.now()}-${identificador}.${nombreSeguro}`;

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

            console.error("Error al subir:", error);

            errores.push(archivo.name);

        }

        const porcentaje = Math.round(
            ((i + 1) / total) * 100
        );

        barra.style.width = porcentaje + "%";

    }

    // ==================================
    // RESULTADO
    // ==================================

    if (errores.length === 0) {

        mensaje.textContent =
            `¡Perfecto! Se subieron ${exitosos} archivos correctamente. ❤️`;

        archivosSeleccionados = [];

        mostrarArchivos();

        estado.textContent = "¡Subida completada!";

    } else {

        mensaje.textContent =
            `Se subieron ${exitosos} archivos. Fallaron ${errores.length}.`;

        estado.textContent =
            "Algunos archivos no pudieron subirse.";

        console.error("Archivos pendientes:", errores);

    }

    subiendo = false;

    boton.disabled =
        archivosSeleccionados.length === 0;

}