import './style.css';
import { state } from './state.js';
import { setupNavigation } from './ui/navigation.js';
import { getItems } from './apiService.js';
import { ui } from './ui/modals.js';

// Importar todos los módulos globales
import './modules/productModal.js';
import './modules/invoices.js';

async function init() {
    try {
        ui.loading("Sincronizando con la nube...");
        
        // Cargar datos iniciales
        const [products, clients, suppliers] = await Promise.all([
            getItems('productos'),
            getItems('clientes'),
            getItems('proveedores')
        ]);

        state.products = products;
        state.clients = clients;
        state.suppliers = suppliers;

        ui.hideLoading();
        
        // Configurar navegación y renderizado inicial
        setupNavigation();
        
        console.log("Aplicación inicializada con éxito");
    } catch (error) {
        console.error("Error al inicializar la aplicación:", error);
        ui.hideLoading();
        ui.alert("Error de Conexión", "No se pudo sincronizar con Google Sheets. Revisa la configuración de la API.");
        
        // Fallback: Si falla la API, usar estado vacío e intentar navegar
        setupNavigation();
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', init);
