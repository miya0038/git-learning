// ===================================
// ベンチスクロール用の変数
// ===================================

// 味方ベンチのスクロール量
let myBenchScrollY = 0;

// 相手ベンチのスクロール量
let enemyBenchScrollY = 0;

// 選手同士の間隔
const benchScrollSpeed = 55;

// ベンチの一番上の位置
const benchTopY = 45;

// ベンチに表示できる人数
const benchVisiblePlayers = 100;


// ===================================
// 味方控え選手の表示位置を上に移動
// ===================================

function scrollBenchUp() {

  myBenchScrollY += benchScrollSpeed;

  updateBench();

  saveCurrentCourtState();
  scheduleBoardSync();
}


// ===================================
// 味方控え選手の表示位置を下に移動
// ===================================

function scrollBenchDown() {

  myBenchScrollY -= benchScrollSpeed;

  updateBench();

  saveCurrentCourtState();
  scheduleBoardSync();
}


// ===================================
// ベンチの選手表示を更新
// ===================================

function updateBench() {

  updateBenchScroll();

  courtLayer.draw();
}


// ===================================
// ベンチ選手の位置と表示状態を更新
// ===================================

function updateBenchScroll() {

  // ===================================
  // ベンチの表示範囲
  // ===================================

  const benchTop = 0;
  const benchHeight = 950;
  const playerRadius = 15;

  // コマ全体がベンチ内に収まる範囲
  const minY = benchTop + playerRadius;
  const maxY = benchTop + benchHeight - playerRadius;

  // ===================================
  // スクロール量の上限を計算
  // ===================================

  const baseY = 80;

  const maxMyScroll = Math.max(
    0,
    baseY +
    (myBenchPlayers.length - 1) * benchScrollSpeed -
    maxY
  );

  const maxEnemyScroll = Math.max(
    0,
    baseY +
    (enemyBenchPlayers.length - 1) * benchScrollSpeed -
    maxY
  );

  // スクロール量が範囲外にならないようにする
  myBenchScrollY = Math.max(
    -maxMyScroll,
    Math.min(0, myBenchScrollY)
  );

  enemyBenchScrollY = Math.max(
    -maxEnemyScroll,
    Math.min(0, enemyBenchScrollY)
  );


  // ===================================
  // 味方ベンチ
  // ===================================

  myBenchPlayers.forEach((player, index) => {

    const y =
      baseY +
      index * benchScrollSpeed +
      myBenchScrollY;

    // ベンチ用レイヤーへ移動する
    if (player.getLayer() !== benchLayer) {
      player.moveTo(benchLayer);
    }

    // ベンチ内の位置へ配置する
    player.position({
      x: 235,
      y: y
    });

    // 表示範囲内かどうかを設定する
    player.visible(y >= minY && y <= maxY);

  });


  // ===================================
  // 相手ベンチ
  // ===================================

  enemyBenchPlayers.forEach((player, index) => {

    const y =
      baseY +
      index * benchScrollSpeed +
      enemyBenchScrollY;

    // ベンチ用レイヤーへ移動する
    if (player.getLayer() !== benchLayer) {
      player.moveTo(benchLayer);
    }

    // ベンチ内の位置へ配置する
    player.position({
      x: 1935,
      y: y
    });

    // 表示範囲内かどうかを設定する
    player.visible(y >= minY && y <= maxY);

  });


  // ===================================
  // 再描画
  // ===================================

  courtLayer.batchDraw();
  benchLayer.batchDraw();

}


// ========================================
// ベンチのスクロール処理
// 左右のベンチをそれぞれ独立してスクロール
// ========================================

stage.on("wheel", function (e) {

  // マウスの現在位置を取得
  const pointer = getBoardPointerPosition();

  // 座標が取得できなかった場合は終了
  if (!pointer) {
    return;
  }


  // ========================================
  // 左側の味方ベンチ
  // ========================================

  if (pointer.x >= 200 && pointer.x <= 270) {

    if (myBenchPlayers.length > 15) {

      if (e.evt.deltaY > 0) {
        myBenchScrollY -= benchScrollSpeed;
      } else {
        myBenchScrollY += benchScrollSpeed;
      }

      updateBenchScroll();

      saveCurrentCourtState();
      scheduleBoardSync();

      e.evt.preventDefault();
    }

  }


  // ========================================
  // 右側の相手ベンチ
  // ========================================

  if (pointer.x >= 1900 && pointer.x <= 1970) {

    if (enemyBenchPlayers.length > 15) {

      if (e.evt.deltaY > 0) {
        enemyBenchScrollY -= benchScrollSpeed;
      } else {
        enemyBenchScrollY += benchScrollSpeed;
      }

      updateBenchScroll();

      saveCurrentCourtState();
      scheduleBoardSync();

      e.evt.preventDefault();
    }

  }

});