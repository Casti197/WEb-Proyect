import { state } from '../state.js';
import { ui } from '../ui/modals.js';
import { saveItem } from '../apiService.js';
import { updateInventoryTable } from './inventory.js';
import { updateProductGrid } from './sales.js';
import { updatePurchaseProductGrid, updatePurchaseCartUI } from './purchases.js';

window.showProductModal = (id = null) => {
    const p = id ? state.products.find(x => x.id === id) : null;
    const title = p ? 'Editar Producto' : 'Nuevo Producto';
    
    const content = `
        <div class="space-y-4">
            <div>
                <label class="micro-label mb-1 block">Nombre del Producto</label>
                <input type="text" id="p-name" class="input" value="${p?.name || ''}" placeholder="Ej: Cuaderno 100hj...">
            </div>
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="micro-label mb-1 block">Precio Venta</label>
                    <input type="number" id="p-price" class="input" value="${p?.price || ''}" placeholder="0">
                </div>
                <div>
                    <label class="micro-label mb-1 block">Costo Compra</label>
                    <input type="number" id="p-cost" class="input" value="${p?.cost || ''}" placeholder="0">
                </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="micro-label mb-1 block">Categoría</label>
                    <input type="text" id="p-category" class="input" value="${p?.category || 'Papelería'}" placeholder="Categoría...">
                </div>
                <div>
                    <label class="micro-label mb-1 block">Stock Inicial</label>
                    <input type="number" id="p-stock" class="input" value="${p?.stock || 0}" placeholder="0">
                </div>
            </div>
            <div class="flex items-center gap-3 bg-brand-paper p-4 rounded-2xl border border-black/5">
                <input type="checkbox" id="p-track" class="w-5 h-5 rounded-lg border-black/10 text-brand-primary focus:ring-brand-primary" ${p?.trackInventory !== false ? 'checked' : ''}>
                <label for="p-track" class="text-xs font-bold text-brand-dark/60 tracking-tight">Habilitar seguimiento de inventario</label>
            </div>
        </div>
    `;

    ui.details(title, content, [
        { 
            id: 'btn-save-p', 
            text: p ? 'ACTUALIZAR' : 'CREAR Y AGREGAR', 
            class: 'btn-primary', 
            onClick: async () => {
                const data = {
                    id: p?.id || Date.now(),
                    name: document.getElementById('p-name').value,
                    price: parseFloat(document.getElementById('p-price').value) || 0,
                    cost: parseFloat(document.getElementById('p-cost').value) || 0,
                    category: document.getElementById('p-category').value,
                    stock: parseFloat(document.getElementById('p-stock').value) || 0,
                    trackInventory: document.getElementById('p-track').checked,
                    image: p?.image || `https://picsum.photos/seed/${document.getElementById('p-name').value}/400`
                };

                if (!data.name) return ui.alert("Error", "El nombre es obligatorio.");

                try {
                    ui.loading("Guardando...");
                    await saveItem('productos', data);
                    
                    if (p) {
                        const idx = state.products.findIndex(x => x.id === p.id);
                        state.products[idx] = data;
                    } else {
                        state.products.push(data);
                        // Si estamos en compras, agregarlo de una vez al carrito
                        if (state.activeModule === 'purchases') {
                            window.addToPurchaseCart(data.id);
                        }
                    }

                    // Forzar actualización de UI según módulo activo
                    if (state.activeModule === 'inventory') updateInventoryTable();
                    if (state.activeModule === 'sales') updateProductGrid();
                    if (state.activeModule === 'purchases') {
                        updatePurchaseProductGrid();
                        updatePurchaseCartUI();
                    }
                    
                    ui.hideLoading();
                } catch (e) {
                    ui.hideLoading();
                    ui.alert("Error", "No se pudo sincronizar el producto.");
                }
            }
        }
    ]);
};
