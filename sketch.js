let bgImage; // 儲存背景圖片 bg/3.png
let bgOffsetX = 0; // 記錄背景水平捲動偏移量（負值代表背景往左移動）

// 角色一相關變數
let characterSprite; // 儲存角色一的站立精靈圖
let walkSprite; // 儲存角色一的走路精靈圖
let magicSprite; // 儲存角色一的施法精靈圖
let magicEffectSprite; // 儲存角色一的魔法特效精靈圖
let characterX; // 儲存角色一目前的水平中心位置
let isWalking = false; // 記錄角色一是否已切換為走路動畫
let facingDirection = 1; // 記錄角色一朝向（1 為右，-1 為左）
let isCasting = false; // 記錄角色一是否正在播放施法動畫
let magicStartFrame = 0; // 記錄施法動畫開始時的畫面計數
let magicDirection = 1; // 記錄施法時鎖定的方向
let spaceIsDown = false; // 記錄空白鍵是否已按住以避免重複觸發
let activeEffects = []; // 儲存目前畫面上飛行中的魔法特效

// 角色二相關變數
let char2StopSprite; // 儲存角色二的站立精靈圖 2/stop/stop.png
let char2ActionSprite; // 儲存角色二的互動精靈圖 2/action/action.png

// 數學加法選擇題相關變數
let isQuizVisible = false; // 是否正在顯示測驗方框
let quizQuestion = ""; // 題目文字
let quizOptions = []; // 四個選項數值
let quizAnswer = 0; // 正確答案
let selectedOption = null; // 學習者點擊的選項
let quizFeedback = ""; // 作答回饋文字
let optionButtons = []; // 儲存四個選項按鈕的座標與尺寸

// 作答回饋特效相關變數（煙火 / 閃電）
let feedbackEffectType = null; // "fireworks" | "lightning" | null
let feedbackEffectEndTime = 0; // 特效結束的時間點（毫秒）
let fireworkParticles = []; // 儲存煙火粒子
let lightningBolts = []; // 儲存閃電折線資料

// 角色一影格常數
const frameCountInSprite = 10;
const frameWidth = 139.5; // 1395 / 10
const frameHeight = 196;
const walkFrameCount = 9;
const walkFrameWidth = 1246 / walkFrameCount;
const walkFrameHeight = 198;
const magicFrameCount = 4;
const magicFrameWidth = 1039 / magicFrameCount;
const magicFrameHeight = 146;
const effectFrameCount = 5;
const effectFrameWidth = 740 / effectFrameCount;
const effectFrameHeight = 19;

// 角色二影格常數
const char2StopFrameCount = 8; // 2/stop/stop.png 共 8 張圖片
const char2StopFrameWidth = 699 / char2StopFrameCount; // 全寬 699
const char2StopFrameHeight = 190; // 高 190
const char2ActionFrameCount = 12; // 2/action/action.png 共 12 張圖片
const char2ActionFrameWidth = 1627 / char2ActionFrameCount; // 全寬 1627
const char2ActionFrameHeight = 171; // 高 171

const framesPerStep = 8; // 設定動畫每隔幾個畫面更新一格

function preload() {
  bgImage = loadImage("bg/3.png");
  // 載入角色一圖片
  characterSprite = loadImage("1/stop/stop.png");
  walkSprite = loadImage("1/walk/walk.png");
  magicSprite = loadImage("1/magic/magic.png");
  magicEffectSprite = loadImage("1/magic_effect/magic_effect.png");
  // 載入角色二圖片
  char2StopSprite = loadImage("2/stop/stop.png");
  char2ActionSprite = loadImage("2/action/action.png");
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  characterX = (width * 2) / 3;
  frameRate(60);
}

// 產生一題隨機數學加法選擇題
function generateMathQuiz() {
  const num1 = floor(random(1, 50));
  const num2 = floor(random(1, 50));
  quizAnswer = num1 + num2;
  quizQuestion = `${num1} + ${num2} = ?`;

  const optionsSet = new Set([quizAnswer]);
  while (optionsSet.size < 4) {
    const offset = floor(random(-10, 11));
    const wrongAns = quizAnswer + offset;
    if (wrongAns > 0 && wrongAns !== quizAnswer) {
      optionsSet.add(wrongAns);
    }
  }
  quizOptions = shuffle(Array.from(optionsSet));
  selectedOption = null;
  quizFeedback = "";
}

// 產生一組煙火爆炸粒子
function spawnFireworkBurst(x, y) {
  const palette = [
    [255, 89, 94],
    [255, 202, 58],
    [138, 201, 38],
    [25, 130, 196],
    [181, 101, 255],
    [255, 146, 76]
  ];
  const baseColor = random(palette);
  const count = 45;
  for (let i = 0; i < count; i++) {
    const angle = random(TWO_PI);
    const speed = random(2, 8);
    fireworkParticles.push({
      x: x,
      y: y,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      r: baseColor[0],
      g: baseColor[1],
      b: baseColor[2],
      alpha: 255,
      size: random(4, 8)
    });
  }
}

// 產生單條含分支的隨機閃電折線
function createLightningBolt(startX, startY, endY, segments, spread) {
  const points = [{ x: startX, y: startY }];
  let currX = startX;
  let currY = startY;
  const stepY = (endY - startY) / segments;
  const branches = [];

  for (let i = 1; i <= segments; i++) {
    currX += random(-spread, spread);
    currY += stepY;
    points.push({ x: currX, y: currY });

    // 隨機產生分支閃電
    if (random() < 0.4 && i < segments - 1) {
      const branchPts = [{ x: currX, y: currY }];
      let bx = currX;
      let by = currY;
      const dir = random() < 0.5 ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        bx += dir * random(15, 45);
        by += random(20, 50);
        branchPts.push({ x: bx, y: by });
      }
      branches.push(branchPts);
    }
  }
  return { points, branches };
}

// 更新並繪製三秒的煙火或大量閃電特效
function drawFeedbackEffects() {
  if (!feedbackEffectType) return;

  const now = millis();
  if (now >= feedbackEffectEndTime) {
    feedbackEffectType = null;
    fireworkParticles = [];
    lightningBolts = [];
    return;
  }

  push();
  if (feedbackEffectType === "fireworks") {
    // 每隔 15 幀在畫布上半部隨機引爆新的煙火
    if (frameCount % 15 === 0) {
      spawnFireworkBurst(random(width * 0.12, width * 0.88), random(height * 0.1, height * 0.65));
    }

    noStroke();
    for (let i = fireworkParticles.length - 1; i >= 0; i--) {
      const p = fireworkParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + 0.12;
      p.alpha -= 5;

      if (p.alpha <= 0) {
        fireworkParticles.splice(i, 1);
        continue;
      }

      fill(p.r, p.g, p.b, p.alpha * 0.4);
      circle(p.x, p.y, p.size * 2.2);
      fill(255, 255, 255, p.alpha);
      circle(p.x, p.y, p.size * 0.8);
    }
  } else if (feedbackEffectType === "lightning") {
    // 每秒 20 次高明暗對比閃爍（週期 50ms：亮 25ms、暗 25ms）
    rectMode(CORNER);
    noStroke();
    const isBrightFlash = floor(now / 25) % 2 === 0;
    if (isBrightFlash) {
      fill(245, 250, 255, 200); // 極亮白藍閃光
    } else {
      fill(5, 8, 22, 195); // 深黑暗幕，強化明暗對比
    }
    rect(0, 0, width, height);

    // 每 3 幀在全畫面隨機生成大量閃電（7 ~ 12 道，不特別瞄準角色 1）
    if (frameCount % 3 === 0 || lightningBolts.length === 0) {
      lightningBolts = [];
      const boltCount = floor(random(7, 13));
      for (let i = 0; i < boltCount; i++) {
        const startX = random(width * 0.05, width * 0.95);
        const endY = random(height * 0.55, height);
        lightningBolts.push(createLightningBolt(startX, 0, endY, 12, 40));
      }
    }

    // 繪製所有閃電折線
    noFill();
    for (const bolt of lightningBolts) {
      // 外層藍紫色電光
      stroke(100, 185, 255, 210);
      strokeWeight(8);
      beginShape();
      for (const pt of bolt.points) vertex(pt.x, pt.y);
      endShape();

      // 內層亮白閃電核心
      stroke(255, 255, 255, 255);
      strokeWeight(3);
      beginShape();
      for (const pt of bolt.points) vertex(pt.x, pt.y);
      endShape();

      // 繪製分支
      for (const branch of bolt.branches) {
        stroke(130, 205, 255, 175);
        strokeWeight(3.5);
        beginShape();
        for (const pt of branch) vertex(pt.x, pt.y);
        endShape();

        stroke(255, 255, 255, 235);
        strokeWeight(1.5);
        beginShape();
        for (const pt of branch) vertex(pt.x, pt.y);
        endShape();
      }
    }
  }
  pop();
}

// 繪製畫布上方中央的黃色測驗方框與四個選項按鈕
function drawQuizBox() {
  const boxW = width / 3; // 寬為整個畫布寬的 1/3
  const boxH = height / 2; // 高為整個畫布高的 1/2
  const boxX = (width - boxW) / 2; // 方框中間對準畫布中間
  const boxY = 16; // 方框上方靠近畫布上方

  push();
  rectMode(CORNER);
  // 透明度為 90 的黃色方框
  fill(255, 255, 0, 90);
  stroke(180, 140, 0, 180);
  strokeWeight(2);
  rect(boxX, boxY, boxW, boxH, 16);

  // 顯示題目文字
  noStroke();
  fill(30);
  textAlign(CENTER, CENTER);
  textSize(constrain(boxW * 0.09, 18, 36));
  text(quizQuestion, boxX + boxW / 2, boxY + boxH * 0.2);

  // 繪製四個選項按鈕（2x2 排列）
  optionButtons = [];
  const paddingX = boxW * 0.08;
  const gapX = boxW * 0.06;
  const gapY = boxH * 0.06;
  const btnW = (boxW - paddingX * 2 - gapX) / 2;
  const btnH = boxH * 0.2;
  const startY = boxY + boxH * 0.36;

  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = floor(i / 2);
    const btnX = boxX + paddingX + col * (btnW + gapX);
    const btnY = startY + row * (btnH + gapY);
    const optVal = quizOptions[i];

    optionButtons.push({ x: btnX, y: btnY, w: btnW, h: btnH, value: optVal });

    const isHover = mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + btnH;
    if (selectedOption !== null) {
      if (optVal === quizAnswer) {
        fill(144, 238, 144, 230); // 正確答案顯示淺綠色
      } else if (optVal === selectedOption) {
        fill(255, 160, 160, 230); // 選錯顯示淺紅色
      } else {
        fill(255, 255, 255, 200);
      }
    } else {
      fill(isHover ? color(255, 245, 180, 240) : color(255, 255, 255, 220));
    }

    stroke(100);
    strokeWeight(1.5);
    rect(btnX, btnY, btnW, btnH, 10);

    noStroke();
    fill(20);
    textSize(constrain(boxW * 0.075, 16, 28));
    text(optVal, btnX + btnW / 2, btnY + btnH / 2);
  }

  // 顯示作答結果回饋
  if (quizFeedback !== "") {
    noStroke();
    fill(selectedOption === quizAnswer ? color(0, 120, 0) : color(180, 0, 0));
    textSize(constrain(boxW * 0.06, 14, 24));
    text(quizFeedback, boxX + boxW / 2, boxY + boxH * 0.9);
  }
  pop();
}

function draw() {
  background("#87CEEB");

  const bgAspect = bgImage && bgImage.height > 0 ? bgImage.width / bgImage.height : 1;
  const singleBgWidth = max(width, height * bgAspect);
  const singleBgHeight = height;

  const minBgOffset = width - singleBgWidth * 2;
  const maxBgOffset = singleBgWidth;
  const anchorX = (width * 2) / 3;

  // 支援方向鍵以及 A（65）往左、D（68）往右
  const movingRight = keyIsDown(RIGHT_ARROW) || keyIsDown(68);
  const movingLeft = keyIsDown(LEFT_ARROW) || keyIsDown(65);
  isWalking = movingRight || movingLeft;
  const movementStep = constrain(width * 0.004, 2, 8);

  const characterScale = (height / 3) / frameHeight;
  const characterWidth = frameWidth * characterScale;
  const characterHeight = height / 3;

  if (movingRight) {
    isWalking = true;
    facingDirection = 1;
    if (characterX < anchorX) {
      characterX = min(anchorX, characterX + movementStep);
    } else if (bgOffsetX > minBgOffset) {
      bgOffsetX = max(minBgOffset, bgOffsetX - movementStep);
    } else {
      characterX += movementStep;
    }
  } else if (movingLeft) {
    isWalking = true;
    facingDirection = -1;
    if (characterX > anchorX) {
      characterX = max(anchorX, characterX - movementStep);
    } else if (bgOffsetX < maxBgOffset) {
      bgOffsetX = min(maxBgOffset, bgOffsetX + movementStep);
    } else {
      characterX -= movementStep;
    }
  }

  characterX = constrain(characterX, characterWidth / 2, width - characterWidth / 2);

  // 繪製三張左右串接的背景圖片
  if (bgImage) {
    push();
    imageMode(CORNER);
    for (let i = -1; i <= 1; i++) {
      const drawX = bgOffsetX + i * singleBgWidth;
      image(bgImage, drawX, 0, singleBgWidth, singleBgHeight);
    }
    pop();
  }

  // === 繪製角色二（位於最左邊背景圖的中間） ===
  const char2X = bgOffsetX - singleBgWidth / 2;
  const char2Scale = (height / 3) / char2StopFrameHeight;
  const char2BaseWidth = char2StopFrameWidth * char2Scale;

  const triggerDistance = (characterWidth + char2BaseWidth) * 1.2;
  const isNearChar2 = abs(characterX - char2X) < triggerDistance;

  // 控制測驗方框顯示與出題時機
  if (isNearChar2 && !isQuizVisible) {
    isQuizVisible = true;
    generateMathQuiz();
  } else if (!isNearChar2 && isQuizVisible) {
    isQuizVisible = false;
    optionButtons = [];
  }

  // 角色一在角色二左邊時水平翻轉
  const char2FacingDirection = characterX < char2X ? -1 : 1;

  const char2ActiveSprite = isNearChar2 ? char2ActionSprite : char2StopSprite;
  const char2ActiveFrameCount = isNearChar2 ? char2ActionFrameCount : char2StopFrameCount;
  const char2ActiveFrameWidth = isNearChar2 ? char2ActionFrameWidth : char2StopFrameWidth;
  const char2ActiveFrameHeight = isNearChar2 ? char2ActionFrameHeight : char2StopFrameHeight;

  const char2FrameIndex = floor(frameCount / framesPerStep) % char2ActiveFrameCount;
  const char2SourceX = char2FrameIndex * char2ActiveFrameWidth;
  const char2DrawWidth = char2ActiveFrameWidth * char2Scale;
  const char2DrawHeight = char2ActiveFrameHeight * char2Scale;
  const char2Y = height - char2DrawHeight / 2;

  push();
  translate(char2X, char2Y);
  scale(char2FacingDirection, 1);
  image(
    char2ActiveSprite,
    0,
    0,
    char2DrawWidth,
    char2DrawHeight,
    char2SourceX,
    0,
    char2ActiveFrameWidth,
    char2ActiveFrameHeight
  );
  pop();

  // === 繪製角色一 ===
  if (isCasting && frameCount - magicStartFrame >= magicFrameCount * framesPerStep) {
    isCasting = false;
    activeEffects.push({
      x: characterX + magicDirection * characterWidth / 2,
      y: height - characterHeight * 0.58,
      direction: magicDirection
    });
  }

  const activeSprite = isCasting ? magicSprite : isWalking ? walkSprite : characterSprite;
  const activeFrameCount = isCasting ? magicFrameCount : isWalking ? walkFrameCount : frameCountInSprite;
  const activeFrameWidth = isCasting ? magicFrameWidth : isWalking ? walkFrameWidth : frameWidth;
  const activeFrameHeight = isCasting ? magicFrameHeight : isWalking ? walkFrameHeight : frameHeight;
  const elapsedMagicFrames = frameCount - magicStartFrame;
  const frameIndex = isCasting
    ? floor(elapsedMagicFrames / framesPerStep)
    : floor(frameCount / framesPerStep) % activeFrameCount;
  const sourceX = frameIndex * activeFrameWidth;
  const activeWidth = activeFrameWidth * characterScale;
  const activeHeight = activeFrameHeight * characterScale;
  const characterY = height - activeHeight / 2;

  push();
  translate(characterX, characterY);
  scale(isCasting ? magicDirection : facingDirection, 1);
  image(activeSprite, 0, 0, activeWidth, activeHeight, sourceX, 0, activeFrameWidth, activeFrameHeight);
  pop();

  // === 繪製魔法特效 ===
  const effectScale = characterScale;
  const effectWidth = effectFrameWidth * effectScale;
  const effectHeight = effectFrameHeight * effectScale;
  const effectSpeed = max(6, width * 0.008);
  for (let effectIndex = activeEffects.length - 1; effectIndex >= 0; effectIndex--) {
    const effect = activeEffects[effectIndex];
    effect.x += effect.direction * effectSpeed;
    if (effect.x > width || effect.x < 0) {
      activeEffects.splice(effectIndex, 1);
      continue;
    }
    const effectFrameIndex = floor(frameCount / framesPerStep) % effectFrameCount;
    push();
    translate(effect.x, effect.y);
    scale(effect.direction, 1);
    image(
      magicEffectSprite,
      0,
      0,
      effectWidth,
      effectHeight,
      effectFrameIndex * effectFrameWidth,
      0,
      effectFrameWidth,
      effectFrameHeight
    );
    pop();
  }

  // === 繪製數學測驗方框 ===
  if (isQuizVisible) {
    drawQuizBox();
  }

  // === 繪製答對煙火 / 答錯閃電特效 ===
  drawFeedbackEffects();
}

function mousePressed() {
  if (!isQuizVisible || selectedOption !== null) return;

  for (const btn of optionButtons) {
    if (mouseX >= btn.x && mouseX <= btn.x + btn.w && mouseY >= btn.y && mouseY <= btn.y + btn.h) {
      selectedOption = btn.value;
      if (btn.value === quizAnswer) {
        quizFeedback = "答對了！";
        feedbackEffectType = "fireworks";
        feedbackEffectEndTime = millis() + 3000;
        fireworkParticles = [];
        spawnFireworkBurst(width * 0.25, height * 0.3);
        spawnFireworkBurst(width * 0.5, height * 0.22);
        spawnFireworkBurst(width * 0.75, height * 0.3);
      } else {
        quizFeedback = `答錯了，正確答案是 ${quizAnswer}`;
        feedbackEffectType = "lightning";
        feedbackEffectEndTime = millis() + 3000;
        lightningBolts = [];
      }
      break;
    }
  }
}

function keyPressed() {
  if (keyCode === RIGHT_ARROW || keyCode === 68) {
    isWalking = true;
    facingDirection = 1;
    return false;
  }
  if (keyCode === LEFT_ARROW || keyCode === 65) {
    isWalking = true;
    facingDirection = -1;
    return false;
  }
  if (keyCode === 32) {
    if (!spaceIsDown && !isCasting) {
      isCasting = true;
      magicStartFrame = frameCount;
      magicDirection = facingDirection;
    }
    spaceIsDown = true;
    return false;
  }
}

function keyReleased() {
  if (keyCode === 32) {
    spaceIsDown = false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  characterX = constrain(characterX, 1, width - 1);
}