import { state, saveOpenSales } from '../state.js';
import { ui } from '../ui/modals.js';
import { saveItem } from '../apiService.js';

export function renderSalesModule(container) {
    const view = document.createElement('div');
    view.className = 'grid grid-cols-1 lg:grid-cols-3 gap-6 fade-in pb-24 lg:pb-0';
    view.innerHTML = `
        <div class="lg:col-span-2 space-y-8">
            <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <span class="micro-label">Terminal Punto de Venta</span>
                    <h2 class="heading-editorial">Nueva Venta</h2>
                </div>
                <div class="search-container-modern w-full md:w-72">
                    <i data-lucide="search"></i>
                    <input type="text" id="search-input" placeholder="Buscar productos..." value="${state.searchTerm}">
                </div>
            </div>

            <div id="product-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"></div>
            
            <div id="open-sales-container" class="pt-6 border-t border-black/5 hidden">
                <h3 class="text-[10px] font-bold uppercase tracking-widest text-brand-dark/40 mb-3">Ventas Abiertas</h3>
                <div id="open-sales-list" class="flex gap-3 overflow-x-auto no-scrollbar pb-2"></div>
            </div>
        </div>

        <div class="lg:col-span-1">
            <div id="cart-container" class="card lg:sticky lg:top-20">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-serif-italic text-lg flex items-center gap-2">
                        <i data-lucide="shopping-bag" class="text-brand-primary"></i> Carrito
                    </h3>
                    <button id="clear-cart" class="text-brand-dark/20 hover:text-red-500 transition-colors p-2"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>

                <div id="cart-items" class="space-y-3 mb-4 max-h-[300px] lg:max-h-[450px] overflow-y-auto no-scrollbar pr-1"></div>
                
                <div class="border-t border-black/5 pt-4 space-y-4">
                    <div class="flex justify-between items-center">
                        <span class="text-xs text-brand-dark/60">Total a pagar</span>
                        <span id="cart-total" class="text-2xl font-bold text-brand-dark">$0</span>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-2">
                        <select id="payment-method" class="input text-xs py-2">
                            <option value="Efectivo">Efectivo</option>
                            <option value="Nequi">Nequi</option>
                            <option value="Debe">Fiado</option>
                        </select>
                        <div id="cash-input-container" class="relative">
                            <span class="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-brand-dark/40">$</span>
                            <input type="number" id="cash-received" placeholder="Recibido" class="input text-xs py-2 pl-5 w-full">
                        </div>
                        <div id="change-display" class="hidden flex justify-between items-center bg-brand-primary/10 p-2 rounded-xl border border-brand-primary/20 col-span-2">
                            <span class="text-[9px] font-bold text-brand-dark/60 uppercase tracking-widest">Cambio a dar:</span>
                            <span id="change-amount" class="text-sm font-bold text-brand-dark">$0</span>
                        </div>
                        <div id="client-select-container" class="hidden col-span-2">
                            <select id="client-select" class="input text-xs py-2 w-full">
                                <option value="">Cliente...</option>
                                ${state.clients.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <button id="btn-save-open" class="btn btn-secondary text-[10px] py-2">
                            <i data-lucide="save" class="w-3 h-3"></i> Guardar
                        </button>
                        <button id="btn-checkout" class="btn btn-primary text-sm py-2">
                            <i data-lucide="check-circle" class="w-4 h-4"></i> Cobrar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    container.innerHTML = '';
    container.appendChild(view);
    
    updateProductGrid();
    updateCartUI();
    updateOpenSalesUI();
    setupSalesEvents();
}

function setupSalesEvents() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            state.searchTerm = e.target.value;
            updateProductGrid();
        });
    }

    const payMethod = document.getElementById('payment-method');
    if (payMethod) {
        payMethod.addEventListener('change', (e) => {
            state.paymentMethod = e.target.value;
            document.getElementById('client-select-container').classList.toggle('hidden', e.target.value !== 'Debe');
            document.getElementById('cash-input-container').classList.toggle('hidden', e.target.value !== 'Efectivo');
            document.getElementById('change-display').classList.toggle('hidden', e.target.value !== 'Efectivo');
        });
    }

    const cashInput = document.getElementById('cash-received');
    if (cashInput) {
        cashInput.addEventListener('input', (e) => {
            const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const recibido = parseFloat(e.target.value) || 0;
            const cambio = Math.max(0, recibido - total);
            document.getElementById('change-amount').innerText = `$${cambio.toLocaleString()}`;
        });
    }

    document.getElementById('btn-save-open')?.addEventListener('click', saveOpenSale);
    document.getElementById('btn-checkout')?.addEventListener('click', finalizeSale);
    document.getElementById('clear-cart')?.addEventListener('click', () => {
        state.cart = [];
        updateCartUI();
    });
}

export function updateProductGrid() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;
    const filtered = state.products.filter(p => 
        p.name.toLowerCase().includes(state.searchTerm.toLowerCase()) || 
        (p.internalCode && p.internalCode.toLowerCase().includes(state.searchTerm.toLowerCase()))
    );

    grid.innerHTML = filtered.map(p => `
        <div class="bg-white rounded-[2rem] p-4 border border-black/5 hover:shadow-xl hover:shadow-brand-primary/5 transition-all cursor-pointer group flex flex-col relative" onclick="window.addToCart(${p.id})">
            <button onclick="event.stopPropagation(); window.showProductModal(${p.id})" class="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur rounded-full opacity-0 group-hover:opacity-100 transition-all z-10 shadow-sm hover:bg-brand-primary text-brand-dark">
                <i data-lucide="edit-3" class="w-3 h-3"></i>
            </button>
            <div class="aspect-square bg-brand-paper rounded-[1.5rem] mb-4 overflow-hidden relative">
                <img src="${p.image || `https://picsum.photos/seed/${p.name}/200`}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div class="absolute inset-0 bg-brand-dark/0 group-hover:bg-brand-dark/5 transition-colors"></div>
            </div>
            <div class="px-1 flex-1 flex flex-col justify-between">
                <div>
                    <span class="text-[9px] font-bold uppercase tracking-widest text-brand-dark/30 block mb-1">${p.category || 'General'}</span>
                    <h4 class="font-bold text-sm leading-tight text-brand-dark group-hover:text-brand-primary transition-colors">${p.name}</h4>
                </div>
                <div class="flex justify-between items-end mt-3">
                    <span class="text-brand-dark/20 text-[10px] font-mono">${p.internalCode || ''}</span>
                    <span class="font-bold text-base text-brand-dark">$${p.price.toLocaleString()}</span>
                </div>
            </div>
        </div>
    `).join('');
    if (window.lucide) window.lucide.createIcons();
}

window.addToCart = (productId) => {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    
    const existing = state.cart.find(item => item.id === productId);
    
    if (existing) {
        existing.quantity++;
    } else {
        state.cart.push({ ...product, quantity: 1 });
    }
    updateCartUI();
};

export function updateCartUI() {
    const container = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    if (!container || !totalEl) return;
    
    if (state.cart.length === 0) {
        container.innerHTML = '<p class="text-center text-slate-400 py-8 text-sm italic">Carrito vacío</p>';
        totalEl.innerText = '$0';
        return;
    }

    container.innerHTML = state.cart.map((item, index) => `
        <div class="flex items-center gap-3 p-3 bg-brand-paper/50 rounded-2xl border border-black/5 animate-in fade-in slide-in-from-right-4 duration-300">
            <div class="flex-1 min-w-0">
                <input type="text" value="${item.name}" onchange="window.updateCartItem(${index}, 'name', this.value)" 
                    class="bg-transparent font-bold text-xs w-full focus:outline-none focus:ring-1 focus:ring-brand-primary rounded px-1">
                <div class="flex items-center gap-1 mt-1">
                    <span class="text-[10px] text-brand-dark/40">$</span>
                    <input type="number" value="${item.price}" onchange="window.updateCartItem(${index}, 'price', this.value)" 
                        class="bg-transparent text-[10px] w-20 focus:outline-none focus:ring-1 focus:ring-brand-primary rounded px-1">
                </div>
            </div>
            <div class="flex items-center gap-2 bg-white rounded-xl p-1 shadow-sm">
                <button onclick="window.updateQty(${index}, -1)" class="p-1 hover:bg-brand-paper rounded-lg"><i data-lucide="minus" class="w-3 h-3"></i></button>
                <span class="text-xs font-mono w-4 text-center">${item.quantity}</span>
                <button onclick="window.updateQty(${index}, 1)" class="p-1 hover:bg-brand-paper rounded-lg"><i data-lucide="plus" class="w-3 h-3"></i></button>
            </div>
            <button onclick="window.removeFromCart(${index})" class="text-red-400 p-1"><i data-lucide="x" class="w-4 h-4"></i></button>
        </div>
    `).join('');

    const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    totalEl.innerText = `$${total.toLocaleString()}`;
    if (window.lucide) window.lucide.createIcons();
}

window.updateCartItem = (index, field, value) => {
    if (field === 'price') value = parseFloat(value) || 0;
    state.cart[index][field] = value;
    updateCartUI();
};

window.updateQty = (index, delta) => {
    state.cart[index].quantity = Math.max(1, state.cart[index].quantity + delta);
    updateCartUI();
};

window.removeFromCart = (index) => {
    state.cart.splice(index, 1);
    updateCartUI();
};

export function updateOpenSalesUI() {
    const container = document.getElementById('open-sales-container');
    const list = document.getElementById('open-sales-list');
    if (!list || !container) return;
    
    if (state.openSales.length === 0) {
        container.classList.add('hidden');
        return;
    }

    container.classList.remove('hidden');
    list.innerHTML = state.openSales.map(sale => `
        <div class="flex-shrink-0 w-52 bg-white p-5 rounded-[1.5rem] border ${state.activeOpenSaleId === sale.id ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-black/5'} shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden" onclick="window.resumeSale(${sale.id})">
            <div class="absolute top-0 right-0 w-16 h-16 bg-brand-primary/5 rounded-bl-[3rem] -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
            
            <div class="relative">
                <div class="flex justify-between items-start mb-3">
                    <span class="text-[8px] font-mono ${state.activeOpenSaleId === sale.id ? 'bg-brand-primary text-brand-dark' : 'bg-brand-dark text-brand-primary'} px-2 py-0.5 rounded uppercase tracking-tighter">
                        ${state.activeOpenSaleId === sale.id ? 'Editando' : 'Pendiente'}
                    </span>
                    <button onclick="event.stopPropagation(); window.deleteOpenSale(${sale.id})" class="text-brand-dark/20 hover:text-red-500 transition-colors">
                        <i data-lucide="trash-2" class="w-3 h-3"></i>
                    </button>
                </div>
                <h4 class="text-xs font-bold text-brand-dark truncate mb-1">${sale.name}</h4>
                <p class="text-[9px] text-brand-dark/30 font-medium mb-3">${sale.date}</p>
                
                <div class="flex items-center justify-between pt-3 border-t border-black/5">
                    <div class="flex -space-x-2">
                        ${sale.items.slice(0, 3).map(() => `<div class="w-5 h-5 rounded-full border-2 border-white bg-brand-paper"></div>`).join('')}
                    </div>
                    <span class="text-[10px] font-bold text-brand-primary">$${sale.items.reduce((s, i) => s + (i.price * i.quantity), 0).toLocaleString()}</span>
                </div>
            </div>
        </div>
    `).join('');
    if (window.lucide) window.lucide.createIcons();
}

function saveOpenSale() {
    if (state.cart.length === 0) {
        ui.alert("Carrito Vacío", "No hay productos para guardar en esta venta.");
        return;
    }
    const existingSale = state.activeOpenSaleId ? state.openSales.find(s => s.id === state.activeOpenSaleId) : null;
    ui.prompt(
        existingSale ? "Actualizar Venta" : "Guardar Venta", 
        "Asigna un nombre para identificar esta venta más tarde.",
        "Ej: Cliente Juan, Mesa 5...",
        existingSale ? existingSale.name : `Venta ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        (name) => {
            if (!name) return;
            if (existingSale) {
                existingSale.name = name;
                existingSale.items = [...state.cart];
                existingSale.date = new Date().toLocaleString();
            } else {
                state.openSales.push({
                    id: Date.now(),
                    name,
                    items: [...state.cart],
                    date: new Date().toLocaleString()
                });
            }
            saveOpenSales();
            state.cart = [];
            state.activeOpenSaleId = null;
            updateCartUI();
            updateOpenSalesUI();
            ui.alert("Éxito", `Venta ${existingSale ? 'actualizada' : 'guardada'} correctamente.`);
        }
    );
}

window.resumeSale = (id) => {
    const sale = state.openSales.find(s => s.id === id);
    if (sale) {
        state.cart = [...sale.items];
        state.activeOpenSaleId = id;
        updateCartUI();
        updateOpenSalesUI();
    }
};

window.deleteOpenSale = (id) => {
    ui.confirm("Eliminar Venta", "¿Estás seguro de que deseas eliminar esta venta?", (confirmed) => {
        if (!confirmed) return;
        state.openSales = state.openSales.filter(s => s.id !== id);
        if (state.activeOpenSaleId === id) {
            state.activeOpenSaleId = null;
            state.cart = [];
            updateCartUI();
        }
        saveOpenSales();
        updateOpenSalesUI();
    });
};

async function finalizeSale() {
    if (state.cart.length === 0) return ui.alert("Carrito Vacío", "No hay productos.");
    
    const clientSelect = document.getElementById('client-select');
    const clientId = clientSelect ? clientSelect.value : '';
    const total = state.cart.reduce((s, i) => s + (i.price * i.quantity), 0);
    
    const saleData = {
        id: Date.now(),
        fecha: new Date().toLocaleString(),
        clienteId: clientId,
        metodoPago: state.paymentMethod,
        itemsJson: state.cart,
        total: total
    };

    try {
        ui.loading("Procesando venta...");
        await saveItem('ventas', saleData);
        
        // Descontar inventario
        for (const item of state.cart) {
            if (item.trackInventory) {
                const product = state.products.find(p => p.id === item.id);
                if (product) {
                    product.stock -= item.quantity;
                    await saveItem('productos', product);
                }
            }
        }

        if (state.activeOpenSaleId) {
            state.openSales = state.openSales.filter(s => s.id !== state.activeOpenSaleId);
            state.activeOpenSaleId = null;
            saveOpenSales();
        }

        ui.hideLoading();
        ui.details("¡Venta Exitosa!", `
            <div class="text-center p-4">
                <p class="text-3xl font-bold text-brand-dark mb-2">$${total.toLocaleString()}</p>
                <p class="text-xs text-brand-dark/40">Venta registrada en la nube.</p>
            </div>
        `, [
            { id: 'btn-invoice', text: 'Imprimir Factura', class: 'btn-primary', onClick: () => window.showInvoice(saleData.id) },
            { id: 'btn-next', text: 'Nueva Venta', class: 'btn-secondary' }
        ]);

        state.cart = [];
        updateCartUI();
        updateOpenSalesUI();
        updateProductGrid();
    } catch (e) {
        ui.hideLoading();
        ui.alert("Error", "No se pudo guardar la venta.");
    }
}
