const documentForm = document.querySelector('[data-document-form]');
const documentList = document.querySelector('[data-document-list]');

const showDocumentMessage = (message, type = 'error') => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type} is-visible`;
};

const clearDocumentMessage = () => {
  const box = document.querySelector('[data-message]');
  if (!box) return;
  box.textContent = '';
  box.className = 'message';
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '');

const fileNameFromPath = (path) => path.split('/').pop() || 'Download';

const loadDocuments = async () => {
  try {
    const records = await window.MedicalBookingApi.request('/medical-records');

    if (!records.length) {
      documentList.innerHTML = '<tr><td colspan="4">No uploaded documents yet.</td></tr>';
      return;
    }

    documentList.innerHTML = records
      .map((record) => {
        const attachment = record.attachments?.[0] || '';
        return `
          <tr>
            <td>${record.notes || 'Medical document'}</td>
            <td>${formatDate(record.createdAt)}</td>
            <td>${attachment ? fileNameFromPath(attachment) : 'No file'}</td>
            <td>
              <div class="row-actions">
                ${
                  attachment
                    ? `<a class="button button-secondary button-small" href="${attachment}" download>Download</a>`
                    : ''
                }
                <button class="button button-danger button-small" type="button" data-delete-document="${record._id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (error) {
    documentList.innerHTML = `<tr><td colspan="4">${error.message}</td></tr>`;
  }
};

if (documentForm) {
  documentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearDocumentMessage();

    const file = documentForm.elements.document.files[0];

    if (!file) {
      showDocumentMessage('Please choose a PDF or image file.');
      return;
    }

    const allowed = file.type === 'application/pdf' || file.type.startsWith('image/');

    if (!allowed) {
      showDocumentMessage('Only PDF and image files are allowed.');
      return;
    }

    const formData = new FormData(documentForm);
    const submitButton = documentForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Uploading...';

    try {
      await fetch('/api/medical-records/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${window.MedicalBookingApi.getToken()}`,
        },
        body: formData,
      }).then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Upload failed');
        return data;
      });

      documentForm.reset();
      showDocumentMessage('Document uploaded successfully.', 'success');
      await loadDocuments();
    } catch (error) {
      showDocumentMessage(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Upload document';
    }
  });
}

if (documentList) {
  documentList.addEventListener('click', async (event) => {
    const documentId = event.target.dataset.deleteDocument;
    if (!documentId) return;

    const confirmed = window.confirm('Delete this uploaded document?');
    if (!confirmed) return;

    try {
      await window.MedicalBookingApi.request(`/medical-records/${documentId}`, {
        method: 'DELETE',
      });
      showDocumentMessage('Document deleted.', 'success');
      await loadDocuments();
    } catch (error) {
      showDocumentMessage(error.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', loadDocuments);
