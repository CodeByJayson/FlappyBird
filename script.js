// Begonnen:   03.03.2026
// Fertig:     06.03.2026
// Kommentare: 07.03.2026
// KI benutzt: Ja (für Kollisionserkennung, Bug Fixes)

// generelles Canvas-Setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const CANVAS_WIDTH = canvas.width = 600;
const CANVAS_HEIGHT = canvas.height = 900;

// generelle Game-Variablen
let gameSpeed = 0;
let score = 0;
let highscore = localStorage.getItem("flappyHighscore") || 0; // Highscore wird aus localStorage geladen
let gameOver = false;
let showHitboxes = false;

function createSprite(src, x, y, width, height) {
    const img = new Image(); 
    img.src = src; // die Source von const img wird auf die eingegebene Source gesetzt
    return { 
        image: img, x, y, width, height, // Objekt mit Bild, Position und draw-Funktion
        draw(ctx) { // draw() wird aufgerufen; Zeile 252
            ctx.drawImage(this.image, this.x, this.y, this.width, this.height); 
        } 
    }; 
}

// Werte für den Spieler
const playerX = 250;
let playerY = 400;
const playerWidth = 120;
const playerHeight = 120;

// Werte für die Pipes
let pipesX = 500;
let pipesY = 600;
const pipeWidth = 26 * 6;
const pipeHeight = 200;

// setzt zufällige Y-Position der ersten Pipes
function setPipesY() {
    pipesY = Math.random() * (750 - 250) - 600;
}
setPipesY();

// Sprites werden erstellt; mit Hilfe der Function createSprite()
const player = createSprite("playerImage.png", playerX, playerY, playerWidth / 1.2, playerHeight / 1.2);
const pipe1 = createSprite("pipeImage.png", 560, pipesY, pipeWidth, 256*6);
const pipe2 = createSprite("pipeImage.png", 560*2, pipesY, pipeWidth, 256*6);

// Hintergrund wird erstellt
const backgroundLayer1 = new Image();
backgroundLayer1.src = 'groundImage.png';
const backgroundLayer2 = new Image();
backgroundLayer2.src = 'cloudsImage.png';

// Werte für Physik
let jumpPower = -12;
let gravity = 0.91;
let velocityY = 0;
let moving = false;
let keyLocked = false;

// Tasten werden erkannt
window.addEventListener("keydown", e => {
    if (!gameOver) { 
        if (keyLocked) return;
    if (e.code === "ArrowUp" || e.code === "Space") {
        velocityY = jumpPower;
        moving = true;
        keyLocked = true;
        gameSpeed = 4;
        document.getElementById("image").style.display = "none";
        document.getElementById("text").style.display = "none";
        document.getElementById("score").style.display = "flex";
    }
    }
    if (e.code === "KeyH") {
        showHitboxes = !showHitboxes;
    }
    if (gameOver && e.code === "KeyG") resetGame();
});
window.addEventListener("keyup", () => { keyLocked = false; }); // wenn eine Taste losgelassen wird, dann ist keyLocked = false

// Klasse; Vorlage für mehrere Objekte
class Layer {
    constructor(image, x, y, width, height, speedModifier) { // wird aufgerufen, wenn man ein Objekt erstellt
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.x2 = this.width; // zweites Bild daneben
        this.image = image;
        this.speedModifier = speedModifier;
        this.speed = gameSpeed * this.speedModifier;
    }
    update() { // Speed; setzt Bilder wieder zurück; Zeile 240
        this.speed = gameSpeed * this.speedModifier;
        if (this.x <= -this.width) this.x = this.width + this.x2 - this.speed;
        if (this.x2 <= -this.width) this.x2 = this.width + this.x - this.speed;
        this.x -= this.speed;
        this.x2 -= this.speed;
    }
    draw() { // Bilder werden gezeichnet
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
        ctx.drawImage(this.image, this.x2, this.y, this.width, this.height);
    }
}

// Objekte werden mit Hilfe von der Klasse Layer definiert
const layer1 = new Layer(backgroundLayer1, 0, 540, 600, 400, 0.6);
const layer2 = new Layer(backgroundLayer2, 0, -1000, 488, 360, 0.05);
const gameObjects = [layer1, layer2]; // Array mit allen Objekten

// Werte um zu schauen, ob die Pipes "überwunden" wurden
let pipe1Passed = false; 
let pipe2Passed = false;

// bewegt Pipes, setzt sie zurück und zählt Punkte
function drawPipes() {
    if (moving) { // Bewegung der Pipes
        pipe1.x -= gameSpeed; 
        pipe2.x -= gameSpeed;
    }

    if (pipe1.x <= -pipeWidth) { // Rücksetzung der Pipes; Zufälliger Y-Wert
        pipe1.x = pipesX*2;
        pipe1.y = Math.random() * (750 - 250) - 600;
        pipe1Passed = false;
    }
    if (pipe2.x <= -pipeWidth) {
        pipe2.x = pipesX*2;
        pipe2.y = Math.random() * (750 - 250) - 600;
        pipe2Passed = false;
    }

    if (!pipe1Passed && player.x > pipe1.x) { // wenn die Pipes "überwunden" wurden, dann wird der Score erhöht
        score += 1;
        if (score > highscore) { // Highscore-System
            highscore = score;
            localStorage.setItem("flappyHighscore", highscore);
        }
        pipe1Passed = true;
    }
    if (!pipe2Passed && player.x > pipe2.x) {
        score += 1;
        if (score > highscore) {
            highscore = score;
            localStorage.setItem("flappyHighscore", highscore);
        }
        pipe2Passed = true;
    }
}

// generelle Function um die Kollision von etwas zu checken
function rectCollision(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

// Function um die Kollisionen zu checken
function detectOverlaping() {
    // Alle Werte die für die Kollisionserkennung wichtig sind
    const playerBox = { x: player.x, y: player.y + 12, width: player.width, height: player.height - 27 };
    const pipe1Top = { x: pipe1.x, y: pipe1.y, width: pipe1.width, height: pipe1.height/2 - 120 };
    const pipe1Bottom = { x: pipe1.x, y: pipe1.y + 888, width: pipe1.width, height: pipe1.height };
    const pipe2Top = { x: pipe2.x, y: pipe2.y, width: pipe2.width, height: pipe2.height/2 - 120 };
    const pipe2Bottom = { x: pipe2.x, y: pipe2.y + 888, width: pipe2.width, height: pipe2.height };
    const ground = { x: 0, y: layer1.y + 275, width: layer1.width, height: layer1.height };

    // Kollision wird mit der Function gecheckt
    if (
        rectCollision(playerBox, pipe1Top) ||
        rectCollision(playerBox, pipe1Bottom) ||
        rectCollision(playerBox, pipe2Top) ||
        rectCollision(playerBox, pipe2Bottom) || 
        rectCollision(playerBox, ground)
    ) gameOverFunction();
}

// Spiel vorbei
function gameOverFunction() {
    moving = false;
    gameOver = true;
    gameSpeed = 0;
    document.getElementById("gameOverText").style.display = "flex"; 
    document.getElementById("text2").style.display = "flex"; 
    document.getElementById("score").style.display = "none";

    document.getElementById("scoreGameOver1").style.display = "flex"; 
    document.getElementById("scoreGameOver").style.display = "flex"; 
    document.getElementById("scoreGameOver").innerHTML = score; 
    document.getElementById("Highscore1").style.display = "flex"; 
    document.getElementById("Highscore").style.display = "flex"; 
    document.getElementById("Highscore").innerHTML = highscore;
}

// Rücksetzung des Spiels
function resetGame() {
    document.getElementById("image").style.display = "flex";
    document.getElementById("text").style.display = "flex";
    document.getElementById("gameOverText").style.display = "none";
    document.getElementById("text2").style.display = "none";
    document.getElementById("score").style.display = "none";

    document.getElementById("scoreGameOver1").style.display = "none"; 
    document.getElementById("Highscore1").style.display = "none"; 

    gameSpeed = 0;   
    score = 0;
    gameOver = false;
    moving = false;
    velocityY = 0;
    player.y = playerY;

    pipe1.x = 560;
    pipe2.x = 560*2;
    pipe1.y = Math.random() * (750 - 250) - 600;
    pipe2.y = Math.random() * (750 - 250) - 600;
    pipe1Passed = false;
    pipe2Passed = false;

    layer1.x = 0; layer1.x2 = layer1.width;
    layer2.x = 0; layer2.x2 = layer2.width;
}

// Zeichen-Function
function draw() {
    // generelles Zeug
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.imageSmoothingEnabled = false;

    // für alle GameObjects werden die beiden Functionen ablaufen mit deren Werten
    gameObjects.forEach(obj => { obj.draw(); obj.update(); });

    // Fallen-Physik
    if (moving) {
        velocityY += gravity;
        player.y += velocityY;
    }

    // Kollisionen werden gecheckt 
    detectOverlaping();

    // Spieler wird gezeichnet; Zeile 24
    player.draw(ctx);

    // Pipes werden gezeichnet
    drawPipes();
    pipe1.draw(ctx); 
    pipe2.draw(ctx);

    document.getElementById("score").innerHTML = score;

    // um die Hitboxes anzuzeigen
    if(showHitboxes){
        ctx.lineWidth = 3;
        ctx.strokeStyle = "red";
        ctx.strokeRect(player.x, player.y + 12, player.width, player.height - 27);

        ctx.strokeStyle = "blue";
        ctx.strokeRect(pipe1.x, pipe1.y, pipe1.width, pipe1.height/2 - 120);
        ctx.strokeRect(pipe1.x, pipe1.y + 888, pipe1.width, pipe1.height);
        ctx.strokeRect(pipe2.x, pipe2.y, pipe2.width, pipe2.height/2 - 120);
        ctx.strokeRect(pipe2.x, pipe2.y + 888, pipe2.width, pipe2.height);

        ctx.strokeStyle = "yellow";
        ctx.strokeRect(layer1.x, layer1.y + 275, layer1.width, layer1.height);
        ctx.strokeRect(layer1.x + layer1.width, layer1.y + 275, layer1.width, layer1.height);
    }

    // die Function wird einfach immer wieder wiederholt
    requestAnimationFrame(draw);
}
draw();