// utils.js — Shared utilities for the Billing System

// ===== SHA-256 Hashing =====
async function hashText(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Verify access password (SHA-256 aware, backward-compatible with legacy plain-text)
async function verificarClave(mensaje) {
    const claveGuardada = localStorage.getItem('claveAcceso');
    if (!claveGuardada) return true; // No password set → allow
    const input = prompt(mensaje || 'Ingrese la clave de acceso:');
    if (input === null) return false; // User cancelled

    // Detect if stored value is SHA-256 hash (64 lowercase hex chars)
    if (/^[a-f0-9]{64}$/.test(claveGuardada)) {
        const inputHash = await hashText(input);
        return inputHash === claveGuardada;
    } else {
        // Legacy plain-text — auto-upgrade to hash on correct login
        if (input === claveGuardada) {
            const newHash = await hashText(input);
            localStorage.setItem('claveAcceso', newHash);
            return true;
        }
        return false;
    }
}

// ===== Toast Notifications =====
function showToast(message, type = 'success') {
    const existing = document.getElementById('sysToast');
    if (existing) existing.remove();

    if (!document.getElementById('toastStyles')) {
        const style = document.createElement('style');
        style.id = 'toastStyles';
        style.textContent = `
            @keyframes toastIn  { from { transform: translateX(110%); opacity:0; } to { transform: translateX(0); opacity:1; } }
            @keyframes toastOut { from { transform: translateX(0); opacity:1; } to { transform: translateX(110%); opacity:0; } }
            .sortable { cursor: pointer; user-select: none; }
            .sortable:hover { background: rgba(255,255,255,0.15); }
        `;
        document.head.appendChild(style);
    }

    const colors = { success: '#27ae60', error: '#e74c3c', warning: '#f39c12', info: '#2980b9' };
    const icons  = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

    const toast = document.createElement('div');
    toast.id = 'sysToast';
    toast.style.cssText = `
        position:fixed; bottom:28px; right:28px; z-index:99999;
        background:${colors[type] || colors.info}; color:#fff;
        padding:13px 18px; border-radius:10px;
        font-size:0.92rem; font-weight:500;
        box-shadow:0 4px 16px rgba(0,0,0,0.22);
        display:flex; align-items:center; gap:10px; max-width:360px;
        animation: toastIn 0.3s ease;
    `;
    toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 320);
    }, 3200);
}

// ===== Date Formatting =====
// Converts "2026-03-02" to "02 Mar 2026"
const MESES_ES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
function formatFecha(fechaStr) {
    if (!fechaStr || fechaStr === 'Sin fecha') return fechaStr || 'Sin fecha';
    const parts = fechaStr.split('-');
    if (parts.length !== 3) return fechaStr;
    const [y, m, d] = parts;
    const mesIdx = parseInt(m, 10) - 1;
    if (mesIdx < 0 || mesIdx > 11) return fechaStr;
    return `${d} ${MESES_ES[mesIdx]} ${y}`;
}

// ===== Pending display: returns "—" when zero ====
function formatPendiente(val) {
    const n = parseFloat(val) || 0;
    if (n <= 0) return `<span style="color:#bbb;">—</span>`;
    return `<span style="color:#d9534f;font-weight:bold;">RD$ ${n.toLocaleString('es-DO')}</span>`;
}

// ===== Local Date String (YYYY-MM-DD) avoiding UTC timezone shift =====
function getLocalDateString(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

// ===== Theme Color Switcher & Customizer =====
function aplicarTema() {
    let config = {};
    try {
        config = JSON.parse(localStorage.getItem('configuracion') || '{}');
    } catch (e) {
        console.error('Error al parsear configuracion para aplicar tema:', e);
    }

    const tema = config.tema || 'defecto';
    const coloresPersonalizados = config.coloresPersonalizados || {};

    const presetColors = {
        defecto: {
            accent: '#2563eb',
            accentHover: '#1d4ed8',
            accentGlow: 'rgba(37, 99, 235, 0.15)',
            primary: '#0f172a',
            primaryHover: '#1e293b',
            textPrimary: '#1e293b',
            textSecondary: '#475569',
            textMuted: '#64748b',
            bgGradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            cardBg: 'rgba(255, 255, 255, 0.95)',
            cardBgSolid: '#ffffff',
            wellBg: '#f8fafc',
            borderColor: '#cbd5e1'
        },
        light: {
            accent: '#3b82f6',
            accentHover: '#2563eb',
            accentGlow: 'rgba(59, 130, 246, 0.15)',
            primary: '#1e293b',
            primaryHover: '#334155',
            textPrimary: '#0f172a',
            textSecondary: '#334155',
            textMuted: '#64748b',
            bgGradient: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%)',
            cardBg: '#ffffff',
            cardBgSolid: '#ffffff',
            wellBg: '#f8fafc',
            borderColor: '#cbd5e1'
        },
        gray: {
            accent: '#4b5563',
            accentHover: '#374151',
            accentGlow: 'rgba(75, 85, 99, 0.15)',
            primary: '#1f2937',
            primaryHover: '#111827',
            textPrimary: '#111827',
            textSecondary: '#4b5563',
            textMuted: '#9ca3af',
            bgGradient: 'linear-gradient(135deg, #f3f4f6 0%, #9ca3af 100%)',
            cardBg: '#ffffff',
            cardBgSolid: '#ffffff',
            wellBg: '#f3f4f6',
            borderColor: '#cbd5e1'
        },
        emerald: {
            accent: '#059669',
            accentHover: '#047857',
            accentGlow: 'rgba(5, 150, 105, 0.15)',
            primary: '#064e3b',
            primaryHover: '#065f46',
            textPrimary: '#064e3b',
            textSecondary: '#0f766e',
            textMuted: '#64748b',
            bgGradient: 'linear-gradient(135deg, #ecfdf5 0%, #a7f3d0 100%)',
            cardBg: '#ffffff',
            cardBgSolid: '#ffffff',
            wellBg: '#f0fdf4',
            borderColor: '#a7f3d0'
        },
        purple: {
            accent: '#7c3aed',
            accentHover: '#6d28d9',
            accentGlow: 'rgba(124, 58, 237, 0.15)',
            primary: '#4c1d95',
            primaryHover: '#5b21b6',
            textPrimary: '#1e1b4b',
            textSecondary: '#4338ca',
            textMuted: '#64748b',
            bgGradient: 'linear-gradient(135deg, #faf5ff 0%, #e9d5ff 100%)',
            cardBg: '#ffffff',
            cardBgSolid: '#ffffff',
            wellBg: '#f5f3ff',
            borderColor: '#e9d5ff'
        },
        dark: {
            accent: '#3b82f6',
            accentHover: '#60a5fa',
            accentGlow: 'rgba(59, 130, 246, 0.25)',
            primary: '#38bdf8',
            primaryHover: '#0284c7',
            textPrimary: '#f8fafc',
            textSecondary: '#cbd5e1',
            textMuted: '#64748b',
            bgGradient: 'linear-gradient(135deg, #090d16 0%, #0f172a 100%)',
            cardBg: 'rgba(15, 23, 42, 0.95)',
            cardBgSolid: '#1e293b',
            wellBg: '#0f172a',
            borderColor: 'rgba(255,255,255,0.15)'
        }
    };

    let activeColors = { ...(presetColors[tema] || presetColors.defecto) };

    if (tema === 'personalizado') {
        if (coloresPersonalizados.accent) activeColors.accent = coloresPersonalizados.accent;
        if (coloresPersonalizados.accentHover) activeColors.accentHover = coloresPersonalizados.accentHover;
        if (coloresPersonalizados.primary) activeColors.primary = coloresPersonalizados.primary;
        if (coloresPersonalizados.textPrimary) activeColors.textPrimary = coloresPersonalizados.textPrimary;
        if (coloresPersonalizados.bgGradientStart && coloresPersonalizados.bgGradientEnd) {
            activeColors.bgGradient = `linear-gradient(135deg, ${coloresPersonalizados.bgGradientStart} 0%, ${coloresPersonalizados.bgGradientEnd} 100%)`;
        }
        if (coloresPersonalizados.cardBg) activeColors.cardBg = coloresPersonalizados.cardBg;
        if (coloresPersonalizados.borderColor) activeColors.borderColor = coloresPersonalizados.borderColor;
        activeColors.accentGlow = hexToRgba(activeColors.accent, 0.15);
        activeColors.wellBg = hexToRgba(activeColors.primary, 0.05);
        activeColors.cardBgSolid = activeColors.cardBg;
    }

    const root = document.documentElement;
    root.style.setProperty('--accent-color', activeColors.accent);
    root.style.setProperty('--accent-hover', activeColors.accentHover);
    root.style.setProperty('--accent-glow', activeColors.accentGlow);
    root.style.setProperty('--primary-color', activeColors.primary);
    root.style.setProperty('--primary-hover', activeColors.primaryHover || activeColors.primary);
    root.style.setProperty('--text-primary', activeColors.textPrimary);
    root.style.setProperty('--text-secondary', activeColors.textSecondary || '#475569');
    root.style.setProperty('--text-muted', activeColors.textMuted || '#64748b');
    root.style.setProperty('--border-color', activeColors.borderColor);
    root.style.setProperty('--card-bg', activeColors.cardBg);
    root.style.setProperty('--card-bg-solid', activeColors.cardBgSolid);
    root.style.setProperty('--well-bg', activeColors.wellBg);
    root.style.setProperty('--bg-gradient', activeColors.bgGradient);
}

function hexToRgba(hex, alpha) {
    hex = hex.replace('#', '');
    if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function normalizeStr(str) {
    if (!str) return '';
    return str.toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Apply immediately to prevent layout flashes
aplicarTema();
document.addEventListener('DOMContentLoaded', aplicarTema);

