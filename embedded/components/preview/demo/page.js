function japanSection(type) {
    return { navigation: 'jp-bar', footer: 'jp-bar', destinations: 'jp-places', reviews: 'jp-quote' }[type];
}

// Keep edited fields in their real layout order. A custom stack falls back
// to one column instead of assigning the wrong text to a destination.
function japanField(state, id, order) {
    const field = { title: 'title', label: 'label', copy: 'body', cta: 'action' }[japanKind(id)];
    const classes = ['jp-field', 'jp-' + field];
    if (state.type === 'destinations' &&
        order.join() === 'label,title,title2,copy,title3,copy2,title4,copy3') {
        const index = order.indexOf(id);
        if (index >= 2) {
            const n = Math.floor(index / 2);
            classes.push('jp-col-' + n, ...(index % 2 ? ['jp-detail'] : ['jp-city', 'jp-city-' + n]));
        }
    }
    return classes;
}

// Second original travel print, drawn locally so the demo needs no external images.
function japanAlps(canvas, night) {
    const c = canvas.getContext('2d');
    const ink = '#102e30';
    let seed = 173;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function shape(color, points) {
        c.fillStyle = color;
        c.beginPath();
        for (const [x, y] of points) c.lineTo(x, y);
        c.closePath();
        c.fill();
    }
    function box(color, x, y, w, h) {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
    }
    box(night ? '#364e63' : '#f6d2a7', 0, 0, 1100, 1100);
    c.fillStyle = night ? '#f5daa3' : '#db4826';
    c.beginPath();
    c.arc(705, 344, 195, 0, 2 * Math.PI);
    c.fill();
    for (let i = 0; i < 32; i++) box('#fff4d888', random() * 1100, 220 + random() * 270, random() * 200, 3);
    for (let [i, color] of ['#bd8467','#916052','#436462','#23484a'].entries()) {
        const ridge = [[0, 1100]];
        for (let x = 0; x <= 1100; x += 5) {
            const y = 425 + 106 * i + 120 * Math.sin(x / 208 + i * 1.7) + 32 * Math.cos(x / 70 + i);
            ridge.push([x, y - random() * (i * 11 + 4)]);
        }
        shape(color, [...ridge, [1100, 1100]]);
    }
    // A hillside of tiled roofs and warm paper windows.
    for (let y = 745; y < 1110; y += 84) {
        for (let x = -70; x < 1100; x += 148) {
            const a = x + random() * 40, b = y + random() * 45;
            box('#bd6941', a, b, 130, 90);
            shape(ink, [[a - 18,b],[a + 14,b - 38],[a + 116,b - 38],[a + 148,b]]);
            for (let i = 0; i < 6; i++) box(random() > 0.5 ? '#efaf65' : ink, a + 15 + i * 17, b + 12, 12, 24);
        }
    }
    box(ink, 342, 190, 9, 200);
    for (let i = 0; i < 8; i++) box(ink, 333, 224 + 9 * i, 27, 4);
    for (let i = 0; i < 5; i++) {
        const x = 346, y = 400 + i * 109, w = 145 + i * 19;
        box('#932f1e', x - w * 0.54, y, w * 1.08, 125);
        for (let k = -2; k <= 2; k++) box('#f4b460', x + k * 28 - 10, y + 22, 20, 32);
        shape(ink, [[x-w,y-24],[x-w*0.68,y-27],[x,y-(i ? 84 : 114)],[x+w*0.68,y-27],[x+w,y-24],[x+w*0.86,y+10],[x-w*0.86,y+10]]);
        box('#e54a23', x-w*0.77, y+9, w*1.54, 7);
    }
    for (let i = 0; i < 110; i++) {
        const x = random() * 1100, y = 1080 - (1 + Math.cos(x / 175)) * 64;
        shape(ink, [[x-70,1100],[x,y - random() * 145],[x+70,1100]]);
    }
    const pixels = c.getImageData(0, 0, 1100, 1100);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const grain = random() * 26 - 13;
        for (let k = 0; k < 3; k++) pixels.data[i + k] += grain;
    }
    c.putImageData(pixels, 0, 0);
}
