/**
 * GOOGLE APPS SCRIPT PARA PAPEL Y LUNA
 * Instrucciones:
 * 1. Crea un Google Sheet.
 * 2. Crea pestañas con los nombres: "productos", "clientes", "proveedores", "categorias", "ventas", "compras".
 * 3. En cada pestaña, la primera fila debe tener los encabezados (puedes dejarlos vacíos, el script los leerá).
 * 4. Ve a Extensiones > Apps Script.
 * 5. Pega este código y guarda.
 * 6. Despliega como "WebApp" (Ejecutar como: Tú, Quién tiene acceso: Cualquier persona).
 */

const SS = SpreadsheetApp.getActiveSpreadsheet();

function doGet(e) {
  const resource = e.parameter.resource;
  if (!resource) return createResponse({ success: false, error: "No resource specified" });

  try {
    const sheetName = resource === 'compras' ? 'compras' : resource;
    const sheet = SS.getSheetByName(sheetName) || SS.getSheetByName('purchases');
    if (!sheet) return createResponse({ success: false, error: "Resource not found: " + resource });

    const data = getSheetData(sheet);
    return createResponse({ success: true, data: data });
  } catch (err) {
    return createResponse({ success: false, error: err.message });
  }
}

function doPost(e) {
  const resource = e.parameter.resource;
  const action = e.parameter.action; 
  
  if (!resource) return createResponse({ success: false, error: "No resource specified" });
  
  try {
    const payload = JSON.parse(e.postData.contents);
    const sheetName = resource === 'compras' ? 'compras' : resource;
    const sheet = SS.getSheetByName(sheetName) || SS.getSheetByName('purchases');
    if (!sheet) return createResponse({ success: false, error: "Resource not found: " + resource });

    if (action === 'delete') {
      return deleteRow(sheet, payload.id);
    } else {
      return saveRow(sheet, payload);
    }
  } catch (err) {
    return createResponse({ success: false, error: err.message });
  }
}

// --- HELPERS ---

function getSheetData(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const headers = values[0].map(h => h.toString().toLowerCase().trim());
  const rows = values.slice(1);

  return rows.map(row => {
    const obj = {};
    headers.forEach((header, i) => {
      let val = row[i];
      // Detectar JSON (para itemsJson)
      if (typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
        try { val = JSON.parse(val); } catch(e) {}
      }
      obj[header] = val;
    });
    return obj;
  });
}

function saveRow(sheet, data) {
  let values = sheet.getDataRange().getValues();
  let headers = values[0];
  
  // Si la hoja está totalmente vacía o solo tiene datos sucios sin headers claros
  if (values.length === 1 && values[0][0] === "") {
    headers = Object.keys(data);
    sheet.appendRow(headers);
    values = [headers];
  }

  const headersLower = headers.map(h => h.toString().toLowerCase().trim());
  const idCol = headersLower.indexOf('id');
  
  if (idCol === -1) {
    // Si no hay columna ID, intentar crearla al final o fallar elegantemente
    return createResponse({ success: false, error: "No se encontró columna 'id' en la hoja " + sheet.getName() });
  }

  const rows = values.slice(1);
  let rowIndex = -1;
  const dataId = (data.id || "").toString();
  
  if (dataId) {
    rowIndex = rows.findIndex(r => r[idCol].toString() === dataId);
  }

  // Preparar fila basada en headers definidos en la hoja
  const newRow = headers.map((header) => {
    const key = Object.keys(data).find(k => k.toLowerCase().trim() === header.toString().toLowerCase().trim());
    let val = key ? data[key] : "";
    
    // Stringify objetos/arrays para guardarlos en celdas
    if (typeof val === 'object' && val !== null) {
      val = JSON.stringify(val);
    }
    return val !== undefined ? val : "";
  });

  if (rowIndex !== -1) {
    // Actualizar fila existente
    sheet.getRange(rowIndex + 2, 1, 1, newRow.length).setValues([newRow]);
  } else {
    // Nueva fila
    sheet.appendRow(newRow);
  }

  return createResponse({ success: true, id: data.id });
}

function deleteRow(sheet, id) {
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(h => h.toString().toLowerCase().trim());
  const idCol = headers.indexOf('id');
  
  if (idCol === -1) return createResponse({ success: false, error: "No 'id' column found" });

  for (let i = 1; i < values.length; i++) {
    if (values[i][idCol].toString() === id.toString()) {
      sheet.deleteRow(i + 1);
      return createResponse({ success: true });
    }
  }
  return createResponse({ success: false, error: "Item not found" });
}

function createResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
