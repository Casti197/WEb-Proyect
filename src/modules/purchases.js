import { state } from '../state.js';
import { ui } from '../ui/modals.js';
import { getItems, saveItem } from '../apiService.js';

export function renderPurchasesModule(container) {
    const view = document.createElement('div');
    view.className = 'grid grid-cols-1 lg:grid-cols-3 gap-6 fade-in pb-24 lg:pb-0';
    view.innerHTML = `
        <div class="lg:col-span-2 space-y-8">
            <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <span class="micro-label">Gestión de Abastecimiento</span>
                    <h2 class="heading-editorial">Registro de Compras</h2>
                </div>
                <div class="search-container-modern w-full md:w-72">
                    <i data-lucide="search"></i>
                    <input type="text" id="purchase-search-input" placeholder="Buscar productos para comprar..." value="${state.purchasesSearchTerm}">
                </div>
            </div>

            <div id="purchase-quick-view" class="bg-brand-primary/10 rounded-2xl p-4 flex items-center gap-4 overflow-x-auto no-scrollbar hidden border border-brand-primary/20">
                <div class="flex-shrink-0 bg-brand-primary text-brand-dark px-3 py-1 rounded-full text-[10px] font-bold uppercase">En Orden</div>
                <div id="quick-view-items" class="flex gap-2 items-center"></div>
            </div>

            <div id="purchase-product-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"></div>

            <button id="mobile-view-order" onclick="document.getElementById('purchase-cart-items').scrollIntoView({behavior: 'smooth'})" class="lg:hidden fixed bottom-24 right-6 bg-brand-dark text-brand-primary p-4 rounded-full shadow-2xl z-40 flex items-center gap-2 transform active:scale-90 transition-all hidden">
                <i data-lucide="shopping-cart" class="w-6 h-6"></i>
                <span id="mobile-order-count" class="bg-brand-primary text-brand-dark text-[10px] font-bold px-2 py-0.5 rounded-full">0</span>
            </button>
        </div>

        <div class="lg:col-span-1">
            <div class="card lg:sticky lg:top-24 flex flex-col h-auto lg:h-[calc(100vh-160px)]">
                <div class="flex justify-between items-center mb-6">
                    <div>
                        <span class="micro-label">Orden de Compra</span>
                        <h3 class="font-serif-italic text-lg">Productos a Comprar</h3>
                    </div>
                    <button id="clear-purchase-cart" class="text-brand-dark/20 hover:text-red-500 transition-colors p-2 rounded-xl hover:bg-red-50" title="Vaciar lista">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>

                <div id="purchase-cart-items" class="flex-1 overflow-y-auto no-scrollbar space-y-4 mb-8"></div>

                <div class="pt-6 border-t border-black/5 space-y-4">
                    <div class="space-y-3">
                        <label class="micro-label block">Seleccionar Proveedor</label>
                        <select id="purchase-supplier-select" class="input py-2 text-xs">
                            <option value="">-- Seleccionar Proveedor --</option>
                            ${state.suppliers.map(s => `<option value="${s.id}">${s.nombre} (${s.empresa || ''})</option>`).join('')}
                        </select>
                    </div>

                    <div class="flex justify-between items-center py-2">
                        <span class="text-xl font-serif italic">Inversión Total</span>
                        <span id="purchase-cart-total" class="text-3xl font-bold text-brand-primary">$0</span>
                    </div>

                    <button id="btn-finalize-purchase" class="btn btn-primary w-full py-4 text-sm tracking-widest shadow-xl">
                        <i data-lucide="package-plus" class="w-5 h-5"></i> REGISTRAR COMPRA
                    </button>
                </div>
            </div>
        </div>
    `;
    container.innerHTML = '';
    container.appendChild(view);
    if (window.lucide) window.lucide.createIcons();

    document.getElementById('purchase-search-input')?.addEventListener('input', (e) => {
        state.purchasesSearchTerm = e.target.value;
        updatePurchaseProductGrid();
    });

    document.getElementById('btn-finalize-purchase')?.addEventListener('click', finalizePurchase);
    document.getElementById('clear-purchase-cart')?.addEventListener('click', () => {
        state.purchaseCart = [];
        updatePurchaseCartUI();
    });

    updatePurchaseProductGrid();
    updatePurchaseCartUI();
}

export function updatePurchaseProductGrid() {
    const grid = document.getElementById('purchase-product-grid');
    if (!grid) return;
    const filtered = state.products.filter(p => 
        p.name.toLowerCase().includes(state.purchasesSearchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(state.purchasesSearchTerm.toLowerCase()) ||
        (p.internalCode && p.internalCode.toLowerCase().includes(state.purchasesSearchTerm.toLowerCase()))
    );

    let html = `
        <div class="card group border-dashed border-2 border-brand-primary/30 flex flex-col items-center justify-center py-8 hover:bg-brand-primary/5 cursor-pointer transition-all" onclick="window.showProductModal()">
            <div class="w-12 h-12 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <i data-lucide="plus-circle" class="w-6 h-6"></i>
            </div>
            <p class="font-bold text-brand-dark/60 text-sm">Nuevo Producto</p>
        </div>
    `;

    html += filtered.map(p => `
        <div class="card group hover:scale-[1.02] active:scale-95 cursor-pointer transition-all" onclick="window.addToPurchaseCart(${p.id})">
            <div class="flex justify-between items-start mb-4">
                <span class="text-[9px] font-mono bg-brand-paper px-2 py-0.5 rounded border border-black/5 text-brand-dark/40 uppercase">${p.category}</span>
                <span class="text-[9px] font-bold text-brand-dark/20 uppercase tracking-widest">${p.internalCode || ''}</span>
            </div>
            <h3 class="font-bold text-brand-dark leading-tight mb-1 group-hover:text-brand-primary transition-colors">${p.name}</h3>
            <p class="text-lg font-bold text-brand-dark/60">$${p.cost?.toLocaleString() || '0'} <span class="text-[10px] font-normal italic">(Costo actual)</span></p>
            <div class="mt-4 flex items-center justify-between">
                <span class="text-[10px] font-bold ${p.stock <= 5 ? 'text-red-500' : 'text-green-600'}">STOCK: ${p.stock}</span>
                <div class="w-8 h-8 rounded-full bg-brand-paper flex items-center justify-center group-hover:bg-brand-primary group-hover:text-brand-dark transition-all">
                    <i data-lucide="plus" class="w-4 h-4"></i>
                </div>
            </div>
        </div>
    `).join('');

    grid.innerHTML = html;
    if (window.lucide) window.lucide.createIcons();
}

window.addToPurchaseCart = (productId) => {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    const existing = state.purchaseCart.find(item => item.id === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        state.purchaseCart.push({ ...product, quantity: 1, purchaseCost: product.cost || 0 });
    }
    updatePurchaseCartUI();
};

export function updatePurchaseCartUI() {
    const container = document.getElementById('purchase-cart-items');
    const totalEl = document.getElementById('purchase-cart-total');
    const quickView = document.getElementById('purchase-quick-view');
    const quickItems = document.getElementById('quick-view-items');
    const mobileBtn = document.getElementById('mobile-view-order');
    const mobileCount = document.getElementById('mobile-order-count');
    
    if (!container || !totalEl) return;

    if (state.purchaseCart.length === 0) {
        container.innerHTML = '<p class="text-center text-slate-400 py-8 text-sm italic">Sin productos en la orden</p>';
        totalEl.innerText = '$0';
        if (quickView) quickView.classList.add('hidden');
        if (mobileBtn) mobileBtn.classList.add('hidden');
        return;
    }

    if (quickView) {
        quickView.classList.remove('hidden');
        quickItems.innerHTML = state.purchaseCart.map(item => `
            <div class="bg-white/50 px-3 py-1.5 rounded-xl border border-black/5 flex items-center gap-2 whitespace-nowrap animate-in fade-in zoom-in duration-300">
                <span class="text-xs font-bold text-brand-dark">${item.name}</span>
                <span class="text-[10px] bg-brand-primary/20 text-brand-primary px-1.5 rounded">x${item.quantity}</span>
            </div>
        `).join('');
    }

    if (mobileBtn) {
        mobileBtn.classList.remove('hidden');
        if (mobileCount) mobileCount.innerText = state.purchaseCart.reduce((sum, item) => sum + item.quantity, 0);
    }

    container.innerHTML = state.purchaseCart.map(item => `
        <div class="p-4 bg-brand-paper/50 rounded-2xl border border-black/5 space-y-3">
            <div class="flex justify-between items-start">
                <div class="flex-1 pr-4">
                    <p class="font-bold text-sm text-brand-dark leading-tight">${item.name}</p>
                    <p class="text-[10px] text-brand-dark/40 font-medium mt-0.5">${item.category}</p>
                </div>
                <button onclick="window.removeFromPurchaseCart(${item.id})" class="text-brand-dark/10 hover:text-red-500 trans-colors"><i data-lucide="x-circle" class="w-4 h-4"></i></button>
            </div>
            <div class="flex items-center gap-3">
                <div class="flex-1">
                    <div class="flex items-center bg-white rounded-lg border border-black/5 overflow-hidden">
                        <button onclick="window.updatePurchaseQty(${item.id}, -1)" class="px-2 py-1 hover:bg-brand-primary/20 text-brand-dark/40"><i data-lucide="minus" class="w-3 h-3"></i></button>
                        <input type="number" value="${item.quantity}" class="w-full text-center text-xs font-bold outline-none bg-transparent" readonly>
                        <button onclick="window.updatePurchaseQty(${item.id}, 1)" class="px-2 py-1 hover:bg-brand-primary/20 text-brand-dark/40"><i data-lucide="plus" class="w-3 h-3"></i></button>
                    </div>
                </div>
                <div class="flex-[2]">
                    <div class="flex items-center bg-white rounded-lg border border-black/5 overflow-hidden">
                        <span class="pl-2 text-[10px] text-brand-dark/40">$</span>
                        <input type="number" value="${item.purchaseCost}" onchange="window.updatePurchaseCost(${item.id}, this.value)" class="w-full py-1 pr-2 text-xs font-bold outline-none bg-transparent">
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    const total = state.purchaseCart.reduce((sum, item) => sum + (item.purchaseCost * item.quantity), 0);
    totalEl.innerText = `$${total.toLocaleString()}`;
    if (window.lucide) window.lucide.createIcons();
}

window.removeFromPurchaseCart = (id) => {
    state.purchaseCart = state.purchaseCart.filter(item => item.id !== id);
    updatePurchaseCartUI();
};

window.updatePurchaseQty = (id, delta) => {
    const item = state.purchaseCart.find(it => it.id === id);
    if (!item) return;
    item.quantity = Math.max(1, item.quantity + delta);
    updatePurchaseCartUI();
};

window.updatePurchaseCost = (id, newCost) => {
    const item = state.purchaseCart.find(it => it.id === id);
    if (!item) return;
    item.purchaseCost = parseFloat(newCost) || 0;
    updatePurchaseCartUI();
};

async function finalizePurchase() {
    if (state.purchaseCart.length === 0) return ui.alert("Orden Vacía", "No hay productos.");
    const supplierId = document.getElementById('purchase-supplier-select').value;
    if (!supplierId) return ui.alert("Proveedor Requerido", "Debes seleccionar un proveedor.");
    const total = state.purchaseCart.reduce((sum, item) => sum + (item.purchaseCost * item.quantity), 0);
    const purchaseData = {
        id: Date.now(),
        fecha: new Date().toLocaleString(),
        proveedorId: supplierId,
        itemsJson: state.purchaseCart.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            cost: item.purchaseCost
        })),
        total: total
    };

    try {
        ui.loading("Registrando compra...");
        const result = await saveItem('compras', purchaseData);
        if (!result.success) throw new Error(result.error);

        for (const item of state.purchaseCart) {
            const product = state.products.find(p => p.id === item.id);
            if (product) {
                product.stock = (product.stock || 0) + item.quantity;
                product.cost = item.purchaseCost;
                await saveItem('productos', product);
            }
        }
        ui.hideLoading();
        window.showPurchaseDoc(purchaseData.id);
        state.purchaseCart = [];
        updatePurchaseCartUI();
        updatePurchaseProductGrid();
    } catch (e) {
        ui.hideLoading();
        ui.alert("Error", "No se pudo registrar la compra.");
    }
}
