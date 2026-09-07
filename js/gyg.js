// js/gyg.js — Business Logic for GyG (García y García) Santiago External Analysis Section

// State arrays
let gygCatalog = [];
let gygEnvios = [];
let selectedAnalysisIds = new Set();
let editingEnvioId = null;
let editingCatalogId = null;

// Initial catalog database from user image
const initialGygCatalog = [
    { nombre: "urea/bun", costo: 210 },
    { nombre: "creatinina", costo: 200 },
    { nombre: "herpes IGG 1", costo: 500 },
    { nombre: "HERPES IGG 2", costo: 500 },
    { nombre: "HERPES IGM 1", costo: 500 },
    { nombre: "HERPES IGM 2", costo: 500 },
    { nombre: "HAV/HEPATITIS A IGG", costo: 520 },
    { nombre: "HAV/HEPATITIS A IGM", costo: 520 },
    { nombre: "ANTI-CORE IGM", costo: 470 },
    { nombre: "ANTI-CORE IGG", costo: 470 },
    { nombre: "ANTI-HBS", costo: 470 },
    { nombre: "CITOMEGALOVIRUS/CMV IGG", costo: 700 },
    { nombre: "CITOMEGALOVIRUS/CMV IGM", costo: 700 },
    { nombre: "RUBEOLA IGG", costo: 600 },
    { nombre: "RUBEOLA IGM", costo: 700 },
    { nombre: "CEA", costo: 560 },
    { nombre: "ELECTROFORESIS DE HEMOGLOBINA", costo: 600 },
    { nombre: "FTA-BS", costo: 320 },
    { nombre: "INSULINA", costo: 680 },
    { nombre: "EPSTEIN BARR EBNA-IGG", costo: 640 },
    { nombre: "EPSTEIN BARR EBNA-IGM", costo: 640 },
    { nombre: "EPSTEIN BARR VCA-IGG", costo: 640 },
    { nombre: "EPSTEIN BARR VCA-IGM", costo: 640 },
    { nombre: "ANA", costo: 480 },
    { nombre: "HBE-AG", costo: 470 },
    { nombre: "FERRITINA", costo: 560 },
    { nombre: "T4 LIBRE", costo: 380 },
    { nombre: "CORTISOL BASAL-AM", costo: 440 }
];

// Initialize DOM Events
document.addEventListener('DOMContentLoaded', () => {
    initGyg();
});

function initGyg() {
    loadGygData();
    setupTabs();
    setupAutocomplete();
    
    // Set default date to today
    document.getElementById('envioFecha').value = getLocalDateString();

    // Event listeners
    document.getElementById('buscarSelectorGyg').addEventListener('input', renderSelectorList);
    document.getElementById('buscarCatalogoGyg').addEventListener('input', renderCatalogList);
    document.getElementById('guardarEnvioBtn').addEventListener('click', guardarEnvio);
    document.getElementById('guardarAnalisisGygBtn').addEventListener('click', guardarAnalisisCatalogo);
    document.getElementById('cancelarEnvioEditBtn').addEventListener('click', resetEnvioForm);
    document.getElementById('cancelarAnalisisEditBtn').addEventListener('click', resetCatalogForm);

    // Modal backdrop close
    document.getElementById('editModalOverlay').addEventListener('click', (e) => {
        if (e.target.id === 'editModalOverlay') cerrarEditModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') cerrarEditModal();
    });

    renderSelectorList();
    renderEnviosList();
    renderCatalogList();
}

// Data loading and initialization
function loadGygData() {
    // Load Catalog
    const savedCatalog = localStorage.getItem('gyg_catalogo');
    if (savedCatalog) {
        try {
            gygCatalog = JSON.parse(savedCatalog);
        } catch (e) {
            gygCatalog = [];
        }
    }
    
    // If catalog is empty, preload initial list
    if (gygCatalog.length === 0) {
        gygCatalog = initialGygCatalog.map((item, idx) => ({
            id: Date.now() + idx,
            nombre: item.nombre,
            costo: item.costo
        }));
        localStorage.setItem('gyg_catalogo', JSON.stringify(gygCatalog));
    }

    // Load Envios
    const savedEnvios = localStorage.getItem('gyg_envios');
    if (savedEnvios) {
        try {
            gygEnvios = JSON.parse(savedEnvios);
        } catch (e) {
            gygEnvios = [];
        }
    }
}

// Tabs switcher
function setupTabs() {
    const tabEnvios = document.getElementById('tabEnvios');
    const tabCatalogo = document.getElementById('tabCatalogo');
    const secEnvios = document.getElementById('sec-envios');
    const secCatalogo = document.getElementById('sec-catalogo-gyg');

    tabEnvios.addEventListener('click', (e) => {
        e.preventDefault();
        tabEnvios.classList.add('active');
        tabCatalogo.classList.remove('active');
        secEnvios.classList.add('active');
        secCatalogo.classList.remove('active');
        renderSelectorList(); // sync selection cards list
    });

    tabCatalogo.addEventListener('click', (e) => {
        e.preventDefault();
        tabCatalogo.classList.add('active');
        tabEnvios.classList.remove('active');
        secCatalogo.classList.add('active');
        secEnvios.classList.remove('active');
        renderCatalogList();
    });
}

// Patient name Autocomplete from existing patients
function setupAutocomplete() {
    const dl = document.getElementById('pacientesDatalist');
    if (!dl) return;
    const pacientes = JSON.parse(localStorage.getItem('pacientes') || '[]');
    dl.innerHTML = pacientes.map(p => `<option value="${p.replace(/"/g, '&quot;')}">`).join('');
}

// ================= SECCIÓN 1: ENVÍOS A SANTIAGO =================

// Render GyG Analysis selector card grid
function renderSelectorList() {
    const listContainer = document.getElementById('selectorAnalisisGygList');
    if (!listContainer) return;
    
    const query = normalizeStr(document.getElementById('buscarSelectorGyg').value);
    listContainer.innerHTML = '';

    // Sort alphabetically by name
    const sorted = [...gygCatalog].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));

    let count = 0;
    sorted.forEach(item => {
        if (query && !normalizeStr(item.nombre).includes(query)) return;

        const isSelected = selectedAnalysisIds.has(item.id);
        const card = document.createElement('div');
        card.className = `analysis-card ${isSelected ? 'selected' : ''}`;
        card.dataset.id = item.id;

        card.innerHTML = `
            <div class="analysis-card-header">
                <span class="analysis-card-name">${item.nombre}</span>
                <span class="analysis-card-price">RD$ ${item.costo.toLocaleString('es-DO')}</span>
            </div>
            <div class="analysis-card-footer">
                <span class="analysis-card-category">GyG Santiago</span>
                <span class="analysis-card-status">${isSelected ? '✓ Seleccionado' : '+ Añadir'}</span>
            </div>
        `;

        card.addEventListener('click', () => {
            if (selectedAnalysisIds.has(item.id)) {
                selectedAnalysisIds.delete(item.id);
                card.classList.remove('selected');
                card.querySelector('.analysis-card-status').textContent = '+ Añadir';
            } else {
                selectedAnalysisIds.add(item.id);
                card.classList.add('selected');
                card.querySelector('.analysis-card-status').textContent = '✓ Seleccionado';
            }
            updateEnvioSummary();
        });

        listContainer.appendChild(card);
        count++;
    });

    if (count === 0) {
        listContainer.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: #999; padding: 40px 20px; font-size: 0.9em; font-weight: 500;">No se encontraron análisis en el catálogo de GyG.</div>`;
    }
}

// Update totals and selection counter in the Dispatch form
function updateEnvioSummary() {
    let total = 0;
    selectedAnalysisIds.forEach(id => {
        const item = gygCatalog.find(c => c.id === id);
        if (item) total += item.costo;
    });

    document.getElementById('cantSeleccionados').textContent = selectedAnalysisIds.size;
    document.getElementById('totalCostoEnvio').textContent = `RD$ ${total.toLocaleString('es-DO')}`;
}

// Save or edit a patient dispatch
function guardarEnvio() {
    const fecha = document.getElementById('envioFecha').value;
    const paciente = document.getElementById('envioPaciente').value.trim();

    if (!fecha) {
        showToast('Seleccione una fecha de envío', 'warning');
        return;
    }
    if (!paciente) {
        showToast('Ingrese el nombre del paciente', 'warning');
        return;
    }
    if (selectedAnalysisIds.size === 0) {
        showToast('Seleccione al menos un análisis para enviar', 'warning');
        return;
    }

    // Map selected IDs to objects containing name and cost
    const analisisList = [];
    let total = 0;
    selectedAnalysisIds.forEach(id => {
        const item = gygCatalog.find(c => c.id === id);
        if (item) {
            analisisList.push({ nombre: item.nombre, costo: item.costo });
            total += item.costo;
        }
    });

    if (editingEnvioId !== null) {
        // Edit mode
        const idx = gygEnvios.findIndex(e => e.id === editingEnvioId);
        if (idx !== -1) {
            // Check if it already has an expense generated
            const oldEnvio = gygEnvios[idx];
            if (oldEnvio.gastoId) {
                // If it already has an expense, let's update the expense amount and patient description in reports database!
                let gastos = JSON.parse(localStorage.getItem('gastos') || '[]');
                const gIdx = gastos.findIndex(g => g.id === oldEnvio.gastoId);
                if (gIdx !== -1) {
                    gastos[gIdx].monto = total;
                    gastos[gIdx].fecha = fecha;
                    gastos[gIdx].descripcion = `garcia - ${paciente}`;
                    localStorage.setItem('gastos', JSON.stringify(gastos));
                }
            }

            gygEnvios[idx] = {
                ...oldEnvio,
                fecha: fecha,
                paciente: paciente,
                analisis: analisisList,
                costoTotal: total
            };
            showToast('Envío modificado exitosamente');
        }
    } else {
        // New dispatch
        const nuevoEnvio = {
            id: Date.now(),
            fecha: fecha,
            paciente: paciente,
            analisis: analisisList,
            costoTotal: total,
            gastoId: null // not sent to expenses yet
        };
        gygEnvios.push(nuevoEnvio);
        showToast('Envío a Santiago guardado');

        // Automatically register patient name to autocompletion list if unique
        let pacientes = JSON.parse(localStorage.getItem('pacientes') || '[]');
        if (!pacientes.includes(paciente)) {
            pacientes.push(paciente);
            pacientes.sort((a, b) => a.localeCompare(b));
            localStorage.setItem('pacientes', JSON.stringify(pacientes));
            setupAutocomplete();
        }
    }

    localStorage.setItem('gyg_envios', JSON.stringify(gygEnvios));
    resetEnvioForm();
    renderEnviosList();
}

function resetEnvioForm() {
    editingEnvioId = null;
    document.getElementById('envioPaciente').value = '';
    document.getElementById('envioFecha').value = getLocalDateString();
    selectedAnalysisIds.clear();
    
    document.getElementById('envioFormTitle').textContent = 'Registrar Envío a Santiago';
    document.getElementById('guardarEnvioBtn').textContent = 'Guardar Envío';
    document.getElementById('cancelarEnvioEditBtn').style.display = 'none';

    updateEnvioSummary();
    renderSelectorList();
}

// Render dispatches history table
function renderEnviosList() {
    const tbody = document.getElementById('tablaEnviosBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    // Sort envios by date desc, then by id desc
    const sorted = [...gygEnvios].sort((a, b) => {
        if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
        return b.id - a.id;
    });

    document.getElementById('totalEnviosStats').textContent = `${sorted.length} envío${sorted.length !== 1 ? 's' : ''}`;

    if (sorted.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#999;padding:30px;">No hay envíos a Santiago registrados aún.</td></tr>`;
        return;
    }

    sorted.forEach((envio, index) => {
        const tr = document.createElement('tr');
        
        // Build analysis badges list
        const namesHtml = envio.analisis.map(a => `<span style="display:inline-block;background:var(--well-bg, #f1f5f9);border:1px solid var(--border-color, #cbd5e1);border-radius:4px;padding:2px 6px;font-size:0.83em;margin:2px 4px 2px 0;color:var(--text-secondary);">${a.nombre} (RD$ ${a.costo})</span>`).join('');
        
        // Build status badge
        const hasGasto = envio.gastoId !== null;
        const statusHtml = hasGasto 
            ? `<span class="badge-enviado-gasto" title="Gasto registrado en Reportes con ID: ${envio.gastoId}">✅ En Gastos</span>`
            : `<span class="badge-pendiente-gasto">⏳ Pendiente</span>`;

        // Action buttons
        const actionBtnGasto = hasGasto
            ? `<button class="btn-gasto" disabled>💸 Gasto Enviado</button>`
            : `<button class="btn-gasto" onclick="enviarEnvioAGastos(${envio.id})">💸 Enviar a Gastos</button>`;

        const actionBtnEditar = `<button onclick="editarEnvio(${envio.id})" class="btn-action btn-editar" title="Editar">✏️ Editar</button>`;
        const actionBtnEliminar = `<button onclick="eliminarEnvio(${envio.id})" class="btn-action btn-eliminar" title="Eliminar">🗑️ Eliminar</button>`;

        tr.innerHTML = `
            <td style="color:#888; font-size:0.9em; width:30px;">${index + 1}</td>
            <td style="color:#666; font-size:0.9em; white-space:nowrap;">${formatFecha(envio.fecha)}</td>
            <td><strong style="color:#111; font-size:1.05em;">${envio.paciente}</strong></td>
            <td><div style="display:flex; flex-wrap:wrap;">${namesHtml}</div></td>
            <td><strong style="color:var(--primary-color);">RD$ ${envio.costoTotal.toLocaleString('es-DO')}</strong></td>
            <td style="text-align:center;">${statusHtml}</td>
            <td class="action-buttons" style="display:flex; gap:4px; align-items:center; justify-content:center; white-space:nowrap;">
                ${actionBtnGasto}
                ${actionBtnEditar}
                ${actionBtnEliminar}
            </td>
        `;

        tbody.appendChild(tr);
    });
}

function editarEnvio(id) {
    const envio = gygEnvios.find(e => e.id === id);
    if (!envio) return;

    editingEnvioId = envio.id;
    document.getElementById('envioPaciente').value = envio.paciente;
    document.getElementById('envioFecha').value = envio.fecha;

    selectedAnalysisIds.clear();
    // Search matching IDs in current catalog to check them
    envio.analisis.forEach(item => {
        const catItem = gygCatalog.find(c => c.nombre.toLowerCase() === item.nombre.toLowerCase());
        if (catItem) {
            selectedAnalysisIds.add(catItem.id);
        }
    });

    document.getElementById('envioFormTitle').textContent = '📝 Editar Envío a Santiago';
    document.getElementById('guardarEnvioBtn').textContent = 'Guardar Cambios';
    document.getElementById('cancelarEnvioEditBtn').style.display = 'inline-flex';

    updateEnvioSummary();
    renderSelectorList();

    // Scroll smoothly to form
    document.getElementById('envioFormTitle').scrollIntoView({ behavior: 'smooth' });
}

function eliminarEnvio(id) {
    if (!confirm('¿Está seguro de eliminar este envío de la lista?')) return;

    const envioIdx = gygEnvios.findIndex(e => e.id === id);
    if (envioIdx === -1) return;

    const envio = gygEnvios[envioIdx];

    // If it has an expense in reports, ask if user wants to delete it too
    if (envio.gastoId) {
        if (confirm('Este envío ya fue registrado como gasto en Reportes. ¿Desea eliminar también el gasto asociado a "garcia"?')) {
            let gastos = JSON.parse(localStorage.getItem('gastos') || '[]');
            gastos = gastos.filter(g => g.id !== envio.gastoId);
            localStorage.setItem('gastos', JSON.stringify(gastos));
            showToast('Gasto asociado eliminado en reportes');
        }
    }

    gygEnvios.splice(envioIdx, 1);
    localStorage.setItem('gyg_envios', JSON.stringify(gygEnvios));
    renderEnviosList();
    showToast('Envío eliminado de la lista', 'warning');
    if (editingEnvioId === id) resetEnvioForm();
}

// INTEGRATION: send the dispatch cost to reports database as expense
function enviarEnvioAGastos(id) {
    const envioIdx = gygEnvios.findIndex(e => e.id === id);
    if (envioIdx === -1) return;

    const envio = gygEnvios[envioIdx];
    
    if (envio.gastoId) {
        showToast('Este envío ya fue registrado como gasto', 'warning');
        return;
    }

    const msg = `Se registrará un gasto en Reportes con los siguientes datos:\n\n` +
        `• Beneficiario/Descripción: "garcia - ${envio.paciente}"\n` +
        `• Categoría: "Otros"\n` +
        `• Fecha: ${formatFecha(envio.fecha)}\n` +
        `• Monto: RD$ ${envio.costoTotal.toLocaleString('es-DO')}\n\n` +
        `¿Desea continuar?`;

    if (!confirm(msg)) return;

    const expenseId = Date.now();
    const nuevoGasto = {
        id: expenseId,
        fecha: envio.fecha,
        descripcion: `garcia - ${envio.paciente}`,
        categoria: "Otros",
        monto: envio.costoTotal
    };

    // Load, push, and save gastos
    const gastos = JSON.parse(localStorage.getItem('gastos') || '[]');
    gastos.push(nuevoGasto);
    localStorage.setItem('gastos', JSON.stringify(gastos));

    // Update envio link
    gygEnvios[envioIdx].gastoId = expenseId;
    localStorage.setItem('gyg_envios', JSON.stringify(gygEnvios));

    renderEnviosList();
    showToast(`Gasto de RD$ ${envio.costoTotal.toLocaleString('es-DO')} registrado en reportes`);
}


// ================= SECCIÓN 2: CATÁLOGO GYG =================

// Render the GyG Catalog list table
function renderCatalogList() {
    const tbody = document.getElementById('tablaCatalogoGygBody');
    if (!tbody) return;

    const query = normalizeStr(document.getElementById('buscarCatalogoGyg').value);
    tbody.innerHTML = '';

    // Sort alphabetically by name
    const sorted = [...gygCatalog].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));

    let count = 0;
    sorted.forEach((item) => {
        if (query && !normalizeStr(item.nombre).includes(query)) return;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="color:#888; font-size:0.9em; width:45px;">${count + 1}</td>
            <td><strong style="color:#2c3e50; font-size:1.05em;">${item.nombre}</strong></td>
            <td style="font-weight:600;">RD$ ${item.costo.toLocaleString('es-DO')}</td>
            <td class="action-buttons" style="display:flex; gap:4px; align-items:center; white-space:nowrap;">
                <button onclick="editarAnalisisCatalogo(${item.id})" class="btn-action btn-editar" title="Editar">✏️ Editar</button>
                <button onclick="eliminarAnalisisCatalogo(${item.id})" class="btn-action btn-eliminar" title="Eliminar">🗑️ Eliminar</button>
            </td>
        `;
        tbody.appendChild(tr);
        count++;
    });

    document.getElementById('totalCatalogoGygStats').textContent = `${count} análisis en catálogo`;

    if (count === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#999;padding:30px;">No hay análisis que coincidan en el catálogo GyG.</td></tr>`;
    }
}

// Add or edit a catalog entry
function guardarAnalisisCatalogo() {
    const nombre = document.getElementById('nombreAnalisisGyg').value.trim();
    const costoInput = document.getElementById('costoAnalisisGyg').value;
    const costo = parseFloat(costoInput);

    if (!nombre) {
        showToast('Ingrese el nombre del análisis', 'warning');
        return;
    }
    if (isNaN(costo) || costo < 0) {
        showToast('Ingrese un costo válido mayor o igual a 0', 'warning');
        return;
    }

    if (editingCatalogId !== null) {
        // Edit mode
        const idx = gygCatalog.findIndex(item => item.id === editingCatalogId);
        if (idx !== -1) {
            gygCatalog[idx].nombre = nombre;
            gygCatalog[idx].costo = costo;
            showToast('Análisis modificado correctamente');
        }
    } else {
        // New item
        // Check duplication
        const duplicate = gygCatalog.find(item => item.nombre.toLowerCase() === nombre.toLowerCase());
        if (duplicate) {
            showToast('Ya existe un análisis con este nombre en el catálogo', 'warning');
            return;
        }

        const newItem = {
            id: Date.now(),
            nombre: nombre,
            costo: costo
        };
        gygCatalog.push(newItem);
        showToast('Análisis agregado al catálogo GyG');
    }

    localStorage.setItem('gyg_catalogo', JSON.stringify(gygCatalog));
    resetCatalogForm();
    renderCatalogList();
}

function editarAnalisisCatalogo(id) {
    const item = gygCatalog.find(c => c.id === id);
    if (!item) return;

    editingCatalogId = item.id;
    document.getElementById('nombreAnalisisGyg').value = item.nombre;
    document.getElementById('costoAnalisisGyg').value = item.costo;

    document.getElementById('catalogoFormTitle').textContent = '📝 Editar Análisis del Catálogo GyG';
    document.getElementById('guardarAnalisisGygBtn').textContent = 'Guardar Cambios';
    document.getElementById('cancelarAnalisisEditBtn').style.display = 'inline-flex';

    document.getElementById('catalogoFormTitle').scrollIntoView({ behavior: 'smooth' });
}

function eliminarAnalisisCatalogo(id) {
    // Check if security code is set, require permission
    const requireCode = localStorage.getItem('claveAcceso') !== null;
    if (requireCode) {
        verificarClave('Para eliminar análisis del catálogo se requiere la clave de acceso:').then(ok => {
            if (ok) procederAEliminarAnalisis(id);
            else showToast('Acceso denegado / Clave incorrecta', 'error');
        });
    } else {
        procederAEliminarAnalisis(id);
    }
}

function procederAEliminarAnalisis(id) {
    if (!confirm('¿Está seguro de eliminar este análisis del catálogo de GyG?')) return;

    gygCatalog = gygCatalog.filter(item => item.id !== id);
    localStorage.setItem('gyg_catalogo', JSON.stringify(gygCatalog));
    renderCatalogList();
    showToast('Análisis eliminado del catálogo GyG', 'warning');
    if (editingCatalogId === id) resetCatalogForm();
}

function resetCatalogForm() {
    editingCatalogId = null;
    document.getElementById('nombreAnalisisGyg').value = '';
    document.getElementById('costoAnalisisGyg').value = '';
    document.getElementById('catalogoFormTitle').textContent = 'Agregar Análisis a GyG';
    document.getElementById('guardarAnalisisGygBtn').textContent = 'Guardar Análisis';
    document.getElementById('cancelarAnalisisEditBtn').style.display = 'none';
}


// ================= MODAL EDICIÓN GENERAL (Mantenimiento / Reutilizable) =================

function cerrarEditModal() {
    const overlay = document.getElementById('editModalOverlay');
    if (overlay) overlay.style.display = 'none';
}

function abrirEditModal(title, fieldsHtml, onSave) {
    document.getElementById('editModalTitle').textContent = title;
    document.getElementById('editModalFields').innerHTML = fieldsHtml;
    document.getElementById('editModalSaveBtn').onclick = onSave;
    const overlay = document.getElementById('editModalOverlay');
    overlay.style.display = 'flex';
}
