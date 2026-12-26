
// Text: "SPLOOSH, SLOSH, BLOOP, SPLATT"
// Font: Poetsen One

let canvasWidth = 800, canvasHeight = 600;
let fontSize = 48, lineSpacing = 1.85;
let words = ["SPLOOSH, SLOSH", "BLOOP, SPLATT"];
let font, fontName = "PoetsenOne-Regular.ttf";

let backgroundColor = [15, 55, 95];
let neonColor = [135, 250, 255];
let letters = [], wordCenters = [], wordBoxes = [];

let activeWord = -1;
let selectedWord = -1;
let lastMouseX = 0, lastMouseY = 0;

async function setup() {
    createCanvas(canvasWidth, canvasHeight);
    frameRate(60);
    font = await loadFont(fontName);
    textFont(font);
    textSize(fontSize);
    textAlign(CENTER, CENTER);

    let globalWord = 0;
    let spacing = fontSize * lineSpacing;

    for (let r = 0; r < words.length; r++) {
        let line = words[r];
        let lineWidth = textWidth(line);
        let x = width / 2 - lineWidth / 2;
        let y = height / 2 + (r - 0.5) * spacing;
        let localWord = 0, index = 0;

        for (let ch of line) {
            let w = textWidth(ch);
            let word = globalWord + localWord;

            letters.push({
                ch, word,
                x: x + w / 2, y,
                baseX: x + w / 2, baseY: y,
                vx: 0, vy: 0,
                rotation: 0, scale: 1,
                scaleSpeed: 0,
                amplitude: 0,
                phase: index * 0.55,
                irregularity: random(0.5, 1.6),
                revealAt: -1,
                effectTime: -1
            });

            if (ch !== " " && ch !== ",") index++;
            if (ch === ",") {
                localWord++;
                index = 0;
            }
            x += w;
        }
        globalWord += localWord + 1;
    }

    for (let p = 0; p < globalWord; p++) {
        let group = letters.filter(l => l.word === p);
        let left = min(...group.map(l => l.baseX - textWidth(l.ch) / 2));
        let right = max(...group.map(l => l.baseX + textWidth(l.ch) / 2));

        wordCenters[p] = (left + right) / 2;
        wordBoxes[p] = {
            left: left - 12, right: right + 12,
            top: group[0].baseY - fontSize / 2 - 12,
            bottom: group[0].baseY + fontSize / 2 + 12
        };
    }
}

function hitLetter(l, force) {
    if (l.word === 0) {
        let dx = l.baseX - wordCenters[0];
        l.vx += (dx * 0.055 + (dx < 0 ? -2.2 : 2.2)) * force;
        l.vy += random(-2.4, 2.4) * force;
        l.scaleSpeed += 0.06;
        l.rotation += random(-0.03, 0.03);

    } else if (l.word === 1) {
        l.amplitude = 52 * force;

    } else if (l.word === 2) {
        l.effectTime = 0;

    } else {
        let amount = l.irregularity * force;
        l.vx += random(-6.5, 6.5) * amount;
        l.vy += random(-3.5, 3.5) * amount;
        l.rotation += random(-0.42, 0.42) * amount;
        l.scaleSpeed += 0.2 * amount;
    }
}

function draw() {
    background(...backgroundColor);
    textFont(font);
    textSize(fontSize);

    // Drag the selected word.
    if (activeWord !== -1 && mouseIsPressed) {
        let dx = mouseX - lastMouseX;
        let dy = mouseY - lastMouseY;

        for (let l of letters) {
            if (l.word !== activeWord) continue;
            l.baseX += dx;
            l.baseY += dy;
            l.x += dx;
            l.y += dy;
        }

        wordCenters[activeWord] += dx;
        let b = wordBoxes[activeWord];
        b.left += dx;
        b.right += dx;
        b.top += dy;
        b.bottom += dy;
    }

    let moveX = mouseX - lastMouseX;
    let moveY = mouseY - lastMouseY;

    for (let l of letters) {
        // Neon color appears one letter at a time.
        let lit = l.word === selectedWord &&
            l.revealAt >= 0 &&
            frameCount >= l.revealAt;

        // SPLOOSH: explosive splash.
        if (l.word === 0) {
            if (activeWord === 0 && mouseIsPressed) {
                let dx = l.baseX - wordCenters[0];
                l.vx += (dx * 0.055 + (dx < 0 ? -2.2 : 2.2)) * 0.12;
            }

            // SLOSH: continuous wave.
        } else if (l.word === 1) {
            let wave = frameCount * 0.085 + l.phase;
            l.x = l.baseX + sin(wave) * l.amplitude;
            l.rotation = cos(wave) * l.amplitude * 0.01;

            if (activeWord === 1 && mouseIsPressed)
                l.amplitude = 52;
            else
                l.amplitude *= 0.972;

            // BLOOP: compression and bounce.
        } else if (l.word === 2 && l.effectTime >= 0) {
            let t = ++l.effectTime;

            if (t < 18) {
                l.scale = map(t, 0, 18, 1, 0.45);
                l.y = l.baseY + map(t, 0, 18, 0, 7);
            } else if (t < 46) {
                l.scale = map(t, 18, 46, 0.45, 1.5);
                l.y = map(t, 18, 46, l.baseY + 7, l.baseY - 16);
            } else if (t < 64) {
                l.scale = map(t, 46, 64, 1.5, 1);
                l.y = map(t, 46, 64, l.baseY - 16, l.baseY + 6);
            } else {
                l.scale = 1;
                l.y = l.baseY;
                if (t >= 78) l.effectTime = -1;
            }

            // SPLATT: irregular movement.
        } else if (l.word === 3 && activeWord === 3 && mouseIsPressed) {
            l.vx += moveX * 0.18 * l.irregularity;
            l.vy += moveY * 0.18 * l.irregularity;
        }

        // Elastic return for SPLOOSH and SPLATT.
        if (l.word === 0 || l.word === 3) {
            l.vx = (l.vx + (l.baseX - l.x) * 0.045) * 0.88;
            l.vy = (l.vy + (l.baseY - l.y) * 0.045) * 0.88;
            l.vx = constrain(l.vx, -12, 12);
            l.vy = constrain(l.vy, -12, 12);

            l.x += l.vx;
            l.y += l.vy;
            l.scale = min(l.scale + l.scaleSpeed, 2.2);
            l.scaleSpeed *= 0.85;
            l.scale += (1 - l.scale) * 0.09;
            l.rotation *= 0.85;
        }

        // Draw white or neon letters.
        push();
        translate(l.x, l.y);
        rotate(l.rotation);
        shearX(constrain(l.vx * 0.015, -0.35, 0.35));
        scale(l.scale);

        drawingContext.save();
        if (lit) {
            drawingContext.shadowColor = "rgb(100,250,255)";
            drawingContext.shadowBlur = 42;
            fill(...neonColor);
        } else {
            drawingContext.shadowBlur = 0;
            fill(255);
        }

        noStroke();
        text(l.ch, 0, 0);
        drawingContext.restore();
        pop();
    }

    lastMouseX = mouseX;
    lastMouseY = mouseY;

    noStroke();
    textSize(14);
    fill(180);
    text("HOLD AND DRAG", width / 2, height - 30);
}

function mousePressed() {
    let touchedWord = -1;
    let minDistance = Infinity;

    for (let p = 0; p < wordBoxes.length; p++) {
        let b = wordBoxes[p];

        if (mouseX >= b.left && mouseX <= b.right &&
            mouseY >= b.top && mouseY <= b.bottom) {
            let d = abs(mouseX - wordCenters[p]);

            if (d < minDistance) {
                minDistance = d;
                touchedWord = p;
            }
        }
    }

    if (touchedWord === -1) return;

    activeWord = touchedWord;
    selectedWord = touchedWord;
    lastMouseX = mouseX;
    lastMouseY = mouseY;

    let index = 0;
    let force = random(1, 2);

    for (let l of letters) {
        if (l.word !== touchedWord) continue;

        if (l.ch !== " " && l.ch !== ",") {
            l.revealAt = frameCount + index * 3;
            index++;
        }

        hitLetter(l, force);
    }
}

function mouseReleased() {
    activeWord = -1;
}
