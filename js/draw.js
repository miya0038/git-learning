
// ===================================
// 作戦線・矢印描画機能
// マウス・タッチ操作に対応
// ===================================

let isDrawing = false;
let eraseDrawing = false;

let eraserLine = null;

// 現在描画している線・矢印
let line = null;
let arrow = null;

// 矢印描画モード
let arrowMode = false;

// ===================================
// 作戦盤内部の座標を取得
// ===================================

function getDrawPosition() {
  return drawLayer.getRelativePointerPosition();
}

// ===================================
// 描画した線・矢印を消しゴムで削除
// ===================================

function addEraseEvent(shape) {
  shape.on("click tap", () => {
    if (!eraseMode) return;

    shape.destroy();

    lines = lines.filter(item => item !== shape);

    drawLayer.batchDraw();
  });
}

// ===================================
// 描画開始
// ===================================

stage.on("pointerdown", () => {

  const pos = getDrawPosition();

  if (!pos) return;

  // 消しゴムモード
  if (eraseMode) {

    eraseDrawing = true;

    eraserLine = new Konva.Line({
      points: [pos.x, pos.y],
      stroke: "black",
      strokeWidth: 25,
      lineCap: "round",
      lineJoin: "round",
      globalCompositeOperation: "destination-out",
      listening: false
    });

    drawLayer.add(eraserLine);
    drawLayer.batchDraw();

    return;
  }

  // 通常の線・矢印モードでなければ終了
  if (!drawMode && !arrowMode) return;

  isDrawing = true;

  // 矢印描画モード
  if (arrowMode) {

    arrow = new Konva.Arrow({
      points: [pos.x, pos.y, pos.x, pos.y],
      stroke: "red",
      fill: "red",
      strokeWidth: 4,
      pointerLength: 15,
      pointerWidth: 15,
      lineCap: "round",
      lineJoin: "round",
      listening: true
    });

    addEraseEvent(arrow);

    drawLayer.add(arrow);
    lines.push(arrow);

    drawLayer.batchDraw();

    return;
  }

  // 通常の線描画モード
  if (drawMode) {

    line = new Konva.Line({
      points: [pos.x, pos.y],
      stroke: "red",
      strokeWidth: 4,
      lineCap: "round",
      lineJoin: "round",
      listening: true
    });

    addEraseEvent(line);

    drawLayer.add(line);
    lines.push(line);

    drawLayer.batchDraw();
  }
});

// ===================================
// 描画中
// ===================================

stage.on("pointermove", () => {

  const pos = getDrawPosition();

  if (!pos) return;

  // 消しゴムで描画中
  if (eraseMode && eraseDrawing && eraserLine) {

    const points = eraserLine.points().concat([
      pos.x,
      pos.y
    ]);

    eraserLine.points(points);

    drawLayer.batchDraw();

    return;
  }

  // 矢印を描画中
  if (arrowMode && isDrawing && arrow) {

    const start = arrow.points();

    arrow.points([
      start[0],
      start[1],
      pos.x,
      pos.y
    ]);

    drawLayer.batchDraw();

    return;
  }

  // 通常の線を描画中
  if (drawMode && isDrawing && line) {

    const points = line.points().concat([
      pos.x,
      pos.y
    ]);

    line.points(points);

    drawLayer.batchDraw();
  }
});

// ===================================
// 描画終了
// ===================================

stage.on("pointerup pointercancel", () => {

  isDrawing = false;
  eraseDrawing = false;

  line = null;
  arrow = null;
  eraserLine = null;

});

// ===================================
// ON・OFFのボタン表示を更新
// ===================================

function updateDrawButtons() {

  // 各ボタンを取得
  const drawButton = document.getElementById("drawModeButton");
  const arrowButton = document.getElementById("arrowModeButton");
  const eraseButton = document.getElementById("eraseModeButton");

  // 線描画ボタン
  if (drawButton) {
    drawButton.classList.toggle("mode-active", drawMode);
  }

  // 矢印描画ボタン
  if (arrowButton) {
    arrowButton.classList.toggle("mode-active", arrowMode);
  }

  // 消しゴムボタン
  if (eraseButton) {
    eraseButton.classList.toggle("mode-active", eraseMode);
  }
}


// ===================================
// 線描画モードのON/OFF
// ===================================

function toggleDrawMode() {

  drawMode = !drawMode;

  if (drawMode) {
    arrowMode = false;
    eraseMode = false;
  }

  updateDrawButtons();
}


// ===================================
// 矢印描画モードのON/OFF
// ===================================

function toggleArrowMode() {

  arrowMode = !arrowMode;

  if (arrowMode) {
    drawMode = false;
    eraseMode = false;
  }

  updateDrawButtons();
}


// ===================================
// 最後に描いた線・矢印を削除
// ===================================

function eraseLine() {

  const lastLine = lines.pop();

  if (lastLine) {
    lastLine.destroy();
    drawLayer.batchDraw();
  }
}


// ===================================
// すべての作戦線・矢印を削除
// ===================================

function clearLines() {

  lines.forEach(item => {
    item.destroy();
  });

  lines = [];

  drawLayer.batchDraw();
}


// ===================================
// 消しゴムモードのON/OFF
// ===================================

function toggleEraseMode() {

  eraseMode = !eraseMode;

  if (eraseMode) {
    drawMode = false;
    arrowMode = false;
  }

  updateDrawButtons();
}