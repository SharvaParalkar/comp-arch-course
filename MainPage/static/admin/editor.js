(() => {
  const OWNER = 'SharvaParalkar';
  const REPO = 'comp-arch-course';
  const BRANCH = 'main';
  const CONTENT_PATH = 'MainPage/content/pages/home-builder.json';
  const MEDIA_PATH = 'MainPage/static/uploads/media';
  const PUBLIC_MEDIA = '/uploads/media/';
  const AUTH_ORIGIN = 'https://cms-auth.sharvaparalkar.workers.dev';
  const AUTH_URL = `${AUTH_ORIGIN}/auth?provider=github&site_id=calab.net`;
  let token = '';
  let contentSha = null;
  let dirty = false;

  const status = document.querySelector('#save-status');
  const authButton = document.querySelector('#auth-button');
  const saveButton = document.querySelector('#save-button');
  const mediaButton = document.querySelector('#media-button');
  const dialog = document.querySelector('#media-dialog');
  const mediaList = document.querySelector('#media-list');
  const uploadInput = document.querySelector('#media-upload');

  const editor = grapesjs.init({
    container: '#editor',
    height: '100%',
    fromElement: false,
    storageManager: false,
    noticeOnUnload: false,
    selectorManager: { componentFirst: true },
    deviceManager: { devices: [
      { id: 'desktop', name: 'Desktop', width: '' },
      { id: 'tablet', name: 'Tablet', width: '768px', widthMedia: '992px' },
      { id: 'mobile', name: 'Mobile', width: '390px', widthMedia: '767px' },
    ] },
    blockManager: { appendTo: '#blocks' },
    panels: { defaults: [] },
    layerManager: { appendTo: '#layers' },
    traitManager: { appendTo: '#traits' },
    selectorManager: { appendTo: '#selectors' },
    styleManager: { appendTo: '#styles', sectors: [
      { name: 'Layout', open: true, properties: ['display', 'flex-direction', 'justify-content', 'align-items', 'gap', 'width', 'height', 'margin', 'padding'] },
      { name: 'Typography', open: false, properties: ['font-family', 'font-size', 'font-weight', 'letter-spacing', 'color', 'line-height', 'text-align'] },
      { name: 'Decorations', open: false, properties: ['background-color', 'background', 'border', 'border-radius', 'box-shadow'] },
    ] },
    assetManager: { assets: [], upload: false },
    canvas: { styles: ['/css/site.css'] },
  });

  editor.BlockManager.add('section', { label: 'Section', category: 'Layout', content: '<section style="padding:64px 6%;"><h2>Section heading</h2><p>Add your content here.</p></section>' });
  editor.BlockManager.add('two-column', { label: 'Two columns', category: 'Layout', content: '<section style="display:grid;grid-template-columns:1fr 1fr;gap:32px;padding:48px 6%;"><div><h2>Heading</h2><p>Write your text here.</p></div><div><h2>Heading</h2><p>Write your text here.</p></div></section>' });
  editor.BlockManager.add('image', { label: 'Image', category: 'Media', content: { type: 'image', attributes: { src: 'https://placehold.co/1200x700?text=Choose+from+Media+Library', alt: 'Replace with an image from Media Library' }, style: { width: '100%', 'object-fit': 'cover' } } });
  editor.BlockManager.add('video', { label: 'Video', category: 'Media', content: '<video controls playsinline style="width:100%;"><source src="" type="video/mp4"></video>' });
  editor.BlockManager.add('button', { label: 'Button / link', category: 'Basic', content: '<a href="#" style="display:inline-block;padding:12px 20px;background:#c6dd74;color:#18200c;text-decoration:none;">Explore</a>' });
  editor.BlockManager.add('heading', { label: 'Heading', category: 'Basic', content: '<h2 style="font-size:clamp(28px,4vw,52px);">Add a heading</h2>' });
  editor.BlockManager.add('text', { label: 'Text', category: 'Basic', content: '<p style="font-size:18px;line-height:1.6;">Add your text here.</p>' });
  editor.Commands.add('set-device-desktop', { run: ed => ed.setDevice('Desktop') });
  editor.Commands.add('set-device-tablet', { run: ed => ed.setDevice('Tablet') });
  editor.Commands.add('set-device-mobile', { run: ed => ed.setDevice('Mobile') });
  document.querySelectorAll('[data-device]').forEach(button => button.addEventListener('click', () => {
    editor.setDevice(button.dataset.device);
    document.querySelectorAll('[data-device]').forEach(item => item.classList.toggle('active', item === button));
  }));
  document.querySelector('#blocks').append(editor.BlockManager.render());
  document.querySelector('#styles').append(editor.StyleManager.render());
  document.querySelector('#layers').append(editor.LayerManager.render());
  editor.on('update', () => { dirty = true; updateStatus('Unsaved changes'); });

  function updateStatus(message) { status.textContent = message; }
  function setSignedIn(yes) {
    authButton.textContent = yes ? 'GitHub connected' : 'Sign in with GitHub';
    authButton.disabled = yes;
    saveButton.disabled = !yes;
    mediaButton.disabled = !yes;
  }

  function signIn() {
    const popup = window.open(AUTH_URL, 'calab-cms-auth', 'width=600,height=720');
    if (!popup) { updateStatus('Allow the sign-in popup, then retry'); return; }
    updateStatus('Waiting for GitHub sign-in…');
    const onMessage = (event) => {
      if (event.origin !== AUTH_ORIGIN || typeof event.data !== 'string') return;
      if (event.data === 'authorizing:github') {
        popup.postMessage('authorizing:github', AUTH_ORIGIN);
        return;
      }
      const prefix = 'authorization:github:success:';
      if (!event.data.startsWith(prefix)) return;
      try {
        const auth = JSON.parse(event.data.slice(prefix.length));
        if (!auth.token) throw new Error('GitHub did not return an access token.');
        token = auth.token;
        window.removeEventListener('message', onMessage);
        setSignedIn(true);
        updateStatus('Loading homepage content…');
        loadContent();
      } catch (error) {
        updateStatus(error.message);
        window.removeEventListener('message', onMessage);
      }
    };
    window.addEventListener('message', onMessage);
    const timeout = window.setInterval(() => {
      if (popup.closed) {
        window.clearInterval(timeout);
        window.removeEventListener('message', onMessage);
        if (!token) updateStatus('Sign-in closed');
      }
    }, 500);
  }

  async function github(path, options = {}) {
    const response = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`, {
      ...options,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(options.headers || {}) },
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`${error.message || 'GitHub request failed'} (${response.status})`);
    }
    return response.json();
  }

  async function loadContent() {
    try {
      const result = await github(CONTENT_PATH + `?ref=${BRANCH}`);
      contentSha = result.sha;
      const saved = JSON.parse(decodeURIComponent(escape(atob(result.content.replace(/\s/g, '')))));
      editor.setComponents(saved.html || '');
      editor.setStyle(saved.css || '');
      dirty = false;
      updateStatus('Connected · homepage loaded');
    } catch (error) {
      if (error.message.includes('(404)')) {
        contentSha = null;
        updateStatus('Connected · add content, then save');
      } else updateStatus(`Could not load: ${error.message}`);
    }
  }

  async function saveContent() {
    saveButton.disabled = true;
    updateStatus('Saving to GitHub…');
    try {
      const value = JSON.stringify({ html: editor.getHtml(), css: editor.getCss() }, null, 2);
      const bytes = new TextEncoder().encode(value);
      let binary = '';
      bytes.forEach(byte => { binary += String.fromCharCode(byte); });
      const body = { message: 'Update homepage visual content', content: btoa(binary), branch: BRANCH };
      if (contentSha) body.sha = contentSha;
      const result = await github(CONTENT_PATH, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      contentSha = result.content.sha;
      dirty = false;
      updateStatus('Saved · commit created on main');
    } catch (error) { updateStatus(`Save failed: ${error.message}`); }
    finally { saveButton.disabled = false; }
  }

  async function openMedia() {
    dialog.hidden = false;
    mediaList.innerHTML = '<p class="empty-state">Loading repository media…</p>';
    try {
      const files = await github(`${MEDIA_PATH}?ref=${BRANCH}`);
      mediaList.replaceChildren();
      const assets = files.filter(file => file.type === 'file' && /\.(png|jpe?g|gif|webp|svg|mp4|webm)$/i.test(file.name));
      assets.forEach(file => {
        const url = PUBLIC_MEDIA + encodeURIComponent(file.name);
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'media-item';
        const preview = /\.(mp4|webm)$/i.test(file.name) ? document.createElement('video') : document.createElement('img');
        preview.src = url;
        if (preview.tagName === 'VIDEO') preview.muted = true;
        const name = document.createElement('span'); name.textContent = file.name;
        button.append(preview, name);
        button.addEventListener('click', () => {
          const selected = editor.getSelected();
          if (selected && selected.is('image')) selected.addAttributes({ src: url, alt: file.name });
          else if (selected && selected.is('video')) selected.addAttributes({ src: url, controls: true, playsinline: true });
          else editor.AssetManager.add({ src: url, name: file.name });
          dialog.hidden = true;
        });
        mediaList.append(button);
      });
      if (!assets.length) mediaList.innerHTML = '<p class="empty-state">No images or videos found in the media folder.</p>';
    } catch (error) { mediaList.innerHTML = `<p class="empty-state">Could not load media: ${escapeHtml(error.message)}</p>`; }
  }

  function escapeHtml(value) { return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  async function uploadMedia(file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { updateStatus('Please choose a file under 20 MB'); return; }
    try {
      updateStatus(`Uploading ${file.name}…`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      bytes.forEach(byte => { binary += String.fromCharCode(byte); });
      const path = `${MEDIA_PATH}/${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
      await github(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `Add media ${file.name}`, content: btoa(binary), branch: BRANCH }) });
      updateStatus('Media uploaded · choose it from the library');
      openMedia();
    } catch (error) { updateStatus(`Upload failed: ${error.message}`); }
  }

  authButton.addEventListener('click', signIn);
  saveButton.addEventListener('click', saveContent);
  mediaButton.addEventListener('click', openMedia);
  document.querySelector('#close-media').addEventListener('click', () => { dialog.hidden = true; });
  document.querySelector('#upload-button').addEventListener('click', () => uploadInput.click());
  uploadInput.addEventListener('change', () => uploadMedia(uploadInput.files[0]));
  window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
})();
