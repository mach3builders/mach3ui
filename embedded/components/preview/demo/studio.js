// Locally drawn architectural studies. No external image service or tracking requests.
function studioStudy(water) {
    const paper = document.createElement('canvas');
    paper.width = 1200;
    paper.height = 940;
    const c = paper.getContext('2d');
    let seed = water ? 854 : 277;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rect = (fill, x, y, w, h) => {
        c.fillStyle = fill;
        c.fillRect(x, y, w, h);
    };
    const poly = (fill, ...points) => {
        c.fillStyle = fill;
        c.beginPath();
        for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
        c.closePath();
        c.fill();
    };
    const sky = c.createLinearGradient(0, 0, 0, 700);
    sky.addColorStop(0, water ? '#9cadb1' : '#c3d0d2');
    sky.addColorStop(1, '#faf1dc');
    rect(sky, 0, 0, 1200, 940);
    function tree(x, y, h) {
        rect('#403b30', x, y - h, h / 56, h);
        for (let i = 0; i < 980; i++) {
            const a = random() * Math.PI * 2,
                r = Math.sqrt(random());
            const u = Math.sin(a) * r,
                v = Math.cos(a) * r;
            rect(
                ['#384335', '#53604a', '#737e56', '#98965d'][Math.floor(random() * 2 + 1 - u)],
                x + h * u * 0.26,
                y - h * 0.78 + h * v * 0.34,
                random() * h * 0.06,
                h * 0.027,
            );
        }
    }
    function windowWall(x, y, w, h) {
        rect('#292b26', x, y, w, h);
        for (let i = 0; i < w - 68; i += 75) {
            rect(i % 150 ? '#626b63' : '#49514a', x + i + 6, y + 5, 69, h - 12);
            rect('#d6bb91', x + i + 7, y + 24, 6 + random() * 32, h - 31);
            rect('#0003', x + i + 5, y + 5, 70, 43);
            rect('#faf3ca24', x + i + 47, y + 5, 20, h - 12);
        }
    }
    if (water) {
        for (let x = 0; x < 1200; x += 44) tree(x, 650, 80 + random() * 112);
        tree(838, 622, 430);
        tree(305, 622, 310);
        rect('#99886e', 0, 627, 1200, 80);
        rect('#222924', 182, 374, 844, 270);
        windowWall(218, 388, 750, 248);
        rect('#b27a4e', 514, 382, 168, 260);
        for (let i = 515; i < 680; i += 7) rect('#513827', i, 382, 2, 260);
        rect('#e8d8ba', 96, 328, 995, 40);
        rect('#282e28', 96, 368, 995, 18);
        for (let x = 148; x < 1090; x += 218) rect('#302f28', x, 368, 9, 293);
        rect('#e0ceb0', 96, 639, 995, 24);
        rect('#292d28', 96, 663, 995, 18);
        rect('#82948c', 0, 684, 1200, 256);
        for (let y = 685; y < 940; y += 2) {
            c.globalAlpha = 0.52;
            c.drawImage(paper, 0, 1368 - y, 1200, 2, random() * 40 - 20, y, 1200, 2);
            c.globalAlpha = 1;
            rect('#fafada55', random() * 1200, y, random() * 170, 1);
        }
    } else {
        rect('#d6b99b', 0, 697, 1200, 300);
        poly('#ad6141', 118, 268, 739, 119, 739, 744, 118, 698);
        poly('#7a402e', 739, 119, 1200, 245, 1200, 688, 739, 744);
        for (let i = 0; i < 2400; i++)
            rect('#ffdeb317', 120 + random() * 620, 273 + random() * 407, random() * 22, 3);
        rect('#713c2e', 244, 330, 358, 201);
        windowWall(272, 341, 300, 177);
        rect('#985238', 116, 490, 630, 65);
        windowWall(212, 554, 525, 186);
        poly('#562e24', 730, 468, 1200, 388, 1200, 706, 730, 746);
        windowWall(784, 505, 375, 207);
        poly('#e7c6a5', 15, 442, 735, 481, 735, 530, 15, 497);
        poly('#bc8c6b', 735, 481, 1200, 422, 1200, 470, 735, 530);
        rect('#e0b48d', 152, 490, 28, 249);
        rect('#cc9e79', 707, 494, 28, 258);
        poly('#81634e66', 0, 749, 746, 751, 1020, 940, 0, 940);
        tree(893, 800, 550);
        tree(40, 770, 485);
        poly('#d7bf9c', 766, 815, 1000, 815, 1060, 863, 821, 863);
        rect('#776754', 821, 863, 239, 32);
    }
    const film = c.getImageData(0, 0, 1200, 940);
    for (let i = 0; i < film.data.length; i += 4) {
        const d = (random() - 0.5) * 18;
        for (let j = 0; j < 3; j++) film.data[i + j] += d;
    }
    c.putImageData(film, 0, 0);
    return paper;
}
