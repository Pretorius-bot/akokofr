// Admin dashboard: add and remove the photos shown on the home page slideshow.
(function () {
    var input = document.getElementById('photoInput');
    var captionBox = document.getElementById('photoCaption');
    var btn = document.getElementById('photoUploadBtn');
    var statusEl = document.getElementById('photoStatus');
    var grid = document.getElementById('photoGrid');
    if (!input || !grid) return;

    function say(msg, bad) { statusEl.textContent = msg; statusEl.style.color = bad ? '#b00020' : '#1b5e20'; }

    async function loadPhotos() {
        grid.textContent = 'Loading...';
        try {
            var r = await fetch('/admin/gallery');
            var d = await r.json();
            grid.textContent = '';
            if (!d.success || !d.photos.length) {
                grid.textContent = 'No photos added yet. The home page is showing the default school photos.';
                return;
            }
            d.photos.forEach(function (p) {
                var card = document.createElement('div'); card.className = 'photo-card';
                var img = document.createElement('img'); img.src = '/admin/gallery/' + p.id + '/image'; img.alt = p.caption || 'School photo';
                var cap = document.createElement('div'); cap.className = 'photo-caption'; cap.textContent = p.caption || '(no caption)';
                var del = document.createElement('button'); del.type = 'button'; del.textContent = 'Delete';
                del.addEventListener('click', function () { removePhoto(p.id); });
                card.appendChild(img); card.appendChild(cap); card.appendChild(del); grid.appendChild(card);
            });
        } catch (e) {
            grid.textContent = 'Could not load photos. Please refresh and try again.';
        }
    }

    // Shrink the photo in the browser first, so uploads are quick and use little storage
    async function shrink(file) {
        var bmp = await createImageBitmap(file);
        var scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        var c = document.createElement('canvas');
        c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        return new Promise(function (ok, fail) {
            c.toBlob(function (b) { b ? ok(b) : fail(new Error('conversion failed')); }, 'image/jpeg', 0.82);
        });
    }

    async function upload() {
        var files = Array.prototype.slice.call(input.files || []);
        if (!files.length) { say('Choose one or more photos first.', true); return; }
        btn.disabled = true; var done = 0;
        for (var i = 0; i < files.length; i++) {
            say('Uploading photo ' + (i + 1) + ' of ' + files.length + '...');
            try {
                var blob = await shrink(files[i]);
                var r = await fetch('/admin/gallery?caption=' + encodeURIComponent(captionBox.value.trim()), {
                    method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob
                });
                if (r.status === 401 || r.status === 403) { say('Your session has ended. Please log in again.', true); break; }
                var d = await r.json();
                if (!d.success) { say(d.message || 'Upload failed.', true); break; }
                done++;
            } catch (e) {
                say('Could not upload ' + files[i].name + '. Is it a photo?', true); break;
            }
        }
        btn.disabled = false;
        if (done) { say(done + ' photo' + (done > 1 ? 's' : '') + ' added.'); input.value = ''; captionBox.value = ''; }
        loadPhotos();
    }

    async function removePhoto(id) {
        if (!confirm('Delete this photo from the home page?')) return;
        try {
            var r = await fetch('/admin/gallery/' + id, { method: 'DELETE' });
            var d = await r.json();
            say(d.success ? 'Photo deleted.' : 'Could not delete the photo.', !d.success);
        } catch (e) { say('Could not delete the photo.', true); }
        loadPhotos();
    }

    btn.addEventListener('click', upload);
    var tab = document.querySelector('.tab[data-tab="photos"]');
    if (tab) tab.addEventListener('click', loadPhotos);
})();
