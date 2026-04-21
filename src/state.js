// Global Application State
export const state = {
    activeModule: 'sales',
    products: [],
    cart: [],
    purchaseCart: [],
    openSales: JSON.parse(localStorage.getItem('openSales') || '[]'),
    activeOpenSaleId: null,
    clients: [],
    suppliers: [],
    searchTerm: '',
    purchasesSearchTerm: '',
    paymentMethod: 'Efectivo'
};

export function saveOpenSales() {
    localStorage.setItem('openSales', JSON.stringify(state.openSales));
}
