(() => {
  const form = document.querySelector('#registrationForm');
  const photo = document.querySelector('#photo');
  const picker = document.querySelector('#photoPicker');
  const removePhoto = document.querySelector('#removePhoto');
  const loader = document.querySelector('#loader');
  const modal = document.querySelector('#modal');
  let imageData = '';
  const numeric = (value) => value.replace(/\D/g, '');
  const normalize = (name, value) => name === 'aadhaar' ? numeric(value) : value.trim();
  // Verhoeff checksum validates the Aadhaar number structure locally. It does not authenticate an identity with UIDAI.
  const isValidAadhaar = (value) => {
    if (!/^[2-9]\d{11}$/.test(value)) return false;
    const d = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
    const p = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
    return [...value].reverse().reduce((c, digit, i) => d[c][p[i % 8][Number(digit)]], 0) === 0;
  };
  const messages = { fullName: 'Please enter your full name.', email: 'Enter a valid email address.', mobile: 'Enter a valid 10-digit Indian mobile number.', aadhaar: 'Enter a valid 12-digit Aadhaar number with a valid checksum.', pin: 'Enter a valid 6-digit PIN code.' };
  const valid = (name, value) => ({ fullName: value.length >= 2, email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value), mobile: /^[6-9]\d{9}$/.test(value), aadhaar: isValidAadhaar(value), pin: /^[1-9]\d{5}$/.test(value) })[name];
  function setError(input, message = '') { const field = input.closest('.field'); field.classList.toggle('invalid', !!message); field.querySelector('.field-error').textContent = message; }
  function showModal(type, title, message) { document.querySelector('#modalIcon').className = `modal-icon ${type}`; document.querySelector('#modalIcon').textContent = type === 'success' ? '✓' : '!'; document.querySelector('#modalTitle').textContent = title; document.querySelector('#modalMessage').textContent = message; modal.hidden = false; document.querySelector('#modalClose').focus(); }
  function selectedFile(file) { if (!file) return; if (!file.type.startsWith('image/') || file.size > APP_CONFIG.maxPhotoSizeBytes) { showModal('error', 'Photo not accepted', 'Choose a JPG, PNG or WEBP image smaller than 5 MB.'); photo.value = ''; return; } const reader = new FileReader(); reader.onload = () => { imageData = reader.result; picker.classList.add('has-image'); picker.querySelector('.plus').style.setProperty('--image', `url(${imageData})`); picker.querySelector('strong').textContent = file.name; picker.querySelector('small').textContent = 'Photo ready to upload'; removePhoto.hidden = false; }; reader.readAsDataURL(file); }
  function clearPhoto() { photo.value = ''; imageData = ''; picker.classList.remove('has-image'); picker.querySelector('.plus').style.removeProperty('--image'); picker.querySelector('strong').textContent = 'Add profile photo'; picker.querySelector('small').textContent = 'JPG, PNG or WEBP · max 5 MB'; removePhoto.hidden = true; }
  function registeredRecords() { return JSON.parse(localStorage.getItem('secureRegistrationRecords') || '[]'); }
  function duplicate(values) { return registeredRecords().find(r => r.mobile === values.mobile || r.aadhaar === values.aadhaar); }
  async function save(record) {
    const url = APP_CONFIG.googleAppsScriptUrl;
    if (!url) {
      localStorage.setItem('secureRegistrationRecords', JSON.stringify([...registeredRecords(), record]));
      return { verified: true };
    }
    // Apps Script ContentService can omit CORS headers on its redirect response.
    // A simple no-cors POST still delivers the form data without creating a console error.
    await fetch(url, { method: 'POST', mode: 'no-cors', body: JSON.stringify(record), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
    return { verified: false };
  }
  ['mobile','aadhaar','pin'].forEach(name => form.elements[name].addEventListener('input', e => { let value = numeric(e.target.value); if (name === 'aadhaar') value = value.replace(/(\d{4})(?=\d)/g, '$1 ').trim(); e.target.value = value; setError(e.target, ''); }));
  [...form.querySelectorAll('input:not([type=file])')].forEach(input => input.addEventListener('blur', () => { const value = normalize(input.name, input.value); setError(input, valid(input.name, value) ? '' : messages[input.name]); }));
  photo.addEventListener('change', () => selectedFile(photo.files[0])); removePhoto.addEventListener('click', clearPhoto); picker.addEventListener('dragover', e => { e.preventDefault(); picker.classList.add('dragover'); }); picker.addEventListener('dragleave', () => picker.classList.remove('dragover')); picker.addEventListener('drop', e => { e.preventDefault(); picker.classList.remove('dragover'); selectedFile(e.dataTransfer.files[0]); });
  document.querySelector('#modalClose').addEventListener('click', () => modal.hidden = true);
  form.addEventListener('submit', async e => { e.preventDefault(); const values = Object.fromEntries([...new FormData(form).entries()].filter(([key]) => key !== 'photo').map(([key, value]) => [key, normalize(key, value)])); let ok = true; [...form.querySelectorAll('input[required]')].forEach(input => { const pass = valid(input.name, values[input.name]); setError(input, pass ? '' : messages[input.name]); ok &&= pass; }); if (!ok) return; if (duplicate(values)) return showModal('error', 'Duplicate entry', 'This mobile number or Aadhaar number has already been registered.'); const record = { ...values, submittedAt: new Date().toISOString(), photoData: imageData }; loader.hidden = false; try { const saved = await save(record); form.reset(); clearPhoto(); showModal('success', saved.verified ? 'Application saved!' : 'Application submitted', saved.verified ? 'Your details and the automatic timestamp have been saved successfully.' : 'Your details were sent to the server. This Apps Script deployment does not allow the browser to verify its response.'); } catch (error) { showModal('error', 'Could not save', error.message); } finally { loader.hidden = true; } });
})();
