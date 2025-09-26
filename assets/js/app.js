(() => {
  const workspaceSection = document.getElementById('workspaceSection');
  const uploadMessage = document.getElementById('uploadMessage');
  const exampleShowcase = document.getElementById('exampleShowcase');
  const canvasArea = document.getElementById('canvasArea');
  const fileInput = document.getElementById('fileInput');
  const referenceInput = document.getElementById('referenceInput');
  const browseBtn = document.getElementById('browseBtn');
  const submitBtn = document.getElementById('submitBtn');
  const submitStatus = document.getElementById('submitStatus');

  // Tab elements
  const textPromptTab = document.getElementById('textPromptTab');
  const referenceImageTab = document.getElementById('referenceImageTab');
  const textPromptPanel = document.getElementById('textPromptPanel');
  const referenceImagePanel = document.getElementById('referenceImagePanel');
  const hairstylePromptInput = document.getElementById('hairstylePromptInput');
  const uploadReferenceBtn = document.getElementById('uploadReferenceBtn');
  const pasteReferenceBtn = document.getElementById('pasteReferenceBtn');
  const referencePreview = document.getElementById('referencePreview');
  const referenceImg = document.getElementById('referenceImg');
  const removeReferenceBtn = document.getElementById('removeReferenceBtn');

  const imageCanvas = document.getElementById('imageCanvas');
  const imageCtx = imageCanvas.getContext('2d');

  // Processing overlay element
  const processingOverlay = document.getElementById('processingOverlay');
  
  // Global image size caps for testing (both width and height)
  const MAX_IMAGE_WIDTH = 1024;
  const MAX_IMAGE_HEIGHT = 1024;
  // Keep canvas sizing stable on mobile scroll (URL bar hide/show)
  const CANVAS_MAX_HEIGHT_PX = 600; // fixed cap independent of viewport height
  let lastViewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
  let lastResultUrl = null;

  const state = {
    file: null,
    image: null,
    naturalWidth: 0,
    naturalHeight: 0,
    displayWidth: 0,
    displayHeight: 0,
    history: [], // Array of base64 image blobs
    historyIndex: -1, // Current position in history
    isSubmitting: false,
    activeTab: 'text', // 'text' or 'reference'
    hairstylePrompt: '',
    referenceImage: null,
    referenceImageUrl: null
  };

  function setHidden(el, hidden) {
    el.classList.toggle('hidden', !!hidden);
  }

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  // Mobile detection
  function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
           (window.innerWidth <= 768) ||
           ('ontouchstart' in window);
  }

  // Processing overlay functions
  function showProcessingOverlay() {
    setHidden(processingOverlay, false);
    processingOverlay.setAttribute('aria-hidden', 'false');
    // Prevent interaction with background elements
    document.body.style.pointerEvents = 'none';
    processingOverlay.style.pointerEvents = 'auto';
  }

  function hideProcessingOverlay() {
    setHidden(processingOverlay, true);
    processingOverlay.setAttribute('aria-hidden', 'true');
    // Restore interaction with background elements
    document.body.style.pointerEvents = '';
  }

  // Tab switching functionality
  function switchTab(tabName) {
    state.activeTab = tabName;
    
    // Update tab buttons
    textPromptTab.classList.toggle('active', tabName === 'text');
    referenceImageTab.classList.toggle('active', tabName === 'reference');
    
    // Update panels
    textPromptPanel.classList.toggle('active', tabName === 'text');
    referenceImagePanel.classList.toggle('active', tabName === 'reference');
  }

  // Reference image handling
  function onReferenceSelected(file) {
    if (!file || !(file.type && file.type.startsWith('image/'))) {
      alert('Please select an image file');
      return;
    }
    
    // Clean up previous reference
    if (state.referenceImageUrl) {
      URL.revokeObjectURL(state.referenceImageUrl);
    }
    
    state.referenceImage = file;
    state.referenceImageUrl = URL.createObjectURL(file);
    
    // Show preview
    referenceImg.src = state.referenceImageUrl;
    setHidden(referencePreview, false);
  }

  function removeReferenceImage() {
    if (state.referenceImageUrl) {
      URL.revokeObjectURL(state.referenceImageUrl);
    }
    state.referenceImage = null;
    state.referenceImageUrl = null;
    setHidden(referencePreview, true);
  }

  // Clipboard paste functionality
  async function pasteReferenceFromClipboard() {
    try {
      const clipboardItems = await navigator.clipboard.read();
      
      for (const clipboardItem of clipboardItems) {
        for (const type of clipboardItem.types) {
          if (type.startsWith('image/')) {
            const blob = await clipboardItem.getType(type);
            
            // Convert blob to file
            const file = new File([blob], 'pasted-image.' + type.split('/')[1], { type });
            onReferenceSelected(file);
            return;
          }
        }
      }
      
      // If no image found in clipboard
      alert('No image found in clipboard. Copy an image first, then try pasting.');
    } catch (err) {
      console.error('Failed to read clipboard:', err);
      alert('Unable to access clipboard. Make sure you have copied an image and try again.');
    }
  }

  function enableDnD() {
    function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }
    ;['dragenter','dragover','dragleave','drop'].forEach(ev => workspaceSection.addEventListener(ev, preventDefaults));
    ;['dragenter','dragover'].forEach(ev => workspaceSection.addEventListener(ev, () => workspaceSection.classList.add('dragover')));
    ;['dragleave','drop'].forEach(ev => workspaceSection.addEventListener(ev, () => workspaceSection.classList.remove('dragover')));
    workspaceSection.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      if (!dt) return;
      const file = (dt.files && dt.files[0]) || null;
      if (file) onFileSelected(file);
    });
  }

  function onFileSelected(file) {
    if (!file || !(file.type && file.type.startsWith('image/'))) {
      alert('Please select an image file');
      return;
    }
    state.file = file;
    const img = new Image();
    img.onload = () => {
      // Resize image if it's too large (max 1024px on either dimension)
      const maxSize = 1024;
      let { width: newWidth, height: newHeight } = img;
      
      if (newWidth > maxSize || newHeight > maxSize) {
        const ratio = Math.min(maxSize / newWidth, maxSize / newHeight);
        newWidth = Math.round(newWidth * ratio);
        newHeight = Math.round(newHeight * ratio);
        
        // Create a resized canvas
        const resizeCanvas = document.createElement('canvas');
        resizeCanvas.width = newWidth;
        resizeCanvas.height = newHeight;
        const resizeCtx = resizeCanvas.getContext('2d');
        resizeCtx.drawImage(img, 0, 0, newWidth, newHeight);
        
        // Create new image from resized canvas
        const resizedImg = new Image();
        resizedImg.onload = () => {
          state.image = resizedImg;
          state.naturalWidth = resizedImg.naturalWidth;
          state.naturalHeight = resizedImg.naturalHeight;
          setupImageState();
        };
        resizedImg.src = resizeCanvas.toDataURL('image/jpeg', 0.9);
      } else {
        state.image = img;
        state.naturalWidth = img.naturalWidth;
        state.naturalHeight = img.naturalHeight;
        setupImageState();
      }
      
      function setupImageState() {
        // Make the canvas visible BEFORE measuring width so we don't get 0
        setHidden(uploadMessage, true);
        setHidden(exampleShowcase, true);
        setHidden(canvasArea, false);
        
        // Wait a frame to ensure layout is updated, then size canvases accurately
        requestAnimationFrame(() => {
          layoutCanvases();
          drawImage();
          
          // Add initial state to history
          const canvas = document.createElement('canvas');
          canvas.width = state.naturalWidth;
          canvas.height = state.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(state.image, 0, 0);
          state.history = [canvas.toDataURL()];
          state.historyIndex = 0;
          updateUndoRedoButtons();
          submitStatus.textContent = '';
        });
      }
    };
    img.onerror = () => alert('Failed to load image');
    img.src = URL.createObjectURL(file);
  }

  function layoutCanvases() {
    if (!state.image) return;
    const wrapper = imageCanvas.parentElement;
    const maxWidth = wrapper.clientWidth || 800;
    const maxHeight = CANVAS_MAX_HEIGHT_PX; // fixed cap, ignore viewport height changes
    const iw = state.naturalWidth;
    const ih = state.naturalHeight;
    
    // Calculate scale to fit within both width and height constraints
    const scaleW = maxWidth / iw;
    const scaleH = maxHeight / ih;
    const scale = Math.min(scaleW, scaleH);
    
    let dw = Math.max(1, Math.round(iw * scale));
    let dh = Math.max(1, Math.round(ih * scale));

    const dpr = window.devicePixelRatio || 1;

    // Set CSS size
    imageCanvas.style.width = dw + 'px';
    imageCanvas.style.height = dh + 'px';

    // Set internal pixel size scaled by DPR for crisp rendering
    imageCanvas.width = Math.max(1, Math.round(dw * dpr));
    imageCanvas.height = Math.max(1, Math.round(dh * dpr));

    // Reset transforms then scale so drawing uses CSS pixels
    imageCtx.setTransform(1, 0, 0, 1, 0, 0);
    imageCtx.scale(dpr, dpr);

    state.displayWidth = dw;
    state.displayHeight = dh;
  }

  function drawImage() {
    if (!state.image) return;
    imageCtx.clearRect(0, 0, state.displayWidth, state.displayHeight);
    imageCtx.drawImage(state.image, 0, 0, state.displayWidth, state.displayHeight);
  }

  function addToHistory(base64Image) {
    // Remove any redo history
    if (state.historyIndex < state.history.length - 1) {
      state.history = state.history.slice(0, state.historyIndex + 1);
    }
    
    // Add new state
    state.history.push(base64Image);
    state.historyIndex++;
    
    // Update buttons
    updateUndoRedoButtons();
  }
  
  function updateUndoRedoButtons() {
    const undoBtn = document.getElementById('undoBtn');
    const redoBtn = document.getElementById('redoBtn');
    
    undoBtn.disabled = state.historyIndex <= 0;
    redoBtn.disabled = state.historyIndex >= state.history.length - 1;
  }
  
  function onUndo() {
    if (state.historyIndex > 0) {
      state.historyIndex--;
      loadImageFromHistory();
    }
  }
  
  function onRedo() {
    if (state.historyIndex < state.history.length - 1) {
      state.historyIndex++;
      loadImageFromHistory();
    }
  }
  
  function loadImageFromHistory() {
    const base64Image = state.history[state.historyIndex];
    const img = new Image();
    img.onload = () => {
      state.image = img;
      drawImage();
      updateUndoRedoButtons();
    };
    img.src = base64Image;
  }

  async function onSubmit() {
    if (!state.file) {
      alert('Please upload an image first.');
      return;
    }
    if (state.isSubmitting) return;
    
    // Get the prompt based on active tab
    let prompt = '';
    if (state.activeTab === 'text') {
      prompt = (hairstylePromptInput.value || '').trim();
      if (!prompt) {
        alert('Please enter a hairstyle description.');
        return;
      }
    } else if (state.activeTab === 'reference' && !state.referenceImage) {
      alert('Please upload a reference image or switch to text prompt.');
      return;
    }
    
    // Mark submitting, disable and show loading spinner in the button
    state.isSubmitting = true;
    showProcessingOverlay(); // Show blocking overlay
    if (!submitBtn.dataset.originalHtml) {
      submitBtn.dataset.originalHtml = submitBtn.innerHTML;
    }
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin" aria-hidden="true"></i><span style="margin-left:8px">Processing…</span>';
    submitBtn.setAttribute('aria-busy', 'true');
    submitStatus.textContent = 'Preparing image for hairstyle transformation...';
    
    try {
      // Prepare export canvas; enforce max dimension 1024 on output
      const origW = state.naturalWidth;
      const origH = state.naturalHeight;
      const maxW = MAX_IMAGE_WIDTH;
      const maxH = MAX_IMAGE_HEIGHT;
      const scaleToFit = Math.min(1, maxW / origW, maxH / origH);
      const outW = Math.max(1, Math.round(origW * scaleToFit));
      const outH = Math.max(1, Math.round(origH * scaleToFit));

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = outW;
      canvas.height = outH;
      
      // Draw the current state.image (which gets updated after each edit) scaled to output size
      ctx.drawImage(state.image, 0, 0, outW, outH);

      // Convert canvas to blob
      const canvasBlob = await new Promise(resolve => {
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          // Convert dataURL to Blob
          const byteString = atob(dataUrl.split(',')[1]);
          const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
          resolve(new Blob([ab], { type: mimeString }));
        } catch (_) {
          canvas.toBlob(resolve, 'image/jpeg', 0.85);
        }
      });
      
      submitStatus.textContent = 'Sending to AI for hairstyle transformation...';
      
      const fd = new FormData();
      fd.append('image', canvasBlob, 'current-image.jpg');
      fd.append('mode', state.activeTab);
      
      if (state.activeTab === 'text') {
        fd.append('prompt', prompt);
      } else if (state.activeTab === 'reference' && state.referenceImage) {
        fd.append('reference_image', state.referenceImage);
        fd.append('prompt', 'Transform the hairstyle to match the reference image');
      }

      const resp = await fetch('./api/process.php', { method: 'POST', body: fd });
      const ct = resp.headers.get('content-type') || '';
      const mode = resp.headers.get('x-processing-mode') || 'unknown';
      
      if (!resp.ok) {
        const msg = ct.includes('application/json') ? (await resp.json()).error : `HTTP ${resp.status}`;
        throw new Error(msg || 'Server error');
      }
      
      if (ct.includes('application/json')) {
        const data = await resp.json();
        if (data && data.error) throw new Error(data.error);
        
        // Handle our new JSON response with result image
        if (data.success && data.resultImage) {
          // Convert base64 to blob for result image
          const resultBin = atob(data.resultImage);
          const resultArray = new Uint8Array(resultBin.length);
          for (let i = 0; i < resultBin.length; i++) {
            resultArray[i] = resultBin.charCodeAt(i);
          }
          const resultBlob = new Blob([resultArray], { type: data.mimeType });
          
          if (lastResultUrl) {
            try { URL.revokeObjectURL(lastResultUrl); } catch (_) {}
          }
          const resultUrl = URL.createObjectURL(resultBlob);
          lastResultUrl = resultUrl;
          
          // Update canvas with the edited image for further editing
          const editedImg = new Image();
          editedImg.onload = () => {
            state.image = editedImg;
            state.naturalWidth = editedImg.naturalWidth;
            state.naturalHeight = editedImg.naturalHeight;
            layoutCanvases();
            drawImage();
            
            // Convert blob URL to base64 for history
            const historyCanvas = document.createElement('canvas');
            historyCanvas.width = editedImg.naturalWidth;
            historyCanvas.height = editedImg.naturalHeight;
            const historyCtx = historyCanvas.getContext('2d');
            historyCtx.drawImage(editedImg, 0, 0);
            addToHistory(historyCanvas.toDataURL());
          };
          editedImg.src = resultUrl;
          
          submitStatus.textContent = `Done (${mode}) - Canvas updated with new hairstyle`;
          return;
        }
        
        throw new Error('Unexpected JSON response');
      } else {
        throw new Error('Unknown response type');
      }
    } catch (err) {
      console.error(err);
      alert(err.message || 'Something went wrong. Please try again.');
      submitStatus.textContent = 'Error';
    } finally {
      // Hide processing overlay and restore button
      hideProcessingOverlay();
      submitBtn.disabled = false;
      state.isSubmitting = false;
      submitBtn.innerHTML = submitBtn.dataset.originalHtml || 'Transform Hair!';
      submitBtn.removeAttribute('aria-busy');
    }
  }

  function onRevert() {
    if (!state.history[0]) return; // No original image to revert to
    
    // Load the original image from history
    state.historyIndex = 0;
    loadImageFromHistory();
    
    // Update status
    submitStatus.textContent = 'Reverted to original image';
  }

  function onResize() {
    if (!state.image) return;
    const currentViewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
    // Ignore height-only changes (mobile URL bar hide/show). Recalc only on width changes.
    if (Math.abs(currentViewportWidth - lastViewportWidth) < 2) return;
    lastViewportWidth = currentViewportWidth;
    layoutCanvases();
    drawImage();
  }

  // Add both click and touchend events for all buttons to ensure mobile responsiveness
  function addButtonEvents(element, handler) {
    element.addEventListener('click', handler);
    element.addEventListener('touchend', (e) => {
      e.preventDefault();
      handler(e);
    });
  }

  // UI bindings - iOS-friendly event handling
  browseBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    fileInput.click();
  });
  browseBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    e.stopPropagation();
    fileInput.click();
  });
  uploadMessage.addEventListener('click', (e) => {
    if (e.target === browseBtn) return;
    e.preventDefault();
    fileInput.click();
  });
  uploadMessage.addEventListener('touchend', (e) => {
    if (e.target === browseBtn) return;
    e.preventDefault();
    fileInput.click();
  });
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return; // User canceled; do nothing
    onFileSelected(file);
  });
  enableDnD();

  // Tab switching
  addButtonEvents(textPromptTab, () => switchTab('text'));
  addButtonEvents(referenceImageTab, () => switchTab('reference'));

  // Reference image handling
  addButtonEvents(uploadReferenceBtn, () => referenceInput.click());
  addButtonEvents(pasteReferenceBtn, pasteReferenceFromClipboard);
  addButtonEvents(removeReferenceBtn, removeReferenceImage);
  
  referenceInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) onReferenceSelected(file);
  });

  // Prompt input handling
  hairstylePromptInput.addEventListener('input', () => {
    state.hairstylePrompt = hairstylePromptInput.value.trim();
  });

  addButtonEvents(document.getElementById('undoBtn'), onUndo);
  addButtonEvents(document.getElementById('redoBtn'), onRedo);
  // Debounced submit: ignore if a request is already in flight
  addButtonEvents(submitBtn, () => {
    if (state.isSubmitting) return;
    onSubmit();
  });
  addButtonEvents(document.getElementById('revertBtn'), onRevert);
  
  // New upload and download buttons
  addButtonEvents(document.getElementById('uploadNewBtn'), () => {
    // Do NOT revert yet; only trigger the picker. We'll update state only after a file is chosen.
    try { fileInput.value = ''; } catch (_) {}
    fileInput.click();
  });
  
  addButtonEvents(document.getElementById('downloadCurrentBtn'), async () => {
    // Render current image state to a temporary canvas with enforced caps
    const origW = state.naturalWidth;
    const origH = state.naturalHeight;
    const maxW = MAX_IMAGE_WIDTH;
    const maxH = MAX_IMAGE_HEIGHT;
    const scaleToFit = Math.min(1, maxW / origW, maxH / origH);
    const outW = Math.max(1, Math.round(origW * scaleToFit));
    const outH = Math.max(1, Math.round(origH * scaleToFit));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(state.image, 0, 0, outW, outH);

    // Prefer Blob for sharing/downloading (JPEG 100%)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 1.0));
    if (!blob) return;

    // Use Web Share API only on mobile (iOS/Android). Desktop should directly download.
    const isMobile = (() => {
      if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
        return navigator.userAgentData.mobile;
      }
      const ua = navigator.userAgent || '';
      return /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua);
    })();

    if (isMobile) {
      try {
        const file = new File([blob], 'hairstyle-transformation.jpg', { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Hairstyle transformation' });
          return;
        }
      } catch (_) {
        // fall through to download
      }
    }

    // Fallback: download via blob URL (desktop, some Android)
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hairstyle-transformation.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  window.addEventListener('resize', onResize);
})();
