// UI Utilities (Custom Modals and Helpers)

export function showModal({ title, message, input, confirmText = 'Aceptar', cancelText = 'Cancelar', onConfirm }) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-brand-dark/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4 fade-in';
    modal.innerHTML = `
        <div class="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl scale-in">
            <h3 class="heading-editorial text-xl mb-2">${title}</h3>
            <p class="text-sm text-brand-dark/60 mb-6">${message}</p>
            ${input ? `<input type="text" id="modal-input" class="input mb-6" placeholder="${input.placeholder}" value="${input.value || ''}">` : ''}
            <div class="flex gap-3">
                ${onConfirm ? `<button id="modal-cancel" class="btn flex-1 bg-brand-paper text-brand-dark/40 text-xs">${cancelText}</button>` : ''}
                <button id="modal-confirm" class="btn btn-primary flex-1 text-xs">${confirmText}</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    const confirmBtn = modal.querySelector('#modal-confirm');
    const cancelBtn = modal.querySelector('#modal-cancel');
    const inputField = modal.querySelector('#modal-input');

    confirmBtn.onclick = () => {
        const val = inputField ? inputField.value : true;
        document.body.removeChild(modal);
        if (onConfirm) onConfirm(val);
    };

    if (cancelBtn) {
        cancelBtn.onclick = () => {
            document.body.removeChild(modal);
        };
    }
}

export const ui = {
    alert: (title, message, duration = 0) => {
        showModal({ title, message });
        if (duration > 0) {
            setTimeout(() => {
                const modals = document.querySelectorAll('.fixed.inset-0.bg-brand-dark\\/50');
                modals.forEach(m => {
                    if (m.innerText.includes(title) && m.innerText.includes(message)) {
                        if (m.parentNode) m.parentNode.removeChild(m);
                    }
                });
            }, duration);
        }
    },
    confirm: (title, message, onConfirm) => showModal({ title, message, onConfirm }),
    prompt: (title, message, placeholder, defaultValue, onConfirm) => 
        showModal({ title, message, input: { placeholder, value: defaultValue }, onConfirm }),
    details: (title, content, actions) => {
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-brand-dark/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4 fade-in';
        modal.innerHTML = `
            <div class="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl scale-in max-h-[90vh] overflow-y-auto no-scrollbar text-left">
                <div class="flex justify-between items-start mb-6">
                    <h3 class="heading-editorial text-2xl">${title}</h3>
                    <button id="modal-close" class="text-brand-dark/20 hover:text-brand-dark"><i data-lucide="x" class="w-6 h-6"></i></button>
                </div>
                <div class="space-y-6">
                    ${content}
                </div>
                <div class="flex gap-3 mt-8">
                    ${actions.map(a => `<button id="${a.id}" class="btn ${a.class} flex-1 text-xs px-2">${a.text}</button>`).join('')}
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        if (window.lucide) window.lucide.createIcons();
        
        actions.forEach(a => {
            const btn = modal.querySelector(`#${a.id}`);
            if (btn) {
                btn.onclick = () => {
                    if (a.close !== false) document.body.removeChild(modal);
                    if (a.onClick) a.onClick();
                };
            }
        });
        modal.querySelector('#modal-close').onclick = () => document.body.removeChild(modal);
        return modal;
    },
    loading: (message) => {
        const overlay = document.createElement('div');
        overlay.id = 'loading-overlay';
        overlay.className = 'fixed inset-0 bg-brand-dark/20 backdrop-blur-[2px] z-[200] flex items-center justify-center fade-in';
        overlay.innerHTML = `
            <div class="bg-white p-6 rounded-[2rem] shadow-xl flex flex-col items-center gap-4 scale-in border border-black/5">
                <div class="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                <p class="text-xs font-bold text-brand-dark tracking-wide uppercase">${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);
    },
    hideLoading: () => {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) document.body.removeChild(overlay);
    }
};

window.ui = ui; // For backward compatibility in main.js references
