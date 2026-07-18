/* Google Apps Script backend: create a Sheet-bound project, paste this file,
   set DRIVE_FOLDER_ID, deploy as a Web App (Anyone), then copy its URL into config.js. */
const DRIVE_FOLDER_ID = 'PASTE_YOUR_DRIVE_FOLDER_ID';
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const mobile = String(data.mobile || ''); const aadhaar = String(data.aadhaar || '');
    const rows = sheet.getDataRange().getDisplayValues();
    if (rows.slice(1).some(row => row[2] === mobile || row[3] === aadhaar)) return reply({ success:false, message:'This mobile number or Aadhaar number is already registered.' });
    let photoUrl = '';
    if (data.photoData) { const match = data.photoData.match(/^data:(.+);base64,(.+)$/); if (match) { const blob = Utilities.newBlob(Utilities.base64Decode(match[2]), match[1], `${mobile}-${Date.now()}`); const file = DriveApp.getFolderById(DRIVE_FOLDER_ID).createFile(blob); photoUrl = file.getUrl(); } }
    sheet.appendRow([data.submittedAt, data.fullName, mobile, aadhaar, data.email, data.pin, photoUrl]);
    return reply({ success:true });
  } catch (err) { return reply({ success:false, message:err.message }); }
}
function reply(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }
