import { state } from '../state.js';
import { renderSalesModule } from '../modules/sales.js';
import { renderPurchasesModule } from '../modules/purchases.js';
import { renderInventoryModule } from '../modules/inventory.js';
import { renderEntitiesModule } from '../modules/entities.js';
import { renderHistoryModule } from '../modules/history.js';

export function setupNavigation() {
    const navButtons = document.querySelectorAll('nav button');
    const mainContainer = document.getElementById('app-container');
    
    const modules = {
        sales: renderSalesModule,
        purchases: renderPurchasesModule,
        inventory: renderInventoryModule,
        entities: renderEntitiesModule,
        history: renderHistoryModule
    };

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const mod = btn.dataset.nav;
            if (!mod || !modules[mod]) return;

            state.activeModule = mod;
            
            // UI Toggle: Update all buttons (Desktop & Mobile)
            navButtons.forEach(b => {
                const isActive = b.dataset.nav === mod;
                b.classList.toggle('nav-active', isActive);
            });

            // Render
            modules[mod](mainContainer);
        });
    });

    // Initial render
    const initialBtn = [...navButtons].find(b => b.dataset.nav === state.activeModule);
    if (initialBtn) initialBtn.click();
}
