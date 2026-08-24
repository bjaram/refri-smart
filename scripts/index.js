const EMAILJS_PUBLIC_KEY = "__EMAILJS_PUBLIC_KEY__";
const EMAILJS_SERVICE_ID = "__EMAILJS_SERVICE_ID__";
const EMAILJS_TEMPLATE_ID = "__EMAILJS_TEMPLATE_ID__";

(function () {
  if (EMAILJS_PUBLIC_KEY) {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }
})();

// Carga inicial desde localStorage
let lista = JSON.parse(localStorage.getItem("listaFaltantes")) || [];
let correoDestino = localStorage.getItem("correoDestino") || "";
let maxItems = parseInt(localStorage.getItem("maxItems")) || 10;

// Migración para compatibilidad si antes guardabas texto simple ["Leche"]
lista = lista.map((item) =>
  typeof item === "string" ? { nombre: item, cantidad: 1 } : item,
);

/* Control del Side Menu */
function abrirMenu() {
  document.getElementById("emailInputSide").value = correoDestino;
  document.getElementById("maxItemsInput").value = maxItems;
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

/* Modificar el límite dinámico de la barra */
function actualizarLimiteMaximo(nuevoLimite) {
  const num = parseInt(nuevoLimite, 10);
  if (num && num > 0) {
    maxItems = num;
    localStorage.setItem("maxItems", maxItems);
    actualizarUI();
  }
}

/* Actualización de Interfaz */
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
        <span><strong>${item.cantidad}x</strong> ${item.nombre}</span>
        <button class="btn-delete" onclick="eliminarItem(${index})" aria-label="Eliminar ítem">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      `;
      ul.appendChild(li);
    });
  }

  // Progreso y texto calculados sobre el máximo personalizable
  const porcentaje = Math.min((lista.length / maxItems) * 100, 100);
  contadorTexto.textContent = `${lista.length} / ${maxItems} ítems`;
  progressBar.style.width = `${porcentaje}%`;
}

/* Añadir producto con cantidad */
async function agregarItem() {
  if (!correoDestino) {
    alert(
      "Por favor configura un correo de destino primero en el menú de perfil.",
    );
    abrirMenu();
    return;
  }

  const inputNombre = document.getElementById("itemInput");
  const inputCantidad = document.getElementById("itemCantidad");

  let valor = inputNombre.value.trim();
  let cantidad = parseInt(inputCantidad.value, 10) || 1;

  if (!valor) return;

  valor = valor.charAt(0).toUpperCase() + valor.slice(1);

  lista.push({ nombre: valor, cantidad: cantidad });
  localStorage.setItem("listaFaltantes", JSON.stringify(lista));

  inputNombre.value = "";
  inputCantidad.value = "1";
  inputNombre.focus();
  actualizarUI();

  // Envío automático al superar o igualar el límite configurado
  if (lista.length >= maxItems) {
    await enviarCorreo(lista, false);
  }
}

/* Envío manual OnDemand */
async function enviarCorreoOnDemand() {
  if (!correoDestino) {
    alert("Por favor configura un correo de destino en el menú de perfil.");
    abrirMenu();
    return;
  }

  if (lista.length === 0) {
    alert("La lista está vacía. Añade productos antes de enviar.");
    return;
  }

  const confirmar = confirm(
    `¿Deseas enviar la lista actual (${lista.length} producto/s) por correo?`,
  );
  if (confirmar) {
    await enviarCorreo(lista, true);
  }
}

/* Envío a EmailJS */
async function enviarCorreo(itemsAEnviar, esOnDemand = false) {
  const btnAgregar = document.getElementById("btnAgregar");
  const btnOnDemand = document.getElementById("btnEnviarAhora");

  if (btnAgregar) btnAgregar.disabled = true;
  if (btnOnDemand) {
    btnOnDemand.disabled = true;
    btnOnDemand.textContent = "⏳ Enviando correo...";
  }

  const textoLista = itemsAEnviar
    .map((prod, i) => `${i + 1}. ${prod.nombre} (Cantidad: ${prod.cantidad})`)
    .join("\n");

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      email_destino: correoDestino,
      lista_productos: textoLista,
    });

    const mensaje = esOnDemand
      ? `📩 ¡Lista enviada con éxito a ${correoDestino}!`
      : `📩 ¡Se alcanzó el límite de ${maxItems} productos! El recordatorio fue enviado a ${correoDestino}.`;

    alert(mensaje);

    lista = [];
    localStorage.setItem("listaFaltantes", JSON.stringify(lista));
    actualizarUI();
  } catch (error) {
    console.error("Error al enviar correo:", error);
    alert(
      "Hubo un problema al enviar el correo. Revisa la configuración de EmailJS.",
    );
  } finally {
    if (btnAgregar) btnAgregar.disabled = false;
    if (btnOnDemand) {
      btnOnDemand.disabled = false;
      btnOnDemand.textContent = "📨 Enviar lista por correo ahora";
    }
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
  if (lista.length === 0) {
    alert("La lista ya está vacía.");
    return;
  }

  const confirmar = confirm(
    "¿Estás seguro de que deseas borrar todos los alimentos de la lista sin enviar correo?",
  );

  if (confirmar) {
    lista = [];
    localStorage.setItem("listaFaltantes", JSON.stringify(lista));
    actualizarUI();
    cerrarMenu();
  }
}

actualizarUI();
