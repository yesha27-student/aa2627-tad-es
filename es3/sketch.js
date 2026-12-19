/*
Testo: onomatopee d'acqua, "SPLOOSH, SLOSH, BLOOP, SPLATT" (testo proprio)
Font: Poetsen One, https://fonts.google.com/specimen/Poetsen+One
Composizione: le due righe stanno al centro; il clic genera un'onda che
spinge le lettere e le colora, l'esplosione (tasto E) le disperde con
schizzi tipografici e il tasto E le riporta indietro. Le spinte e gli
schizzi usano valori casuali, quindi il risultato cambia a ogni interazione.
*/

let canvasWidth = 800;
let canvasHeight = 600;
let TESTO = ["SPLOOSH, SLOSH", "BLOOP, SPLATT"];
let nomeFont = "PoetsenOne-Regular.ttf";
let font;
let dimensioneFont = 48;
let interlineaFattore = 1.85;

let colori = [
    [56, 120, 255], [0, 255, 100], [255, 235, 0],
    [255, 40, 55], [165, 70, 255], [255, 95, 195]
];
let coloreBaseSchizzo = [56, 214, 255];
let simboli = ["·", "°", ",", "~"];

let ondaCfg = {
    intervallo: 150, crescita: 5, caloVita: 4, max: 2, spintaMin: 4, spintaMax: 6,
    forzaMax: 1.5, forzaMin: 0.5, spintaVert: 1.8, limVx: 7, limVy: 8, gocceColpo: 2
};
let esplosioneCfg = {
    durata: 175, velMin: 4.5, velMax: 8.5, rotMin: -0.2, rotMax: 0.2,
    scalaMin: 0.05, scalaMax: 0.09, gocceLettera: 7, attrito: 0.996
};
let gocciaCfg = {
    velMin: 3, velMax: 10, dimMin: 16, dimMax: 25, colpoVelMin: 1.5, colpoVelMax: 4.5,
    colpoDimMin: 14, colpoDimMax: 21, gravita: 0.14, caloVita: 4
};
let ritornoCfg = { richiamo: 0.045, attrito: 0.88, richiamoScala: 0.09, attritoRot: 0.85, velReverse: 2 };
let clipCfg = { margine: 40, basso: 110, raggio: 24 };

let caratteri = [], onde = [], gocce = [], storia = [], coloriParole = [];
let ultimoClick = 0, indiceColore = 0, esplosione = false, esplosaFinita = false;
let reverse = false, reverseIndice = 0, inizioEsplosione = 0;

async function setup() {
    createCanvas(canvasWidth, canvasHeight);
    frameRate(60);
    font = await loadFont(nomeFont);
    textFont(font);
    textSize(dimensioneFont);
    textAlign(CENTER, CENTER);
    angleMode(RADIANS);

    let parolaGlobale = 0;
    let interlinea = dimensioneFont * interlineaFattore;
    let yInizio = height / 2 - interlinea * 0.55;

    for (let r = 0; r < TESTO.length; r++) {
        let riga = TESTO[r];
        let larghezza = 0;
        for (let ch of riga) larghezza += fontWidth(ch);
        let x = width / 2 - larghezza / 2;
        let y = yInizio + r * interlinea;
        let parolaLocale = 0;

        for (let ch of riga) {
            let w = fontWidth(ch);
            let p = parolaGlobale + parolaLocale;
            coloriParole[p] = null;
            caratteri.push({
                ch, x: x + w / 2, y, baseX: x + w / 2, baseY: y,
                vx: 0, vy: 0, rot: 0, rotVel: 0, scala: 1, scalaVel: 0,
                delay: 0, parola: p, separatore: ch === "," || ch === " "
            });
            if (ch === ",") parolaLocale++;
            x += w;
        }
        parolaGlobale += parolaLocale + 1;
    }
}

function salvaStato() {
    storia.push(caratteri.map((l) => ({
        x: l.x, y: l.y, vx: l.vx, vy: l.vy, rot: l.rot, rotVel: l.rotVel, scala: l.scala, scalaVel: l.scalaVel
    })));
}

function creaGoccia(x, y, angolo, velocita, dimMin, dimMax, colore) {
    gocce.push({
        ch: random(simboli), x, y, vx: cos(angolo) * velocita, vy: sin(angolo) * velocita,
        vita: 255, dim: random(dimMin, dimMax), colore: [...colore]
    });
}

function esplodiParole() {
    esplosione = true;
    esplosaFinita = false;
    inizioEsplosione = frameCount;
    storia = [];
    salvaStato();

    for (let i = 0; i < caratteri.length; i++) {
        let l = caratteri[i];
        let dx = l.x - width / 2;
        let dy = l.y - height / 2;
        let angoloBase = abs(dx) + abs(dy) < 30 ? random(TWO_PI) : atan2(dy, dx);
        let scarto = (l.parola % 2 === 0 ? -0.22 : 0.22) + (i % 3 - 1) * 0.14 + random(-0.18, 0.18);
        let spintaParola = l.parola % 2 === 0 ? -1.1 : 1.1;
        let velocita = random(esplosioneCfg.velMin, esplosioneCfg.velMax);

        Object.assign(l, {
            delay: floor(map(dist(l.x, l.y, width / 2, height / 2), 0, 350, 0, 22)),
            vx: cos(angoloBase + scarto) * velocita + spintaParola,
            vy: sin(angoloBase + scarto) * velocita,
            rotVel: random(esplosioneCfg.rotMin, esplosioneCfg.rotMax),
            scalaVel: random(esplosioneCfg.scalaMin, esplosioneCfg.scalaMax)
        });

        let col = coloriParole[l.parola] || coloreBaseSchizzo;
        for (let k = 0; k < esplosioneCfg.gocceLettera; k++) {
            creaGoccia(l.x, l.y, random(TWO_PI), random(gocciaCfg.velMin, gocciaCfg.velMax), gocciaCfg.dimMin, gocciaCfg.dimMax, col);
        }
    }
}

function draw() {
    background(5, 12, 24);

    for (let o of onde) {
        if (esplosione || esplosaFinita || reverse) continue;
        o.r += ondaCfg.crescita;
        o.vita -= ondaCfg.caloVita;

        for (let i = 0; i < caratteri.length; i++) {
            let l = caratteri[i];
            let dx = o.x - l.x;
            let dy = o.y - l.y;
            let d2 = dx * dx + dy * dy;
            if (d2 > o.r * o.r || o.colpite[i]) continue;

            let d = max(sqrt(d2), 1);
            let forza = map(o.vita, 255, 0, ondaCfg.forzaMax, ondaCfg.forzaMin);
            l.vy = constrain(l.vy - o.spinte[i] * forza, -ondaCfg.limVy, ondaCfg.limVy);
            l.vx = constrain(l.vx + (dx / d) * -ondaCfg.spintaVert * forza, -ondaCfg.limVx, ondaCfg.limVx);
            for (let p = 0; p < coloriParole.length; p++) coloriParole[p] = [...o.colore];

            for (let k = 0; k < ondaCfg.gocceColpo; k++) {
                creaGoccia(l.x, l.y, random(-PI * 0.85, -PI * 0.15), random(gocciaCfg.colpoVelMin, gocciaCfg.colpoVelMax), gocciaCfg.colpoDimMin, gocciaCfg.colpoDimMax, o.colore);
            }
            o.colpite[i] = true;
        }
    }
    onde = onde.filter((o) => o.vita > 0);

    push();
    beginClip();
    rect(clipCfg.margine, clipCfg.margine, width - clipCfg.margine * 2, height - clipCfg.basso, clipCfg.raggio);
    endClip();
    for (let g of gocce) {
        g.x += g.vx;
        g.y += g.vy;
        g.vy += gocciaCfg.gravita;
        g.vita -= gocciaCfg.caloVita;
        push();
        translate(g.x, g.y);
        textSize(g.dim);
        noStroke();
        fill(...g.colore, g.vita);
        text(g.ch, 0, 0);
        pop();
    }
    pop();
    gocce = gocce.filter((g) => g.vita > 0);

    textFont(font);
    textSize(dimensioneFont);
    let tempoEsplosione = frameCount - inizioEsplosione;

    for (let i = 0; i < caratteri.length; i++) {
        let l = caratteri[i];
        if (reverse) {
            Object.assign(l, storia[max(0, reverseIndice)][i]);
        } else if (esplosione && tempoEsplosione >= l.delay) {
            l.x += l.vx;
            l.y += l.vy;
            l.vx *= esplosioneCfg.attrito;
            l.vy *= esplosioneCfg.attrito;
            l.rot += l.rotVel;
            l.scala = min(l.scala + l.scalaVel, 2.6);
        } else if (!esplosione && !esplosaFinita) {
            l.vx = (l.vx + (l.baseX - l.x) * ritornoCfg.richiamo) * ritornoCfg.attrito;
            l.vy = (l.vy + (l.baseY - l.y) * ritornoCfg.richiamo) * ritornoCfg.attrito;
            l.x += l.vx;
            l.y += l.vy;
            l.scala += (1 - l.scala) * ritornoCfg.richiamoScala;
            l.rot *= ritornoCfg.attritoRot;
        }

        let col = coloriParole[l.parola];
        push();
        translate(l.x, l.y);
        rotate(l.rot);
        shearX(constrain(l.vx * 0.015, -0.25, 0.25));
        scale(l.scala);
        if (col && !l.separatore) {
            drawingContext.save();
            drawingContext.shadowColor = `rgba(${col[0]}, ${col[1]}, ${col[2]}, 1)`;
            drawingContext.shadowBlur = 36;
            noStroke();
            fill(...col);
            text(l.ch, 0, 0);
            drawingContext.restore();
        }
        noStroke();
        fill(255);
        text(l.ch, 0, 0);
        pop();
    }

    if (esplosione) {
        if (tempoEsplosione < esplosioneCfg.durata) salvaStato();
        else { esplosione = false; esplosaFinita = true; }
    }

    if (reverse) {
        reverseIndice -= ritornoCfg.velReverse;
        if (reverseIndice < 0) {
            reverse = false;
            esplosaFinita = false;
            storia = []; onde = []; gocce = [];
            for (let p = 0; p < coloriParole.length; p++) coloriParole[p] = null;
            caratteri.forEach((l) => Object.assign(l, { x: l.baseX, y: l.baseY, vx: 0, vy: 0, rot: 0, rotVel: 0, scala: 1, scalaVel: 0, delay: 0 }));
        }
    }

    let istruzioni = [
        "CLICCA PER CREARE ONDE",
        "DIGITA E PER FAR ESPLODERE LE PAROLE",
        "DIGITA DI NUOVO E PER RIPRISTINARE"
    ];
    noStroke();
    textFont("Arial");
    textSize(10);
    istruzioni.forEach((txt, i) => {
        fill(i === 0 ? [56, 214, 255, 170] : [255, 170]);
        text(txt, width / 2, 550 + i * 18);
    });
}

function mousePressed() {
    if (esplosione || esplosaFinita || reverse || millis() - ultimoClick < ondaCfg.intervallo) return;
    ultimoClick = millis();
    let col = colori[indiceColore++ % colori.length];
    if (onde.length >= ondaCfg.max) onde.shift();
    onde.push({
        x: mouseX, y: mouseY, r: 5, vita: 255, colore: [...col],
        colpite: Array(caratteri.length).fill(false),
        spinte: caratteri.map(() => random(ondaCfg.spintaMin, ondaCfg.spintaMax))
    });
}

function keyPressed() {
    if ((key === "e" || key === "E") && !reverse) {
        if (esplosione || esplosaFinita) {
            esplosione = false; esplosaFinita = false; reverse = true; reverseIndice = storia.length - 1;
        } else esplodiParole();
    }
}
