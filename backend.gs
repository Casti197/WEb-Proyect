/**
 * BACKEND: Google Apps Script (MVP 2)
 * Copia este código en tu editor de Google Apps Script (script.google.com)
 */

function doGet(e) {
  const resource = e.parameter.resource;
  if (!resource) return createResponse({ error: "No resource specified" });
  
  try {
    const data = getSheetData(resource);
    return createResponse(data);
  } catch (err) {
    return createResponse({ error: err.message });
  }
}

function doPost(e) {
  const resource = e.parameter.resource;
  const data = JSON.parse(e.postData.contents);
  
  if (!resource) return createResponse({ error: "No resource specified" });
  
  try {
    saveData(resource, data);
    return createResponse({ success: true });
  } catch (err) {
    return createResponse({ error: err.message });
  }
}

function getSheetData(resource) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(resource);
  if (!sheet) throw new Error("Sheet not found: " + resource);
  
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  
  const headers = values[0];
  const rows = values.slice(1);
  
  return rows.map(row => {
    const obj = {};
    headers.forEach((header, i) => {
      obj[header] = row[i];
    });
    return obj;
  });
}

function saveData(resource, data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(resource);
  if (!sheet) throw new Error("Sheet not found: " + resource);
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const newRow = headers.map(header => {
    // Si el dato es un objeto (como items en ventas), lo convertimos a string
    const value = data[header];
    return (typeof value === 'object') ? JSON.stringify(value) : value;
  });
  
  sheet.appendRow(newRow);
}

function createResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
