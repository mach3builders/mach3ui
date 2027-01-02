// Only the selected image receives a paste. Never read the system clipboard in the background.
function bindPreviewImage(root, getTarget, save, report) {
    const input = root.querySelector('#mb-image-file');
    const replace = root.querySelector('[data-a="replace"]');
    const page = root.querySelector('#mb-current');
    let pickerTarget;
    let busy = false;

    async function compress(file) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 ** 2)
            throw new Error('Kies een JPG, PNG of WebP van maximaal 10 MB.');
        let bitmap;
        try {
            bitmap = await createImageBitmap(file);
        } catch {
            throw new Error('Afbeelding onleesbaar. Kies een ander bestand.');
        }
        try {
            if (bitmap.width * bitmap.height > 40000000)
                throw new Error('Kies een afbeelding van maximaal 40 megapixels.');
            const canvas = document.createElement('canvas');
            const longest = Math.max(bitmap.width, bitmap.height);
            for (const [limit, quality] of [
                [1600, 0.88],
                [1280, 0.82],
                [960, 0.76],
                [720, 0.7],
                [480, 0.65],
            ]) {
                const scale = Math.min(1, limit / longest);
                canvas.width = Math.max(1, Math.round(bitmap.width * scale));
                canvas.height = Math.max(1, Math.round(bitmap.height * scale));
                canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
                const url = canvas.toDataURL('image/webp', quality);
                if (!url.startsWith('data:image/webp;base64,')) break;
                if (url.length <= 220000) return url.split(',')[1];
            }
            throw new Error('Verkleinen mislukt. Kies een kleiner bestand.');
        } finally {
            bitmap.close();
        }
    }

    async function upload(file, target) {
        if (!target || busy || !file) return;
        busy = true;
        replace.disabled = true;
        replace.setAttribute('aria-busy', 'true');
        const spinner = root.querySelector('#mb-spinner').content.firstElementChild.cloneNode(true);
        replace.append(spinner);
        report('Verwerken · ' + file.name);
        try {
            const webp = await compress(file);
            const current = getTarget();
            if (target.element !== current?.element || target.pageId !== current?.pageId || target.blockId !== current?.blockId || target.version !== current?.version || target.latest !== current?.latest)
                throw new Error('De selectie is gewijzigd. Kies de afbeelding opnieuw.');
            const revision = await save({ ...target, webp });
            if (getTarget()?.latest < revision) report('Afbeelding opgeslagen. Preview bijwerken…');
        } catch (error) {
            report(error.message || 'Upload mislukt. Probeer het opnieuw.');
        } finally {
            busy = false;
            replace.disabled = root.hasAttribute('data-expired');
            spinner.remove();
            replace.removeAttribute('aria-busy');
        }
    }

    function choose(ready) {
        if (busy || replace.disabled) return;
        pickerTarget = ready ? ready.then((saved) => (saved ? getTarget() : null)) : getTarget();
        if (!pickerTarget) return;
        try {
            if (input.showPicker) input.showPicker();
            else input.click();
        } catch {
            pickerTarget = null;
            report('Bestandskiezer geblokkeerd. Sleep of plak de afbeelding op de illustratie.');
        }
    }
    replace.addEventListener('click', () => choose());
    input.addEventListener('change', async () => {
        const file = input.files[0];
        input.value = '';
        const target = await pickerTarget;
        if (file && target) upload(file, target);
    });
    root.addEventListener('paste', (event) => {
        const target = getTarget();
        if (!target || !event.clipboardData?.files.length) return;
        event.preventDefault();
        upload(event.clipboardData.files[0], target);
    });
    page.addEventListener('dragover', (event) => {
        if (event.target.closest('.mb-art, .doc-art')) event.preventDefault();
    });
    page.addEventListener('drop', (event) => {
        const art = event.target.closest('.mb-art, .doc-art');
        if (!art) return;
        event.preventDefault();
        if (art.getAttribute('aria-pressed') !== 'true') art.click();
        if (art.getAttribute('aria-pressed') === 'true') upload(event.dataTransfer.files[0], getTarget());
    });
    return choose;
}
