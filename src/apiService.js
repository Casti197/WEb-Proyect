// API Service for MVP 2 - Papel y Luna
// Centraliza todas las peticiones a Google Apps Script

/**
 * CONFIGURACIÓN DE CONEXIÓN (Basada en Guía PDF):
 * 1. Despliega el código de 'google-apps-script.gs' en tu Google Sheet.
 * 2. Pega aquí la URL de la Aplicación Web generada.
 */
const API_URL = "https://script.google.com/macros/s/AKfycbzkUZNzoBr0PTpfdZCjUfIkT8mmSjnrINXChEytKU7zpG3q9vhkFN6AJta7Xszd_DX-tw/exec"; 
export const IS_CONFIGURED = API_URL.includes("/exec");

// Mapeo de campos App <-> Google Sheets (según Guía)
const FIELD_MAPS = {
    productos: {
        toSheet: (item) => ({
            id: item.id,
            nombre: item.name,
            categoría: item.category,
            precio: item.price,
            costo: item.cost,
            stock: item.stock,
            seguimientoInventario: item.trackInventory ? "SÍ" : "NO"
        }),
        fromSheet: (row) => {
            // Helper para buscar campos ignorando acentos y mayúsculas
            const get = (obj, key) => {
                const k = Object.keys(obj).find(x => 
                    x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === 
                    key.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                );
                return obj[k];
            };
            return {
                id: get(row, 'id'),
                name: get(row, 'nombre'),
                category: get(row, 'categoria'),
                price: Number(get(row, 'precio') || 0),
                cost: Number(get(row, 'costo') || 0),
                stock: Number(get(row, 'stock') || 0),
                trackInventory: get(row, 'seguimientoInventario') === "SÍ"
            };
        }
    },
    clientes: {
        toSheet: (item) => ({
            id: item.id,
            nombre: item.nombre,
            telefono: item.telefono,
            correo: item.email
        }),
        fromSheet: (row) => {
            const get = (obj, key) => {
                const k = Object.keys(obj).find(x => x.toLowerCase() === key.toLowerCase());
                return obj[k];
            };
            return {
                id: get(row, 'id'),
                nombre: get(row, 'nombre'),
                telefono: get(row, 'telefono'),
                email: get(row, 'correo')
            };
        }
    },
    ventas: {
        toSheet: (item) => ({
            id: item.id,
            fecha: item.fecha,
            clienteId: item.clienteId,
            metodoPago: item.metodoPago,
            total: item.total,
            itemsJson: item.itemsJson
        }),
        fromSheet: (row) => ({
            id: row.id || row.ID,
            fecha: row.fecha || row.FECHA,
            clienteId: row.clienteid || row.clienteId || row.CLIENTEID,
            metodoPago: row.metodopago || row.metodoPago || row.METODOPAGO,
            total: Number(row.total || row.TOTAL || 0),
            itemsJson: typeof (row.itemsjson || row.itemsJson) === 'string' ? JSON.parse(row.itemsjson || row.itemsJson) : (row.itemsjson || row.itemsJson || [])
        })
    },
    compras: {
        toSheet: (item) => ({
            id: item.id,
            fecha: item.fecha,
            proveedorId: item.proveedorId,
            total: item.total,
            itemsJson: item.itemsJson
        }),
        fromSheet: (row) => ({
            id: row.id || row.ID,
            fecha: row.fecha || row.FECHA,
            proveedorId: row.proveedorid || row.proveedorId || row.PROVEEDORID,
            total: Number(row.total || row.TOTAL || 0),
            itemsJson: typeof (row.itemsjson || row.itemsJson) === 'string' ? JSON.parse(row.itemsjson || row.itemsJson) : (row.itemsjson || row.itemsJson || [])
        })
    },
    proveedores: {
        toSheet: (item) => ({
            id: item.id,
            nombre: item.nombre,
            contacto: item.telefono || item.contacto,
            empresa: item.empresa
        }),
        fromSheet: (row) => {
            const get = (obj, key) => {
                const k = Object.keys(obj).find(x => x.toLowerCase() === key.toLowerCase());
                return obj[k];
            };
            return {
                id: get(row, 'id'),
                nombre: get(row, 'nombre'),
                contacto: get(row, 'contacto'),
                empresa: get(row, 'empresa')
            };
        }
    }
};

// Datos de demostración
const MOCK_DATA = {
    productos: [
        { id: 1, name: 'Cuaderno Rayado', price: 5500, cost: 3200, stock: 15, category: 'Papelería', trackInventory: true },
        { id: 2, name: 'Esfero Negro', price: 1200, cost: 600, stock: 45, category: 'Papelería', trackInventory: true }
    ],
    clientes: [
        { id: 1, nombre: 'Cliente General', telefono: '000', email: 'general@mail.com' }
    ],
    ventas: [],
    compras: [],
    categorias: [{ id: 1, nombre: 'Papelería', descripcion: 'Artículos de oficina' }],
    proveedores: [{ id: 1, nombre: 'Distribuidora Central', contacto: '3001234567', empresa: 'Papeles S.A.' }]
};

export async function getItems(resource) {
    if (!IS_CONFIGURED) return MOCK_DATA[resource] || [];

    try {
        // Petición simple para evitar problemas de CORS
        const response = await fetch(`${API_URL}?resource=${resource}`);
        
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const result = await response.json();
        
        if (result.success && result.data) {
            if (FIELD_MAPS[resource]) {
                return result.data.map(FIELD_MAPS[resource].fromSheet);
            }
            return result.data;
        }
        return [];
    } catch (error) {
        console.error(`Error en getItems(${resource}):`, error);
        // Si el error es de CORS, es casi seguro que la App Web no es pública
        if (error.message.includes('Failed to fetch')) {
            console.warn("Posible error de CORS: Verifica que el Apps Script esté publicado para 'Cualquier persona' (Anyone).");
        }
        return MOCK_DATA[resource] || [];
    }
}

export async function saveItem(resource, data) {
    if (!IS_CONFIGURED) return { success: true, mock: true };

    try {
        const dataToSave = FIELD_MAPS[resource] ? FIELD_MAPS[resource].toSheet(data) : data;

        // IMPORTANTE: Usamos 'text/plain' para evitar el preflight de CORS en Apps Script
        const response = await fetch(`${API_URL}?resource=${resource}`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' }, 
            body: JSON.stringify(dataToSave)
        });
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error(`Error en saveItem(${resource}):`, error);
        throw error;
    }
}

export async function deleteItem(resource, id) {
    if (!IS_CONFIGURED) return { success: true, mock: true };

    try {
        const response = await fetch(`${API_URL}?resource=${resource}&action=delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' }, 
            body: JSON.stringify({ id })
        });
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error(`Error en deleteItem(${resource}):`, error);
        throw error;
    }
}
