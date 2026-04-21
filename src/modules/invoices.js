import { getItems } from '../apiService.js';
import { state } from '../state.js';
import { ui } from '../ui/modals.js';

window.showInvoice = async (saleId) => {
    ui.loading("Generando factura...");
    try {
        const sales = await getItems('ventas');
        const sale = sales.find(s => s.id.toString() === saleId.toString());
        ui.hideLoading();
        if (!sale) return;

        let items = [];
        try {
            items = typeof sale.itemsJson === 'string' ? JSON.parse(sale.itemsJson) : (sale.itemsJson || []);
        } catch(e) { 
            console.error("Error parsing sale items", e);
            items = []; 
        }

    const invoiceWindow = window.open('', '_blank');
    invoiceWindow.document.write(`
        <html>
            <head>
                <title>Factura #${saleId.toString().slice(-6)}</title>
                <style>
                    body { font-family: 'Courier New', Courier, monospace; padding: 20px; color: #000; max-width: 300px; margin: 0 auto; line-height: 1.2; }
                    .header { text-align: center; margin-bottom: 20px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .item { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 11px; align-items: flex-start; }
                    .total { border-top: 1px dashed #000; margin-top: 10px; padding-top: 10px; font-weight: bold; display: flex; justify-content: space-between; font-size: 13px; }
                    .footer { text-align: center; margin-top: 30px; font-size: 10px; border-top: 1px dashed #000; padding-top: 10px; }
                    @media print { .no-print { display: none; } }
                    .info { font-size: 10px; margin-bottom: 15px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2 style="margin:0; font-size: 18px;">PAPEL Y LUNA</h2>
                    <p style="margin:5px 0; font-size:9px">Papelería & Miscelánea<br>NIT: 123456789-0<br>Calle Falsa 123, Ciudad<br>Tel: 300 000 0000</p>
                    <p style="margin:10px 0; font-weight:bold; font-size: 12px; border: 1px solid #000; padding: 4px;">FACTURA DE VENTA<br>#${saleId.toString().slice(-6)}</p>
                </div>
                <div class="info">
                    <strong>Fecha:</strong> ${sale.fecha}<br>
                    <strong>Pago:</strong> ${sale.metodoPago || 'Efectivo'}<br>
                    <strong>Cliente:</strong> ${sale.clienteId || 'Consumidor Final'}
                </div>
                <div style="border-bottom: 1px dashed #000; padding-bottom:5px; margin-bottom:5px; font-weight:bold; font-size:10px; display:flex; justify-content:space-between">
                    <span>DESCRIPCIÓN</span>
                    <span>TOTAL</span>
                </div>
                ${items.map(item => `
                    <div class="item">
                        <div style="flex:1; padding-right: 10px;">${item.quantity} x ${item.name.toUpperCase()}</div>
                        <div style="white-space: nowrap">$${(item.price * item.quantity).toLocaleString()}</div>
                    </div>
                `).join('')}
                <div class="total">
                    <span>TOTAL</span>
                    <span>$${parseFloat(sale.total || 0).toLocaleString()}</span>
                </div>
                <div class="footer">
                    <p>¡Gracias por preferirnos!</p>
                    <p>Visítanos de nuevo pronto</p>
                    <button class="no-print" onclick="window.print()" style="margin-top:15px; padding:8px; width:100%; cursor:pointer; background: #000; color: #fff; border: none; border-radius: 4px; font-weight: bold;">IMPRIMIR</button>
                </div>
            </body>
        </html>
    `);
    invoiceWindow.document.close();
    } catch (err) {
        ui.hideLoading();
        ui.alert("Error", "No se pudo generar la factura.");
    }
};

window.showPurchaseDoc = async (purchaseId) => {
    ui.loading("Generando documento...");
    try {
        const purchases = await getItems('compras');
        const purchase = purchases.find(p => p.id.toString() === purchaseId.toString());
        if (!purchase) {
            ui.hideLoading();
            return ui.alert("Error", "No se encontró la compra.");
        }
        
        const supplier = state.suppliers.find(s => s.id.toString() === purchase.proveedorId.toString());
        
        let items = [];
        try {
            items = typeof purchase.itemsJson === 'string' ? JSON.parse(purchase.itemsJson) : (purchase.itemsJson || []);
        } catch(e) {
            console.error("Error parsing purchase items", e);
            items = [];
        }

        ui.hideLoading();

        const invoiceWindow = window.open('', '_blank');
        invoiceWindow.document.write(`
            <html>
                <head>
                    <title>Compra #${purchaseId}</title>
                    <style>
                        body { font-family: 'Inter', system-ui, -apple-system, sans-serif; padding: 40px; color: #1c1917; max-width: 800px; margin: auto; line-height: 1.5; }
                        .header { text-align: center; border-bottom: 2px solid #f2f2f2; padding-bottom: 24px; margin-bottom: 30px; }
                        .info-grid { display: grid; grid-template-cols: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
                        table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
                        th { background: #fafaf9; text-align: left; padding: 14px; border-bottom: 2px solid #e7e5e4; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; }
                        td { padding: 14px; border-bottom: 1px solid #f2f2f2; font-size: 14px; }
                        .total-section { border-top: 2px solid #1c1917; padding-top: 20px; display: flex; justify-content: flex-end; }
                        .total-box { background: #1c1917; color: #fff; padding: 20px 40px; border-radius: 12px; text-align: right; }
                        .no-print { background: #eab308; color: #1c1917; border: none; padding: 12px 30px; border-radius: 10px; cursor: pointer; font-weight: 800; font-size: 14px; transition: all 0.2s; }
                        .no-print:hover { background: #facc15; transform: translateY(-2px); }
                        @media print { .no-print { display: none; } }
                        h1 { font-family: serif; font-style: italic; font-size: 32px; margin: 0; }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1 style="margin-bottom: 5px;">Papel y Luna</h1>
                        <p style="margin:0; color: #78716c; font-size: 14px; font-weight: 500;">DOCUMENTO DE SOPORTE DE COMPRA</p>
                        <p style="font-size:11px; color:#a8a29e; margin-top: 10px; font-family: monospace;">REGISTRO INTERNO: ${purchaseId}</p>
                    </div>
                    
                    <div class="info-grid">
                        <div style="background: #fdfcfb; padding: 20px; border-radius: 16px; border: 1px solid #f5f5f4;">
                            <h4 style="margin: 0 0 10px 0; font-size: 11px; text-transform: uppercase; color: #a8a29e;">Datos del Proveedor</h4>
                            <p style="margin:0"><strong>${supplier?.nombre || 'Proveedor No Identificado'}</strong></p>
                            <p style="margin:4px 0 0 0; color: #78716c; font-size: 13px;">${supplier?.empresa || 'Empresa No Registrada'}</p>
                        </div>
                        <div style="text-align: right; padding-right: 20px;">
                            <h4 style="margin: 0 0 10px 0; font-size: 11px; text-transform: uppercase; color: #a8a29e;">Fecha de Registro</h4>
                            <p style="margin:0; font-size: 18px; font-weight: 700;">${purchase.fecha}</p>
                        </div>
                    </div>
                    
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 80px;">Cant.</th>
                                <th>Descripción del Item</th>
                                <th style="text-align: right;">Costo Unit.</th>
                                <th style="text-align: right;">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map(it => `
                                <tr>
                                    <td style="font-weight: 700;">${it.quantity}</td>
                                    <td>${it.name.toUpperCase()}</td>
                                    <td style="text-align: right;">$${(it.purchaseCost || it.cost || 0).toLocaleString()}</td>
                                    <td style="text-align: right; font-weight: 700;">$${((it.purchaseCost || it.cost || 0) * it.quantity).toLocaleString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    
                    <div class="total-section">
                        <div class="total-box">
                            <span style="font-size: 12px; text-transform: uppercase; font-weight: 400; display: block; margin-bottom: 5px; color: #a8a29e;">Total Inversión</span>
                            <span style="font-size: 28px;">$${parseFloat(purchase.total || 0).toLocaleString()}</span>
                        </div>
                    </div>
                    
                    <div style="margin-top: 60px; text-align: center; border-top: 1px solid #f2f2f2; padding-top: 30px;">
                        <p style="font-size: 12px; color: #a8a29e; font-style: italic;">Este documento es un soporte interno de entrada de almacén y registro contable.</p>
                        <button class="no-print" onclick="window.print()" style="margin-top: 20px;">DESCARGAR O IMPRIMIR</button>
                    </div>
                </body>
            </html>
        `);
        invoiceWindow.document.close();
    } catch (err) {
        ui.hideLoading();
        ui.alert("Error", "No se pudo cargar la información de la compra.");
        console.error(err);
    }
};
