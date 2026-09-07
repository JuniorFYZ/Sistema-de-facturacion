// Configuration page logic
// NOTE: verificarClave, showToast, hashText come from utils.js

function safeParseLocalStorage(key, fallback) {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    try {
        return JSON.parse(item);
    } catch (e) {
        console.error(`Error al parsear la clave de localStorage "${key}":`, e);
        return fallback;
    }
}

function initConfiguracion() {
    cargarConfigActual();
    actualizarEstadoClave();

    document.getElementById('guardarConfigBtn').addEventListener('click', guardarConfiguracion);
    document.getElementById('guardarClaveBtn').addEventListener('click', guardarClave);
    document.getElementById('quitarClaveBtn').addEventListener('click', quitarClave);
    document.getElementById('exportarBtn').addEventListener('click', exportarDatos);
    document.getElementById('importarInput').addEventListener('change', importarDatos);
}

function cargarConfigActual() {
    const config = safeParseLocalStorage('configuracion', {});
    document.getElementById('configRNC').value = config.rnc || '';
    document.getElementById('configTelefono').value = config.telefono || '';
    document.getElementById('configDireccion').value = config.direccion || '';
    document.getElementById('configPiePagina').value = config.piePagina || '';

    // Configuración de Impresión
    const formatSelect = document.getElementById('configFormatoImpresion');
    const anchoSelect = document.getElementById('configAnchoTermico');
    const anchoGroup = document.getElementById('groupAnchoTermico');

    formatSelect.value = config.formatoImpresion || 'estandar';
    anchoSelect.value = config.anchoTermico || '80mm';

    anchoGroup.style.display = formatSelect.value === 'termico' ? 'block' : 'none';
    formatSelect.addEventListener('change', function() {
        anchoGroup.style.display = this.value === 'termico' ? 'block' : 'none';
    });

    // Configuración de Temas
    const temaSelect = document.getElementById('configTema');
    const coloresSec = document.getElementById('coloresPersonalizadosSec');

    temaSelect.value = config.tema || 'defecto';
    coloresSec.style.display = temaSelect.value === 'personalizado' ? 'block' : 'none';
    temaSelect.addEventListener('change', function() {
        coloresSec.style.display = this.value === 'personalizado' ? 'block' : 'none';
    });

    const cp = config.coloresPersonalizados || {};
    document.getElementById('colorAcento').value = cp.accent || '#2563eb';
    document.getElementById('colorAcentoHover').value = cp.accentHover || '#1d4ed8';
    document.getElementById('colorPrimary').value = cp.primary || '#0f172a';
    document.getElementById('colorTexto').value = cp.textPrimary || '#1e293b';
    document.getElementById('colorBgStart').value = cp.bgGradientStart || '#0f172a';
    document.getElementById('colorBgEnd').value = cp.bgGradientEnd || '#1e293b';
    document.getElementById('colorCard').value = cp.cardBg || '#ffffff';
    document.getElementById('colorBorder').value = cp.borderColor || '#cbd5e1';
}

function guardarConfiguracion() {
    const config = {
        rnc: document.getElementById('configRNC').value.trim(),
        telefono: document.getElementById('configTelefono').value.trim(),
        direccion: document.getElementById('configDireccion').value.trim(),
        piePagina: document.getElementById('configPiePagina').value.trim(),
        formatoImpresion: document.getElementById('configFormatoImpresion').value,
        anchoTermico: document.getElementById('configAnchoTermico').value,
        tema: document.getElementById('configTema').value,
        coloresPersonalizados: {
            accent: document.getElementById('colorAcento').value,
            accentHover: document.getElementById('colorAcentoHover').value,
            primary: document.getElementById('colorPrimary').value,
            textPrimary: document.getElementById('colorTexto').value,
            bgGradientStart: document.getElementById('colorBgStart').value,
            bgGradientEnd: document.getElementById('colorBgEnd').value,
            cardBg: document.getElementById('colorCard').value,
            borderColor: document.getElementById('colorBorder').value
        }
    };
    localStorage.setItem('configuracion', JSON.stringify(config));
    if (typeof aplicarTema === 'function') {
        aplicarTema();
    }
    showToast('Configuración guardada exitosamente');
}

function actualizarEstadoClave() {
    const clave = localStorage.getItem('claveAcceso');
    const statusEl = document.getElementById('claveStatus');
    if (clave) {
        statusEl.textContent = '🔒 Clave de acceso activa';
        statusEl.style.color = '#27ae60';
    } else {
        statusEl.textContent = '🔓 Sin clave de acceso (cualquiera puede eliminar/modificar)';
        statusEl.style.color = '#e67e22';
    }
}

async function guardarClave() {
    const clave = document.getElementById('configClave').value;
    const confirmar = document.getElementById('configClaveConfirm').value;

    if (!clave) {
        showToast('Ingrese una clave', 'warning');
        return;
    }
    if (clave !== confirmar) {
        showToast('Las claves no coinciden', 'error');
        return;
    }

    const hash = await hashText(clave);
    localStorage.setItem('claveAcceso', hash);
    document.getElementById('configClave').value = '';
    document.getElementById('configClaveConfirm').value = '';
    actualizarEstadoClave();
    showToast('Clave guardada exitosamente (cifrada con SHA-256)');
}

async function quitarClave() {
    const claveActual = localStorage.getItem('claveAcceso');
    if (claveActual) {
        const input = prompt('Ingrese la clave actual para desactivarla:');
        if (input === null) return;

        let ok = false;
        if (/^[a-f0-9]{64}$/.test(claveActual)) {
            ok = await hashText(input) === claveActual;
        } else {
            ok = input === claveActual;
        }

        if (!ok) {
            showToast('Clave incorrecta', 'error');
            return;
        }
    }
    localStorage.removeItem('claveAcceso');
    actualizarEstadoClave();
    showToast('Clave de acceso eliminada');
}

function exportarDatos() {
    try {
        const data = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            facturas: safeParseLocalStorage('facturas', []),
            catalogo: safeParseLocalStorage('catalogo', {}),
            configuracion: safeParseLocalStorage('configuracion', {}),
            entregas: safeParseLocalStorage('entregas', {}),
            pacientes: safeParseLocalStorage('pacientes', []),
            gastos: safeParseLocalStorage('gastos', []),
            registroCaja: safeParseLocalStorage('registroCaja', []),
            gyg_catalogo: safeParseLocalStorage('gyg_catalogo', []),
            gyg_envios: safeParseLocalStorage('gyg_envios', [])
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const today = new Date().toISOString().split('T')[0];
        a.href = url;
        a.download = `backup_laboratorio_${today}.json`;
        a.click();
        URL.revokeObjectURL(url);

        document.getElementById('backupStatus').textContent = `✅ Datos exportados: ${today}`;
        document.getElementById('backupStatus').style.color = '#27ae60';
        showToast('Datos exportados correctamente');
    } catch (err) {
        showToast('Error al exportar datos: ' + err.message, 'error');
    }
}

function importarDatos(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        try {
            const data = JSON.parse(event.target.result);

            if (!data.facturas && !data.catalogo && !data.configuracion && !data.gastos && !data.registroCaja) {
                showToast('Archivo no válido: no contiene datos reconocidos', 'error');
                return;
            }

            // Contar abonos dentro de las facturas para mostrarlos
            let totalAbonos = 0;
            if (data.facturas && Array.isArray(data.facturas)) {
                data.facturas.forEach(f => {
                    if (f.abonos && Array.isArray(f.abonos)) {
                        totalAbonos += f.abonos.length;
                    }
                });
            }

            const msg = `Se van a importar:\n` +
                `• ${(data.facturas || []).length} facturas (incluye ${totalAbonos} abonos)\n` +
                `• ${Object.keys(data.catalogo || {}).length} análisis en catálogo\n` +
                `• ${(data.gyg_catalogo || []).length} análisis en catálogo GyG\n` +
                `• ${(data.gyg_envios || []).length} envíos a Santiago (GyG)\n` +
                `• ${(data.gastos || []).length} gastos\n` +
                `• ${(data.registroCaja || []).length} registros de caja\n` +
                `• Configuración corporativa\n\n` +
                `⚠️ Esto REEMPLAZARÁ todos los datos actuales. ¿Continuar?`;

            if (!confirm(msg)) return;

            if (data.facturas) localStorage.setItem('facturas', JSON.stringify(data.facturas));
            if (data.catalogo) localStorage.setItem('catalogo', JSON.stringify(data.catalogo));
            if (data.configuracion) localStorage.setItem('configuracion', JSON.stringify(data.configuracion));
            if (data.entregas) localStorage.setItem('entregas', JSON.stringify(data.entregas));
            if (data.pacientes) localStorage.setItem('pacientes', JSON.stringify(data.pacientes));
            if (data.gastos) localStorage.setItem('gastos', JSON.stringify(data.gastos));
            if (data.registroCaja) localStorage.setItem('registroCaja', JSON.stringify(data.registroCaja));
            if (data.gyg_catalogo) localStorage.setItem('gyg_catalogo', JSON.stringify(data.gyg_catalogo));
            if (data.gyg_envios) localStorage.setItem('gyg_envios', JSON.stringify(data.gyg_envios));

            cargarConfigActual();
            document.getElementById('backupStatus').textContent = '✅ Datos importados exitosamente';
            document.getElementById('backupStatus').style.color = '#27ae60';
            showToast('Datos importados exitosamente');
        } catch (err) {
            showToast('Error al leer el archivo: ' + err.message, 'error');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}

document.addEventListener('DOMContentLoaded', initConfiguracion);
