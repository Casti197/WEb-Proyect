import { state } from '../state.js';
import { ui } from '../ui/modals.js';
import { getItems } from '../apiService.js';

export function renderHistoryModule(container) {
    const view = document.createElement('div');
    view.className = 'fade-in pb-24 lg:pb-0';
    view.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
                <span class="micro-label">Registro de Actividad</span>
                <h2 class="heading-editorial">Historial de Operaciones</h2>
            </div>
            <div class="flex bg-white p-1 rounded-2xl shadow-sm border border-black/5">
                <button id="tab-sales" class="px-6 py-2 rounded-xl text-xs font-bold transition-all bg-brand-primary text-brand-dark">Ventas</button>
                <button id="tab-purchases" class="px-6 py-2 rounded-xl text-xs font-bold transition-all text-brand-dark/40 hover:text-brand-dark">Compras</button>
            </div>
        </div>
        <div id="history-content" class="grid gap-4"></div>
    `;
    container.innerHTML = '';
    container.appendChild(view);

    let activeHistoryTab = 'sales';

    const render = async () => {
        const content = document.getElementById('history-content');
        content.innerHTML = '<div class="col-span-full py-20 flex flex-col items-center gap-4"><div class="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div><p class="text-[10px] font-bold uppercase tracking-widest text-brand-dark/40">Cargando registros...</p></div>';
        
        if (activeHistoryTab === 'sales') {
            const sales = await getItems('ventas');
            content.innerHTML = sales.length === 0 ? '<p class="col-span-full text-center py-20 text-brand-dark/20 italic">No hay ventas registradas</p>' : 
                sales.sort((a,b) => b.id - a.id).map(s => `
                <div class="card flex items-center justify-between group hover:border-brand-primary transition-all p-5 relative overflow-hidden cursor-pointer" onclick="window.showInvoice('${s.id}')">
                    <div class="absolute top-0 right-0 w-24 h-24 bg-brand-primary/5 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110"></div>
                    <div class="flex items-center gap-5 relative">
                        <div class="w-12 h-12 rounded-2xl bg-brand-paper flex items-center justify-center text-brand-primary shadow-inner">
                            <i data-lucide="receipt" class="w-6 h-6"></i>
                        </div>
                        <div>
                            <p class="font-bold text-brand-dark">Ticket #${s.id.toString().slice(-6)}</p>
                            <p class="text-[10px] text-brand-dark/40 font-medium">${s.fecha}</p>
                        </div>
                    </div>
                    <div class="text-right relative">
                        <p class="text-xs font-bold text-brand-dark/40 uppercase tracking-tighter mb-1">${s.metodoPago}</p>
                        <p class="text-xl font-bold text-brand-primary">$${s.total.toLocaleString()}</p>
                    </div>
                </div>`).join('');
        } else {
            const purchases = await getItems('compras');
            content.innerHTML = purchases.length === 0 ? '<p class="col-span-full text-center py-20 text-brand-dark/20 italic">No hay compras registradas</p>' : 
                purchases.sort((a,b) => b.id - a.id).map(p => `
                <div class="card flex items-center justify-between group hover:border-brand-primary transition-all p-5 relative overflow-hidden cursor-pointer" onclick="window.showPurchaseDoc('${p.id}')">
                    <div class="absolute top-0 right-0 w-24 h-24 bg-brand-primary/5 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110"></div>
                    <div class="flex items-center gap-5 relative">
                        <div class="w-12 h-12 rounded-2xl bg-brand-paper flex items-center justify-center text-brand-primary shadow-inner">
                            <i data-lucide="truck" class="w-6 h-6"></i>
                        </div>
                        <div>
                            <p class="font-bold text-brand-dark">Entrada #${p.id.toString().slice(-6)}</p>
                            <p class="text-[10px] text-brand-dark/40 font-medium">${p.fecha}</p>
                        </div>
                    </div>
                    <div class="text-right relative">
                        <p class="text-xs font-bold text-brand-dark/40 uppercase tracking-tighter mb-1">Inversión</p>
                        <p class="text-xl font-bold text-brand-primary">$${p.total.toLocaleString()}</p>
                    </div>
                </div>`).join('');
        }
        if (window.lucide) window.lucide.createIcons();
    };

    document.getElementById('tab-sales').addEventListener('click', (e) => {
        activeHistoryTab = 'sales';
        e.target.className = 'px-6 py-2 rounded-xl text-xs font-bold transition-all bg-brand-primary text-brand-dark';
        document.getElementById('tab-purchases').className = 'px-6 py-2 rounded-xl text-xs font-bold transition-all text-brand-dark/40 hover:text-brand-dark';
        render();
    });

    document.getElementById('tab-purchases').addEventListener('click', (e) => {
        activeHistoryTab = 'purchases';
        e.target.className = 'px-6 py-2 rounded-xl text-xs font-bold transition-all bg-brand-primary text-brand-dark';
        document.getElementById('tab-sales').className = 'px-6 py-2 rounded-xl text-xs font-bold transition-all text-brand-dark/40 hover:text-brand-dark';
        render();
    });

    render();
}
