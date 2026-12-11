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
fullCourtImage.src = "./basketball-court.svg";
halfCourtImage.src = "./half-court.svg";

// ===================================
// コート描画
// ===================================

function drawCourt() {

  // ===================================
  // 再描画前の選手を保存
  // ===================================

  // コート切替前の選手を保持する
  // 後から追加した選手も消えないようにする
  const previousPlayers = [...players];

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
    courtOffsetY = 250;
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
  // 追加選手をコートへ復元
  // ===================================

  previousPlayers.forEach(player => {

    // ベンチにいる選手は後で復元する
    if (
      myBenchPlayers.includes(player) ||
      enemyBenchPlayers.includes(player)
    ) {
      return;
    }

    // すでに登録されている選手は重複させない
    if (players.includes(player)) {
      return;
    }

    // コートレイヤーへ戻す
    if (player.getLayer()) {
      player.moveTo(courtLayer);
    } else {
      courtLayer.add(player);
    }

    // players配列へ登録
    players.push(player);

  });

  // ===================================
  // コートごとの保存位置を取得
  // ===================================
  // 選手位置はcourtStatesから復元するため、
  // 古いfullCourtPositions / halfCourtPositionsは使用しない
  const savedPositions = [];

  // ===================================
  // 保存した位置を選手に適用
  // ===================================

  // ===================================
  // 選手ごとに保存位置を適用
  // ===================================

  if (savedPositions && savedPositions.length > 0) {

    // 選手のsyncIdを使って保存位置を検索
    const savedPositionMap = new Map(
      savedPositions.map(item => [
        item.syncId,
        item
      ])
    );

    players.forEach(player => {

      // ベンチ選手には適用しない
      if (
        myBenchPlayers.includes(player) ||
        enemyBenchPlayers.includes(player)
      ) {
        return;
      }

      // 選手固有のIDから保存位置を取得
      const saved = savedPositionMap.get(
        player.getAttr("syncId")
      );

      // 保存位置がある場合だけ適用
      if (saved) {

        player.position({
          x: saved.x,
          y: saved.y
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
    height: 850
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
// コートの状態を保存
// ===================================

function saveCurrentCourtState() {

  const playerStates = players.map(player => ({
    syncId: player.getAttr("syncId"),
    x: player.x(),
    y: player.y(),
    resetX: player.getAttr("resetX"),
    resetY: player.getAttr("resetY"),
    resetBenchTeam: player.getAttr("resetBenchTeam")
  }));

  courtStates[currentCourt] = {
    players: playerStates,

    myBench: myBenchPlayers.map(
      player => player.getAttr("syncId")
    ),

    enemyBench: enemyBenchPlayers.map(
      player => player.getAttr("syncId")
    ),

    myBenchStart: myBenchStart,
    enemyBenchStart: enemyBenchStart,
    // コートごとのベンチスクロール位置も保存
    myBenchScrollY: myBenchScrollY,
    enemyBenchScrollY: enemyBenchScrollY,

    ball: ball
      ? { x: ball.x(), y: ball.y() }
      : null
  };

}

// ===================================
// コートの状態を復元
// ===================================

function restoreCourtState(type) {

  const state = courtStates[type];

  if (!state) return;

  // 選手の位置とリセット情報を復元
  state.players.forEach(saved => {

    const player = players.find(
      p => p.getAttr("syncId") === saved.syncId
    );

    if (!player) return;

    player.position({
      x: saved.x,
      y: saved.y
    });

    player.setAttr(
      "resetX",
      saved.resetX == null ? undefined : saved.resetX
    );

    player.setAttr(
      "resetY",
      saved.resetY == null ? undefined : saved.resetY
    );

    player.setAttr(
      "resetBenchTeam",
      saved.resetBenchTeam == null
        ? undefined
        : saved.resetBenchTeam
    );

  });

  // ベンチ所属と順番を復元
  myBenchPlayers = (state.myBench || [])
    .map(id => players.find(
      player => player.getAttr("syncId") === id
    ))
    .filter(Boolean);

  enemyBenchPlayers = (state.enemyBench || [])
    .map(id => players.find(
      player => player.getAttr("syncId") === id
    ))
    .filter(Boolean);

  // 選手の所属レイヤーを復元
  players.forEach(player => {

    const isBench =
      myBenchPlayers.includes(player) ||
      enemyBenchPlayers.includes(player);

    const targetLayer = isBench
      ? benchLayer
      : courtLayer;

    if (player.getLayer() !== targetLayer) {
      player.moveTo(targetLayer);
    }

  });

  // ベンチのスクロール位置を復元
  myBenchStart = state.myBenchStart ?? 0;
  enemyBenchStart = state.enemyBenchStart ?? 0;
  // コートごとのベンチスクロール位置を復元
myBenchScrollY = state.myBenchScrollY ?? 0;
enemyBenchScrollY = state.enemyBenchScrollY ?? 0;

  // ボールの位置を復元
  if (state.ball && ball) {
    ball.position({
      x: state.ball.x,
      y: state.ball.y
    });
  }
  

}

// ===================================
// 初めて開くコートの初期配置
// ===================================

function initializeCourtState(type) {

  const getPosition = (x, y) => ({
    x: stageWidth * x,
    y: stageHeight * y
  });

  let myPositions;
  let enemyPositions;

  if (type === "full") {

    myPositions = [
      getPosition(0.410, 0.500),
      getPosition(0.340, 0.211),
      getPosition(0.350, 0.789),
      getPosition(0.200, 0.116),
      getPosition(0.200, 0.900)
    ];

    enemyPositions = [
      getPosition(0.370, 0.500),
      getPosition(0.320, 0.270),
      getPosition(0.320, 0.750),
      getPosition(0.200, 0.190),
      getPosition(0.200, 0.820)
    ];

  } else {

    myPositions = [
      getPosition(0.510, 0.190),
      getPosition(0.288, 0.411),
      getPosition(0.698, 0.411),
      getPosition(0.240, 0.772),
      getPosition(0.780, 0.772)
    ];

    enemyPositions = [
      getPosition(0.510, 0.280),
      getPosition(0.307, 0.474),
      getPosition(0.684, 0.474),
      getPosition(0.277, 0.772),
      getPosition(0.740, 0.772)
    ];

  }

  // 初期選手10人だけ、それぞれのコートの初期位置へ
  for (let i = 1; i <= 5; i++) {

    const myPlayer = initialMyPlayers[i];
    const enemyPlayer = initialEnemyPlayers[i];

    if (
      myPlayer &&
      !myBenchPlayers.includes(myPlayer) &&
      !enemyBenchPlayers.includes(myPlayer)
    ) {
      myPlayer.position(myPositions[i - 1]);
    }

    if (
      enemyPlayer &&
      !myBenchPlayers.includes(enemyPlayer) &&
      !enemyBenchPlayers.includes(enemyPlayer)
    ) {
      enemyPlayer.position(enemyPositions[i - 1]);
    }

  }

  // ボールもコートごとの初期位置にする
  if (ball) {

    const isIPad = window.innerWidth <= 1100;

    if (type === "full") {
      ball.position({
        x: isIPad ? 770 : 750,
        y: isIPad ? 395 : 415
      });
    } else {
      ball.position({
        x: 1000,
        y: isIPad ? 300 : 320
      });
    }

  }

}

// ===================================
// コート切替
// ===================================

function changeCourt(type) {

  if (currentCourt === type) return;

  // 切替前のコートを保存
  saveCurrentCourtState();

  // 切替先の状態を取得
  const targetState = courtStates[type];

  // 現在存在している選手を保持
  const allPlayers = [...players];

  // ===================================
  // 切替先のベンチ情報を先に準備
  // ===================================

  if (targetState) {

  myBenchPlayers = (targetState.myBench || [])
    .map(id => players.find(
      player => player.getAttr("syncId") === id
    ))
    .filter(Boolean);

  enemyBenchPlayers = (targetState.enemyBench || [])
    .map(id => players.find(
      player => player.getAttr("syncId") === id
    ))
    .filter(Boolean);

}

  // ===================================
  // 表示するコートを変更
  // ===================================

  currentCourt = type;

  // コートを再描画
  drawCourt();

  // ===================================
  // 保存済みの状態がある場合
  // ===================================

  if (targetState) {

    restoreCourtState(type);

  } else {

    // 初めて開くコートは専用の初期配置にする
    initializeCourtState(type);

    // 初期状態を保存
    saveCurrentCourtState();

  }

  // ベンチ表示を更新
  updateBenchScroll();

  // 画面を再描画
  courtLayer.batchDraw();
  benchLayer.batchDraw();
  drawLayer.batchDraw();

  // Firebase同期
  scheduleBoardSync();

}

// ===================================
// リセット
// ===================================

function resetBoard() {

  console.log("resetBoardが実行されました");

  // ===================================
  // 現在のコートだけ位置データをリセット
  // ===================================

  if (currentCourt === "full") {

    fullCourtPositions = [];

  } else {

    halfCourtPositions = [];

  }

  // 現在のコートの保存状態だけを初期化
  courtStates[currentCourt] = null;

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
      getPositionByRatio(0.340, 0.211),
      getPositionByRatio(0.350, 0.789),
      getPositionByRatio(0.200, 0.116),
      getPositionByRatio(0.200, 0.900)
    ];

    // オールコート：相手
    enemyPositions = [
      getPositionByRatio(0.370, 0.500),
      getPositionByRatio(0.320, 0.270),
      getPositionByRatio(0.320, 0.750),
      getPositionByRatio(0.200, 0.190),
      getPositionByRatio(0.200, 0.820)
    ];

  } else {

    // ハーフコート：味方
    myPositions = [
      getPositionByRatio(0.510, 0.190),
      getPositionByRatio(0.288, 0.411),
      getPositionByRatio(0.698, 0.411),
      getPositionByRatio(0.240, 0.772),
      getPositionByRatio(0.780, 0.772)
    ];

    // ハーフコート：相手
    enemyPositions = [
      getPositionByRatio(0.510, 0.280),
      getPositionByRatio(0.307, 0.474),
      getPositionByRatio(0.684, 0.474),
      getPositionByRatio(0.277, 0.772),
      getPositionByRatio(0.740, 0.772)
    ];
  }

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

  // リセット後の現在コートの状態を保存
  saveCurrentCourtState();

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
}