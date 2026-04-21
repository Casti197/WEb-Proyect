import { state } from '../state.js';
import { ui } from '../ui/modals.js';
import { getItems, saveItem, deleteItem } from '../apiService.js';

export function renderEntitiesModule(container) {
    const view = document.createElement('div');
    view.className = 'space-y-6 fade-in pb-24 lg:pb-0';
    view.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <span class="micro-label">Gestión de Datos</span>
                <h2 class="heading-editorial">Entidades</h2>
            </div>
            <div class="flex gap-1 bg-white p-1 rounded-2xl shadow-sm border border-black/5 w-full md:w-auto overflow-x-auto no-scrollbar">
                <button id="tab-clientes" class="flex-1 md:flex-none px-4 py-2 rounded-xl text-[10px] font-bold transition-all bg-brand-primary text-brand-dark">Clientes</button>
                <button id="tab-proveedores" class="flex-1 md:flex-none px-4 py-2 rounded-xl text-[10px] font-bold transition-all hover:bg-brand-paper">Proveedores</button>
                <button id="tab-categorias" class="flex-1 md:flex-none px-4 py-2 rounded-xl text-[10px] font-bold transition-all hover:bg-brand-paper">Categorías</button>
            </div>
        </div>

        <div id="entity-crud-container" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Cargado dinámicamente -->
        </div>
    `;
    container.innerHTML = '';
    container.appendChild(view);

    const loadTab = (entity) => {
        ['clientes', 'proveedores', 'categorias'].forEach(t => {
            const btn = document.getElementById(`tab-${t}`);
            if (btn) btn.className = t === entity ? 
                'px-4 py-2 rounded-xl text-[10px] font-bold transition-all bg-brand-dark text-brand-primary shadow-lg' : 
                'px-4 py-2 rounded-xl text-[10px] font-bold transition-all hover:bg-brand-paper text-brand-dark/40';
        });
        renderSubModule(entity);
    };

    document.getElementById('tab-clientes').onclick = () => loadTab('clientes');
    document.getElementById('tab-proveedores').onclick = () => loadTab('proveedores');
    document.getElementById('tab-categorias').onclick = () => loadTab('categorias');

    loadTab('clientes');
}

async function renderSubModule(entity) {
    const container = document.getElementById('entity-crud-container');
    if (!container) return;
    
    container.innerHTML = '<div class="col-span-full text-center py-12 italic text-brand-dark/40">Cargando...</div>';
    
    const items = await getItems(entity);
    const config = {
        clientes: { title: 'Cliente', fields: ['nombre', 'telefono', 'email'], icon: 'user' },
        proveedores: { title: 'Proveedor', fields: ['nombre', 'contacto', 'empresa'], icon: 'truck' },
        categorias: { title: 'Categoría', fields: ['nombre', 'descripcion'], icon: 'tag' }
    }[entity];

    container.innerHTML = `
        <div class="lg:col-span-1">
            <div class="card">
                <h3 class="font-serif-italic text-lg mb-4">Nuevo ${config.title}</h3>
                <form id="entity-form" class="space-y-4">
                    ${config.fields.map(f => `
                        <div>
                            <label class="micro-label mb-1 block capitalize">${f}</label>
                            <input name="${f}" class="input py-2 text-xs" required placeholder="${f}...">
                        </div>
                    `).join('')}
                    <button type="submit" class="btn btn-primary w-full py-2 text-xs">Guardar</button>
                </form>
            </div>
        </div>
        <div class="lg:col-span-2">
            <div class="card min-h-[400px]">
                <h3 class="font-serif-italic text-lg mb-4">Lista de ${config.title}s</h3>
                <div class="space-y-2">
                    ${items.map(item => `
                        <div class="p-3 bg-brand-paper/50 rounded-xl border border-black/5 flex justify-between items-center group">
                            <div class="flex items-center gap-3">
                                <div class="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                                    <i data-lucide="${config.icon}" class="w-4 h-4"></i>
                                </div>
                                <div>
                                    <p class="font-bold text-xs text-brand-dark">${item[config.fields[0]]}</p>
                                    <p class="text-[9px] text-brand-dark/40">${item[config.fields[1]] || ''}</p>
                                </div>
                            </div>
                            <button onclick="window.deleteEntityDirect('${entity}', ${item.id})" class="text-brand-dark/10 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-2">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    `).join('')}
                    ${items.length === 0 ? '<p class="text-center py-10 text-brand-dark/20 italic text-xs">Sin registros</p>' : ''}
                </div>
            </div>
        </div>
    `;

    if (window.lucide) window.lucide.createIcons();

    const form = document.getElementById('entity-form');
    form.onsubmit = async (e) => {
        e.preventDefault();
        const data = { id: Date.now() };
        new FormData(form).forEach((v, k) => data[k] = v);
        
        ui.loading("Guardando...");
        await saveItem(entity, data);
        if (entity === 'clientes') state.clients.push(data);
        if (entity === 'proveedores') state.suppliers.push(data);
        
        ui.hideLoading();
        renderSubModule(entity);
    };
}

window.deleteEntityDirect = async (entity, id) => {
    ui.confirm("Eliminar", "¿Seguro?", async (ok) => {
        if (!ok) return;
        ui.loading("Eliminando...");
        await deleteItem(entity, id);
        if (entity === 'clientes') state.clients = state.clients.filter(c => c.id !== id);
        if (entity === 'proveedores') state.suppliers = state.suppliers.filter(s => s.id !== id);
        ui.hideLoading();
        renderSubModule(entity);
    });
};
