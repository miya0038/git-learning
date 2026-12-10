// ===================================
// コート描画に関する変数
// ===================================

// 現在表示しているコートを入れる変数
let court;

// コートの大きさを変更するためのTransformer
let courtTransformer;

// コート編集モードがONかOFFかを管理する変数
let courtEditMode = false;

// ===================================
// コート画像の読み込み
// ===================================

// 全面コート画像
const fullCourtImage = new Image();

// 半面コート画像
const halfCourtImage = new Image();

// 全面コート画像の読み込み完了時
fullCourtImage.onload = () => {
  console.log("全面コート画像の読み込み成功");
  console.log(
    "画像サイズ:",
    fullCourtImage.naturalWidth,
    fullCourtImage.naturalHeight
  );
  console.log("現在のコート:", currentCourt);
  console.log("全面画像の読み込み状態:", fullCourtImage.complete);
  console.log(
    "全面画像のサイズ:",
    fullCourtImage.naturalWidth,
    fullCourtImage.naturalHeight
  );

  if (currentCourt === "full") {
    drawCourt();
  }
};

// 全面コート画像の読み込み失敗時
fullCourtImage.onerror = () => {
  console.error("全面コート画像の読み込み失敗");
};

// 半面コート画像の読み込み完了時
halfCourtImage.onload = () => {
  console.log("半面コート画像の読み込み成功");

  if (currentCourt === "half") {
    drawCourt();
  }
};

// 半面コート画像の読み込み失敗時
halfCourtImage.onerror = () => {
  console.error("半面コート画像の読み込み失敗");
};



// 画像ファイルを読み込む
fullCourtImage.src = "./images/basketball-court.svg";
halfCourtImage.src = "./images/half-court.svg";




// ===================================
// コート描画
// ===================================

function drawCourt() {

  // drawCourt関数が実行されたことを確認
  console.log("drawCourtが実行されました");
  courtLayer.removeChildren();

  // 現在選択されているコート画像を取得
  const courtImage =
    currentCourt === "full"
      ? fullCourtImage
      : halfCourtImage;

  // 画像のサイズを確認
  console.log(
    "画像の元サイズ:",
    courtImage.naturalWidth,
    courtImage.naturalHeight
  );

  console.log(
    "作戦盤の基準サイズ:",
    stageWidth,
    stageHeight
  );

  // ===================================
  // コートレイヤーを初期化
  // ===================================

  // ベンチ選手そのものは削除せず、
  // 一度レイヤーから外すだけにする
  courtLayer.removeChildren();

  // コート画像の元サイズ
  const imageWidth = courtImage.naturalWidth;
  const imageHeight = courtImage.naturalHeight;

  // 作戦盤のサイズ
  const boardWidth = stageWidth;
  const boardHeight = stageHeight;

  // 基本倍率
  const baseScale = Math.min(
    boardWidth / imageWidth,
    boardHeight / imageHeight
  );

  // 拡大倍率
  const zoomRatio = 3.7;

  // 最終倍率
  const imageScale = baseScale * zoomRatio;

  // 表示サイズ
  const displayWidth = imageWidth * imageScale;
  const displayHeight = imageHeight * imageScale;


  // ===================================
  // フルコートとハーフコートの位置補正
  // ===================================

  // ===================================
  // コートごとの位置調整
  // ===================================

  let courtOffsetX = 0;
  let courtOffsetY = 0;

  if (currentCourt === "full") {

    // フルコート
    courtOffsetX = 0;
    courtOffsetY = -760;

  } else if (currentCourt === "half") {

    // ハーフコート
    courtOffsetX = -20 * imageScale;
    courtOffsetY = 250
  }

  console.log("画像の表示倍率:", imageScale);
  console.log("画像の表示幅:", displayWidth);
  console.log("画像の表示高さ:", displayHeight);
  console.log("画像の配置位置:", courtOffsetX, courtOffsetY);

  // コート画像を配置
  court = new Konva.Image({
    image: courtImage,
    x: (boardWidth - displayWidth) / 2 + courtOffsetX,
    y: (boardHeight - displayHeight) / 2 + courtOffsetY,
    width: displayWidth,
    height: displayHeight,
    listening: false
  });

  courtLayer.add(court);


  // ===================================
  // 古い選手の配列を空にする
  // ===================================

  // 新しい選手を作る前にplayersを空にする
  players = [];


  // ===================================
  // ベンチを作成
  // ===================================

  // 左ベンチ
  courtLayer.add(new Konva.Rect({

    x: 200,
    y: 50,
    width: 70,
    height: 850,
    fill: "#eeeeee",
    stroke: "black"

  }));


  // 右ベンチ
  courtLayer.add(new Konva.Rect({

    x: 1900,
    y: 50,
    width: 70,
    height: 850,
    fill: "#eeeeee",
    stroke: "black"

  }));


  // ===================================
  // 選手を初期配置
  // ===================================
  drawPlayers();

  // ===================================
  // コートごとの保存位置を取得
  // ===================================

  let savedPositions;

  if (currentCourt === "full") {

    savedPositions = fullCourtPositions;

  } else {

    savedPositions = halfCourtPositions;

  }


  // ===================================
  // 保存した位置を選手に適用
  // ===================================

  if (savedPositions && savedPositions.length > 0) {

    // コート上の10人に保存位置を適用する
    players.slice(0, 10).forEach((player, i) => {

      if (savedPositions[i]) {

        player.position({

          x: savedPositions[i].x,
          y: savedPositions[i].y

        });

      }

    });

  }


  // ===================================
  // ベンチ選手を元に戻す
  // ===================================

  // 一度removeChildren()で外した
  // 味方ベンチ選手をレイヤーに戻す
  myBenchPlayers.forEach(player => {

    benchLayer.add(player);

    // players配列にも戻す
    players.push(player);

  });

  // 一度removeChildren()で外した
  // 相手ベンチ選手をレイヤーに戻す
  enemyBenchPlayers.forEach(player => {

    benchLayer.add(player);

    // players配列にも戻す
    players.push(player);

  });

  // ベンチ選手が表示範囲からはみ出さないようにする
  benchLayer.clip({
    x: 0,
    y: 50,
    width: stageWidth,
    height: 900
  });

  // ===================================
  // 再描画
  // ===================================

  courtLayer.draw();
  benchLayer.draw();
  drawLayer.draw();

}



// ===================================
// コート編集モードの切り替え
// ===================================

function toggleCourtEdit() {

  // コート編集モードをON/OFF切り替える
  courtEditMode = !courtEditMode;


  // 編集モードがONの場合
  if (courtEditMode) {

    // コートをマウスで移動できるようにする
    court.draggable(true);

    // コートをTransformerの対象にする
    courtTransformer.nodes([court]);


    // 編集モードがOFFの場合
  } else {

    // コートをマウスで移動できないようにする
    court.draggable(false);

    // Transformerの選択を解除する
    courtTransformer.nodes([]);
  }


  // 変更した内容を画面に反映する
  courtLayer.draw();
}


// ===================================
// コート切替
// ===================================

function changeCourt(type) {

  // ===================================
  // 現在のコマの位置を保存
  // ===================================

  const positions = players.map(player => ({

    // X座標を保存
    x: player.x(),

    // Y座標を保存
    y: player.y()

  }));


  // ===================================
  // 現在のコートごとに保存
  // ===================================

  if (currentCourt === "full") {

    // オールコートの位置を保存
    fullCourtPositions = positions;

  } else if (currentCourt === "half") {

    // ハーフコートの位置を保存
    halfCourtPositions = positions;

  }


  // ===================================
  // コートを変更
  // ===================================

  currentCourt = type;


  // コートを再描画
  drawCourt();

}


// ===================================
// リセット
// ===================================

function resetBoard() {

  console.log("resetBoardが実行されました");

  // ===================================
  // 作戦線を削除
  // ===================================
  lines.forEach(line => line.destroy());
  lines = [];

  // 履歴をリセット
  history = [];

  // 選択を解除
  if (selectedPlayer) {
    if (selectedPlayer.children[0]) {
      selectedPlayer.children[0].stroke(null);
    }
    selectedPlayer = null;
  }

  // コート編集モードを解除
  courtEditMode = false;

  if (courtTransformer) {
    courtTransformer.nodes([]);
  }

  // ===================================
  // PC・iPadの初期座標を取得
  // ===================================
  const isIPad = window.innerWidth <= 1100;

  let myPositions;
  let enemyPositions;

  if (currentCourt === "full") {

    // オールコート：味方
    myPositions = [
      getPositionByRatio(0.410, 0.500),
      getPositionByRatio(0.360, 0.211),
      getPositionByRatio(0.360, 0.789),
      getPositionByRatio(0.225, 0.100),
      getPositionByRatio(0.225, 0.900)
    ];

    // オールコート：相手
    enemyPositions = [
      getPositionByRatio(0.370, 0.500),
      getPositionByRatio(0.335, 0.270),
      getPositionByRatio(0.320, 0.750),
      getPositionByRatio(0.225, 0.170),
      getPositionByRatio(0.225, 0.825)
    ];

  } else {

    // ハーフコート：味方
    myPositions = [
      getPositionByRatio(0.488, 0.316),
      getPositionByRatio(0.288, 0.411),
      getPositionByRatio(0.698, 0.411),
      getPositionByRatio(0.130, 0.832),
      getPositionByRatio(0.860, 0.832)
    ];

    // ハーフコート：相手
    enemyPositions = [
      getPositionByRatio(0.488, 0.389),
      getPositionByRatio(0.307, 0.474),
      getPositionByRatio(0.684, 0.474),
      getPositionByRatio(0.172, 0.832),
      getPositionByRatio(0.823, 0.832)
    ];
  }

  // リセット時のコートサイズと配置座標を確認
  console.log("===== リセット座標確認 =====");

  console.log("コート種類:", currentCourt);
  console.log("stageWidth:", stageWidth);
  console.log("stageHeight:", stageHeight);

  console.log("味方の初期座標:", myPositions);
  console.log("相手の初期座標:", enemyPositions);

  console.log("============================");



  // ===================================
  // 初期選手の保存先を用意
  // ===================================
  if (typeof initialMyPlayers === "undefined") {
    initialMyPlayers = {};
  }

  if (typeof initialEnemyPlayers === "undefined") {
    initialEnemyPlayers = {};
  }

  // ===================================
  // 交代でコートに入った選手を元のベンチへ戻す
  // ===================================

  players.forEach(player => {

    const benchTeam = player.getAttr("resetBenchTeam");

    // 味方ベンチ出身の選手
    if (benchTeam === "my") {

      myBenchPlayers = myBenchPlayers.filter(
        p => p !== player
      );

      enemyBenchPlayers = enemyBenchPlayers.filter(
        p => p !== player
      );

      myBenchPlayers.push(player);
    }

    // 相手ベンチ出身の選手
    else if (benchTeam === "enemy") {

      myBenchPlayers = myBenchPlayers.filter(
        p => p !== player
      );

      enemyBenchPlayers = enemyBenchPlayers.filter(
        p => p !== player
      );

      enemyBenchPlayers.push(player);
    }

    // 元のベンチ情報をリセット
    if (benchTeam) {
      player.setAttr("resetBenchTeam", undefined);

      // 古いコート位置情報も削除
      player.setAttr("resetX", undefined);
      player.setAttr("resetY", undefined);
    }

  });

  // ===================================
  // コート上にいる追加選手のリセット位置を保存
  // ===================================

  const addedPlayerPositions = players
    .filter(player => !player.getAttr("initialPlayer"))

    // ベンチにいる選手は対象外
    .filter(player =>
      !myBenchPlayers.includes(player) &&
      !enemyBenchPlayers.includes(player)
    )

    // コートに出したときの位置が保存されている選手
    .filter(player =>
      player.getAttr("resetX") !== undefined &&
      player.getAttr("resetY") !== undefined
    )

    .map(player => ({
      player: player,
      x: player.getAttr("resetX"),
      y: player.getAttr("resetY")
    }));
  // ===================================
  // 初期選手10人を復活させる
  // ===================================

  function restoreInitialPlayer(
    savedPlayer,
    team,
    number,
    position
  ) {
    let player = savedPlayer;

    // ベンチ配列から初期選手を削除
    myBenchPlayers = myBenchPlayers.filter(p => p !== player);
    enemyBenchPlayers = enemyBenchPlayers.filter(p => p !== player);

    // 存在しない、または削除済みの場合は作り直す
    if (!player || !player.getStage()) {
      player = createPlayer(
        position.x,
        position.y,
        number,
        (team === "my" ? "自" : "相") + number,
        team === "my" ? "#ea580c" : "#2563eb"
      );
    }

    // 初期選手の属性を設定
    player.setAttr("initialPlayer", true);
    player.setAttr("initialNumber", number);
    player.setAttr("team", team);

    // 初期選手専用の同期IDを設定
    player.setAttr(
      "syncId",
      (team === "my" ? "initial-my-" : "initial-enemy-") + number
    );

    // players配列への重複登録を防ぐ
    if (!players.includes(player)) {
      players.push(player);
    }

    // ベンチ配列からは削除しない
    // コートレイヤーへ追加
    if (player.getLayer() !== courtLayer) {
      player.moveTo(courtLayer);
    }

    console.log(
      "リセット配置:",
      team,
      number,
      position.x,
      position.y
    );

    // 初期位置へ戻して表示
    player.position(position);
    player.visible(true);

    console.log("リセット後の表示確認:", {
      team: team,
      number: number,
      x: player.x(),
      y: player.y(),
      visible: player.visible(),
      layer: player.getLayer() === courtLayer ? "courtLayer" : "other",
      parent: player.getParent()?.getClassName()
    });

    // 選択枠を解除
    if (player.children[0]) {
      player.children[0].stroke(null);
    }

    return player;
  }


  // 味方5人を復活・配置
  for (let i = 1; i <= 5; i++) {
    initialMyPlayers[i] = restoreInitialPlayer(
      initialMyPlayers[i],
      "my",
      i,
      myPositions[i - 1]
    );
  }

  // 相手5人を復活・配置
  for (let i = 1; i <= 5; i++) {
    initialEnemyPlayers[i] = restoreInitialPlayer(
      initialEnemyPlayers[i],
      "enemy",
      i,
      enemyPositions[i - 1]
    );
  }


  // ===================================
  // 追加選手を保存した位置に正確に戻す
  // ===================================

  addedPlayerPositions.forEach(item => {

    const player = item.player;

    // ベンチにいる選手は対象外
    if (
      myBenchPlayers.includes(player) ||
      enemyBenchPlayers.includes(player)
    ) {
      return;
    }

    // コートレイヤーへ移動
    if (player.getLayer() !== courtLayer) {
      player.moveTo(courtLayer);
    }

    // 保存していた位置に正確に戻す
    player.position({
      x: item.x,
      y: item.y
    });

    // 選手を表示
    player.visible(true);

    // players配列への重複登録を防ぐ
    if (!players.includes(player)) {
      players.push(player);
    }

  });






  // ===================================
  // ボールを初期位置へ戻す
  // ===================================
  if (ball) {
    let ballX;
    let ballY;

    if (currentCourt === "full") {
      ballX = isIPad ? 770 : 750;
      ballY = isIPad ? 395 : 415;
    } else {
      ballX = 1000;
      ballY = isIPad ? 300 : 320;
    }

    ball.position({ x: ballX, y: ballY });
  }

  // ===================================
  // ベンチ選手をベンチ内へ戻す
  // ===================================

  // ベンチ選手のレイヤーと位置を再調整
  updateBenchScroll();

  // ===================================
  // 再描画
  // ===================================

  updateBenchScroll();

  courtLayer.draw();
  benchLayer.draw();
  drawLayer.draw();

  console.log("===== リセット後のベンチ配列と座標 =====");

  console.log(
    "味方ベンチ:",
    myBenchPlayers.map(player => ({
      number: player.getAttr("playerNumber"),
      x: player.x(),
      y: player.y()
    }))
  );

  console.log(
    "相手ベンチ:",
    enemyBenchPlayers.map(player => ({
      number: player.getAttr("playerNumber"),
      x: player.x(),
      y: player.y()
    }))
  );

  // ===================================
  // リセット後のベンチ登録状態を確認
  // ===================================

  console.log("===== リセット後の味方ベンチ =====");

  myBenchPlayers.forEach((player, index) => {
    console.log({
      index: index,
      number: player.getAttr("playerNumber"),
      x: player.x(),
      y: player.y(),
      visible: player.visible()
    });
  });

  console.log("===== リセット後の相手ベンチ =====");

  enemyBenchPlayers.forEach((player, index) => {
    console.log({
      index: index,
      number: player.getAttr("playerNumber"),
      x: player.x(),
      y: player.y(),
      visible: player.visible()
    });
  });

  // ===================================
  // 画面を再描画
  // ===================================
  courtLayer.batchDraw();
  benchLayer.batchDraw();
  drawLayer.batchDraw();

  // ===================================
  // Firebaseにリセット後の状態を即時保存
  // ===================================

  // 予約されている古い保存処理をキャンセル
  clearTimeout(boardSyncTimer);

  // リセット後の状態を取得
  const resetData = getBoardSyncData();

  // Firebaseへ直接保存
  if (boardSyncStarted && !applyingRemoteBoard) {
    boardRef.set(resetData)
      .then(() => {
        console.log("リセット後の状態をFirebaseに保存しました");
      })
      .catch(error => {
        console.error("リセット状態の保存に失敗しました:", error);
      });
  }

  console.log("===== リセット後の全選手座標 =====");

  players.forEach((player, index) => {
    console.log(
      index,
      player.getAttr("syncId"),
      "X:", player.x(),
      "Y:", player.y()
    );
  });

  console.log("===== 選手の表示位置確認 =====");

  players.forEach((player) => {

    console.log(
      player.getAttr("syncId"),
      "通常座標:", player.position(),
      "画面上の座標:", player.getAbsolutePosition(),
      "親レイヤー:", player.getParent()?.name(),
      "表示状態:", player.visible()
    );

  });

  console.log("courtLayer scale:", courtLayer.scale());
  console.log("courtLayer position:", courtLayer.position());

  console.log("benchLayer scale:", benchLayer.scale());
  console.log("benchLayer position:", benchLayer.position());

  console.log("================================");
}

