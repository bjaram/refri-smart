const EMAILJS_PUBLIC_KEY = "__EMAILJS_PUBLIC_KEY__";
const EMAILJS_SERVICE_ID = "__EMAILJS_SERVICE_ID__";
const EMAILJS_TEMPLATE_ID = "__EMAILJS_TEMPLATE_ID__";

(function () {
  if (EMAILJS_PUBLIC_KEY) {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }
})();

let lista = JSON.parse(localStorage.getItem("listaFaltantes")) || [];
let correoDestino = localStorage.getItem("correoDestino") || "";

/* Funciones para controlar el Side Menu */
function abrirMenu() {
  document.getElementById("emailInputSide").value = correoDestino;
  document.getElementById("sideMenu").classList.add("active");
  document.getElementById("menuOverlay").classList.add("active");
  document.getElementById("sideMenu").setAttribute("aria-hidden", "false");
}

function cerrarMenu() {
  document.getElementById("sideMenu").classList.remove("active");
  document.getElementById("menuOverlay").classList.remove("active");
  document.getElementById("sideMenu").setAttribute("aria-hidden", "true");
}

function guardarCorreoDesdeMenu(e) {
  e.preventDefault();
  const inputMail = document.getElementById("emailInputSide").value.trim();

  if (inputMail) {
    correoDestino = inputMail;
    localStorage.setItem("correoDestino", correoDestino);
    actualizarUI();
    cerrarMenu();
  }
}

function actualizarUI() {
  const ul = document.getElementById("lista");
  const emptyState = document.getElementById("emptyState");
  const contadorTexto = document.getElementById("contador-texto");
  const progressBar = document.getElementById("progress-bar");
  const correoSpan = document.getElementById("correoActual");

  correoSpan.textContent = correoDestino
    ? correoDestino
    : "⚠️ No configurado (Haz clic en 👤)";
  ul.innerHTML = "";

  if (lista.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
    lista.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "item-card";
      li.innerHTML = `
            <span>${item}</span>
            <button class="btn-delete" onclick="eliminarItem(${index})" aria-label="Eliminar ítem">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          `;
      ul.appendChild(li);
    });
  }

  // Cambiado a base 10 ítems
  const porcentaje = Math.min((lista.length / 10) * 100, 100);
  contadorTexto.textContent = `${lista.length} / 10 ítems`;
  progressBar.style.width = `${porcentaje}%`;
}

async function agregarItem() {
  if (!correoDestino) {
    alert(
      "Por favor configura un correo de destino primero en el menú de perfil.",
    );
    abrirMenu();
    return;
  }

  const input = document.getElementById("itemInput");
  let valor = input.value.trim();

  if (!valor) return;

  // Capitaliza la primera letra
  valor = valor.charAt(0).toUpperCase() + valor.slice(1);

  lista.push(valor);
  localStorage.setItem("listaFaltantes", JSON.stringify(lista));
  input.value = "";
  input.focus();
  actualizarUI();

  // Cambiado límite a 10 elementos
  if (lista.length >= 10) {
    await enviarCorreo(lista);
  }
}

async function enviarCorreo(itemsAEnviar) {
  const btn = document.getElementById("btnAgregar");
  btn.textContent = "Enviando correo...";
  btn.disabled = true;

  const textoLista = itemsAEnviar
    .map((prod, i) => `${i + 1}. ${prod}`)
    .join("\n");

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      email_destino: correoDestino,
      lista_productos: textoLista,
    });

    // Mensaje ajustado a 10 productos
    alert(
      `📩 ¡Se han acumulado 10 productos! El recordatorio fue enviado a ${correoDestino}.`,
    );

    lista = [];
    localStorage.setItem("listaFaltantes", JSON.stringify(lista));
    actualizarUI();
  } catch (error) {
    console.error("Error al enviar correo:", error);
    alert(
      "Hubo un problema al enviar el correo. Revisa la configuración de EmailJS.",
    );
  } finally {
    btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> Añadir a la lista`;
    btn.disabled = false;
  }
}

function eliminarItem(index) {
  lista.splice(index, 1);
  localStorage.setItem("listaFaltantes", JSON.stringify(lista));
  actualizarUI();
}

function handleKeyPress(event) {
  if (event.key === "Enter") agregarItem();
}

function vaciarListaManual() {
  // Si la lista ya está vacía, no hace nada
  if (lista.length === 0) {
    alert("La lista ya está vacía.");
    return;
  }

  // Pedimos confirmación para evitar borrados accidentales
  const confirmar = confirm(
    "¿Estás seguro de que deseas borrar todos los alimentos de la lista sin enviar correo?",
  );

  if (confirmar) {
    lista = []; // Vaciamos el arreglo
    localStorage.setItem("listaFaltantes", JSON.stringify(lista)); // Guardamos el estado vacío
    actualizarUI(); // Actualizamos la interfaz y el contador
    cerrarMenu(); // Cerramos el menú desplegable
  }
}

actualizarUI();
