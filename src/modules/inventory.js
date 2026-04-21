import { state } from '../state.js';
import { ui } from '../ui/modals.js';
import { deleteItem } from '../apiService.js';

export function renderInventoryModule(container) {
    const view = document.createElement('div');
    view.className = 'fade-in pb-24 lg:pb-0';
    view.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
                <span class="micro-label">Gestión de Existencias</span>
                <h2 class="heading-editorial">Inventario Maestro</h2>
            </div>
            <div class="flex gap-3">
                <button id="btn-new-product" class="btn btn-primary text-xs px-6">
                    <i data-lucide="plus" class="w-4 h-4"></i> Nuevo Producto
                </button>
            </div>
        </div>

        <div class="card overflow-hidden no-scrollbar">
            <div class="overflow-x-auto">
                <table class="w-full text-left">
                    <thead>
                        <tr class="bg-brand-paper/50">
                            <th class="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-brand-dark/40">Producto</th>
                            <th class="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-brand-dark/40">Categoría</th>
                            <th class="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-brand-dark/40">Precio</th>
                            <th class="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-brand-dark/40">Stock</th>
                            <th class="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-brand-dark/40">Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="inventory-table-body" class="divide-y divide-black/5"></tbody>
                </table>
            </div>
        </div>
    `;
    container.innerHTML = '';
    container.appendChild(view);
    
    document.getElementById('btn-new-product')?.addEventListener('click', () => window.showProductModal());
    updateInventoryTable();
}

export function updateInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    if (!tbody) return;

    tbody.innerHTML = state.products.map(p => `
        <tr class="hover:bg-brand-paper/30 transition-colors group">
            <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-xl overflow-hidden bg-brand-paper">
                        <img src="${p.image || `https://picsum.photos/seed/${p.name}/100`}" class="w-full h-full object-cover">
                    </div>
                    <div>
                        <p class="font-bold text-sm text-brand-dark">${p.name}</p>
                        <p class="text-[10px] font-mono text-brand-dark/20">${p.internalCode || 'S/C'}</p>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4">
                <span class="text-[10px] font-bold uppercase tracking-tight text-brand-dark/40">${p.category || 'General'}</span>
            </td>
            <td class="px-6 py-4 font-bold text-sm text-brand-dark">$${p.price.toLocaleString()}</td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-full text-[10px] font-bold ${p.stock <= 5 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}">
                    ${p.stock} UDS
                </span>
            </td>
            <td class="px-6 py-4">
                <div class="flex gap-2">
                    <button onclick="window.showProductModal(${p.id})" class="p-2 hover:bg-brand-primary/20 text-brand-dark/40 hover:text-brand-dark rounded-xl transition-all">
                        <i data-lucide="edit-3" class="w-4 h-4"></i>
                    </button>
                    <button onclick="window.deleteProduct(${p.id})" class="p-2 hover:bg-red-50 text-brand-dark/10 hover:text-red-500 rounded-xl transition-all">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
    if (window.lucide) window.lucide.createIcons();
}

window.deleteProduct = (id) => {
    ui.confirm("Eliminar Producto", "¿Estás seguro de que deseas eliminar este producto del catálogo?", async (confirmed) => {
        if (!confirmed) return;
        try {
            ui.loading("Eliminando...");
            await deleteItem('productos', id);
            state.products = state.products.filter(p => p.id !== id);
            updateInventoryTable();
            ui.hideLoading();
        } catch (e) {
            ui.hideLoading();
            ui.alert("Error", "No se pudo eliminar el producto.");
        }
    });
};
