// ===================================
// 最初からいる選手を保存する配列
// ===================================
let initialMyPlayers = {};
let initialEnemyPlayers = {};
// Firebase同期の二重起動を防ぐ
let boardSyncStarted = false;



// ===================================
// 比率から選手の座標を計算
// ===================================

function getPositionByRatio(xRatio, yRatio) {
  return {
    x: stageWidth * xRatio,
    y: stageHeight * yRatio
  };
}

// コート上の人数判定に使用する共通関数
function isPlayerInBench(player) {
  return myBenchPlayers.includes(player) || enemyBenchPlayers.includes(player);
}

function isPointOnCourt(x, y) {
  return x > 270 && x < 1880 && y >= 0 && y <= stageHeight;
}

function getCourtPlayerCount(team) {
  return players.filter(player =>
    !isPlayerInBench(player) &&
    player.getAttr("team") === team
  ).length;
}



// ===================================
// 初期選手配置処理
// 味方5人、相手5人、ボールを生成
// ===================================

function drawPlayers() {


  // ===================================
  // 既存の初期選手を取得
  // ===================================

  // players配列だけでなく、保存済みの初期選手と
  // ベンチにいる選手も検索対象にする
  const allExistingPlayers = [
    ...Object.values(initialMyPlayers),
    ...Object.values(initialEnemyPlayers),
    ...players,
    ...myBenchPlayers,
    ...enemyBenchPlayers
  ];

  // 重複を除去
  const uniqueExistingPlayers = [...new Set(allExistingPlayers)];

  // 味方の初期選手を取得
  const existingMyPlayers = uniqueExistingPlayers.filter(player =>
    player &&
    player.getAttr("initialPlayer") &&
    player.getAttr("team") === "my"
  );

  // 相手の初期選手を取得
  const existingEnemyPlayers = uniqueExistingPlayers.filter(player =>
    player &&
    player.getAttr("initialPlayer") &&
    player.getAttr("team") === "enemy"
  );


  // ===================================
  // 比率から選手の座標を計算
  // ===================================

  function getPositionByRatio(xRatio, yRatio) {
    return {
      x: stageWidth * xRatio,
      y: stageHeight * yRatio
    };
  }

  // ===================================
  // コートごとの初期配置
  // ===================================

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
  // 味方選手を作成・再利用
  // ===================================

  for (let i = 0; i < 5; i++) {

    const number = i + 1;

    // すでに存在する選手を探す
    let player = existingMyPlayers.find(p =>
      p.getAttr("initialNumber") === number
    );

    // 存在しない場合だけ新しく作成
    if (!player) {
      player = createPlayer(
        myPositions[i].x,
        myPositions[i].y,
        number,
        "自" + number,
        "#ea580c"
      );
    }

    // 初期選手の情報を設定
    player.setAttr("initialPlayer", true);
    player.setAttr("initialNumber", number);
    player.setAttr("team", "my");
    player.setAttr("syncId", "initial-my-" + number);

    // 初期選手の参照を保存
    initialMyPlayers[number] = player;

    // ベンチにいない選手だけコートへ戻す
    if (!isPlayerInBench(player)) {

      if (player.getLayer() !== courtLayer) {

        if (player.getLayer()) {
          player.moveTo(courtLayer);
        } else {
          courtLayer.add(player);
        }

      }

      // players配列への重複登録を防止
      if (!players.includes(player)) {
        players.push(player);
      }

    }
  }


 
  // ===================================
  // 相手選手を作成・再利用
  // ===================================

  for (let i = 0; i < 5; i++) {

    const number = i + 1;

    // すでに存在する相手選手を探す
    let player = existingEnemyPlayers.find(p =>
      p.getAttr("initialNumber") === number
    );

    // 存在しない場合だけ新しく作成
    if (!player) {
      player = createPlayer(
        enemyPositions[i].x,
        enemyPositions[i].y,
        number,
        "相" + number,
        "#2563eb"
      );
    }

    // 初期選手の情報を設定
    player.setAttr("initialPlayer", true);
    player.setAttr("initialNumber", number);
    player.setAttr("team", "enemy");
    player.setAttr("syncId", "initial-enemy-" + number);

    // 初期選手の参照を保存
    initialEnemyPlayers[number] = player;

    // ベンチにいない選手だけコートへ戻す
    if (!isPlayerInBench(player)) {

      if (player.getLayer() !== courtLayer) {

        if (player.getLayer()) {
          player.moveTo(courtLayer);
        } else {
          courtLayer.add(player);
        }

      }

      // players配列への重複登録を防止
      if (!players.includes(player)) {
        players.push(player);
      }

    }
  }


  // ===================================
  // PC・iPadの判定
  // ===================================

  const isIPad = /iPad|Macintosh/.test(navigator.userAgent)
    && navigator.maxTouchPoints > 1;

  // ===================================
  // ボールの初期配置
  // ===================================

  let ballX;
  let ballY;

  if (currentCourt === "full") {

    if (isIPad) {
      ballX = 770;
      ballY = 395;
    } else {
      ballX = 750;
      ballY = 415;
    }

  } else {

    if (isIPad) {
      ballX = 1000;
      ballY = 300;
    } else {
      ballX = 1000;
      ballY = 320;
    }
  }

  // ===================================
  // ボールを作成
  // ===================================

  ball = new Konva.Circle({
    x: ballX,
    y: ballY,
    radius: 15,
    fill: "orange",
    stroke: "black",
    strokeWidth: 2,
    draggable: true
  });

  courtLayer.add(ball);

  // ボールの移動をリアルタイム同期
  ball.on("dragmove", () => {
    scheduleBoardSync();
  });

  ball.on("dragend", () => {
    scheduleBoardSync();
  });

  // ===================================
  // Firebase同期を一度だけ開始
  // ===================================

  if (!boardSyncStarted) {
    initializeBoardSync();
    boardSyncStarted = true;
  }

}

// 初期選手とボールの作成後にFirebase同期を開始
initializeBoardSync();





// ===================================
// 味方控え選手追加
// 左側のベンチに選手を追加する
// ===================================

function addMyPlayer() {

  // 背番号を入力
  const number = prompt("味方の背番号");
  if (number === null) return;

  // 名前を入力
  const name = prompt("味方の名前");
  if (name === null) return;

 
  // ベンチの現在の人数から追加位置を計算
  const playerX = 35;
  const playerY = benchTopY + (myBenchPlayers.length * benchScrollSpeed);

  // 選手を作成
  const player = createPlayer(
    playerX,
    playerY, // 余分な間隔を削除
    number,
    name,
    "#ea580c"
  );


  // ベンチ配列に追加
  myBenchPlayers.push(player);

  // 表示位置を更新
  updateBenchScroll();

  // Firebase同期
  scheduleBoardSync();

  // 再描画
  courtLayer.draw();
}


// ===================================
// 相手控え選手追加
// 右側ベンチへ追加
// ===================================

function addEnemyPlayer() {

  // 背番号を入力
  const number = prompt("相手の背番号");
  if (number === null) return;

  // 名前を入力
  const name = prompt("相手の名前");
  if (name === null) return;

  // ベンチの現在の人数から追加位置を計算
  const playerX = 2115;
  const playerY = benchTopY + (enemyBenchPlayers.length * benchScrollSpeed);

  // 選手を作成
  const player = createPlayer(
    playerX,
    playerY,
    number,
    name,
    "#2563eb"
  );

  // ベンチ配列に追加
  enemyBenchPlayers.push(player);

  // 表示位置を更新
  updateBenchScroll();

  // Firebase同期
  scheduleBoardSync();

  // 再描画
  courtLayer.draw();
}

// ===================================
// 選択中の選手削除
// ===================================

function deleteSelectedPlayer() {

  // 選手が選択されていない場合
  if (selectedPlayer == null) {
    alert("選手を選択してください");
    return;
  }

  // 味方ベンチから削除
  myBenchPlayers = myBenchPlayers.filter(
    player => player !== selectedPlayer
  );

  // 相手ベンチから削除
  enemyBenchPlayers = enemyBenchPlayers.filter(
    player => player !== selectedPlayer
  );

  // players配列から削除
  players = players.filter(
    player => player !== selectedPlayer
  );

  // 作戦盤から削除
  selectedPlayer.destroy();

  // 選択中の選手を解除
  selectedPlayer = null;

  // ベンチの位置を更新
  updateBenchScroll();

  // 再描画
  courtLayer.draw();
  benchLayer.draw();

  // Firebase同期
  scheduleBoardSync();
}


// ===================================
// 1つ前の移動状態へ戻す
// ===================================

function undoMove() {

  // 操作履歴から最後の操作を取り出す
  const last = history.pop();

  // 戻す操作が存在する場合
  if (last) {

    // 選手を操作前の位置に戻す
    last.player.position({
      x: last.x, // 操作前のX座標
      y: last.y  // 操作前のY座標
    });

    // 作戦盤を再描画する
    courtLayer.draw();

  }

}


// ===================================
// フォーメーション配置
// あらかじめ登録した位置へ移動
// ===================================

function setFormation() {

  // 選手を配置する位置をあらかじめ設定する
  // [X座標, Y座標]の順番で指定
  const positions = [

    // 味方側の配置位置
    [300, 450],
    [500, 450],
    [700, 450],
    [400, 300],
    [600, 300],

    // 相手側の配置位置
    [300, 200],
    [500, 200],
    [700, 200],
    [400, 100],
    [600, 100]

  ];


  // players配列に入っている選手を順番に処理する
  players.forEach((player, index) => {

    // 選手に対応する配置位置が存在する場合
    if (positions[index]) {

      // 選手を指定された位置へ移動する
      player.position({
        x: positions[index][0], // X座標を設定
        y: positions[index][1]  // Y座標を設定
      });

    }

  });


  // 移動した選手を画面に反映するため再描画する
  courtLayer.draw();

}

// ===================================
// フォーメーション削除
// 登録したフォーメーションを削除する
// ===================================

function deleteFormation() {

  // フォーメーションが1つも登録されていない場合
  if (formations.length === 0) {

    alert("登録されているフォーメーションがありません");

    return;
  }


  // ===================================
  // 削除するフォーメーションを選択
  // ===================================

  let message = "削除するフォーメーションを選択してください\n\n";


  // 登録されているフォーメーションを一覧表示
  formations.forEach((formation, index) => {

    message += (index + 1) + "：" + formation.name + "\n";

  });


  // 削除する番号を入力
  const choice = prompt(message);


  // キャンセルされた場合
  if (choice === null) {

    return;

  }


  // 入力された番号を配列の番号に変換
  const index = Number(choice) - 1;


  // 正しい番号か確認
  if (!formations[index]) {

    alert("正しい番号を入力してください");

    return;

  }


  // ===================================
  // フォーメーションを削除
  // ===================================

  // 削除するフォーメーションの名前を保存
  const name = formations[index].name;


  // formations配列から1つ削除
  formations.splice(index, 1);

  // 削除後の状態をFirebaseに保存
  saveFormations();


  // フォーメーション一覧を更新
  updateFormationList();


  // 削除完了メッセージ
  alert("「" + name + "」を削除しました");

}


// ===================================
// フォーメーション選択
// ===================================

function selectFormation() {

  if (formations.length === 0) {
    alert("登録されているフォーメーションがありません");
    return;
  }

  let message = "フォーメーションを選択してください\n\n";

  formations.forEach((formation, index) => {
    message += (index + 1) + "：" + formation.name + "\n";
  });

  const choice = prompt(message);

  if (choice === null) {
    return;
  }

  const index = Number(choice) - 1;

  if (!formations[index]) {
    alert("正しい番号を入力してください");
    return;
  }

  // 選択したフォーメーション
  const formation = formations[index];

  // 保存した座標に選手を移動
  formation.positions.forEach((position, i) => {
    if (players[i]) {
      players[i].position({
        x: position.x,
        y: position.y
      });
    }
  });

  // ボールを保存した位置へ移動
  if (formation.ballPosition && ball) {
    ball.position({
      x: formation.ballPosition.x,
      y: formation.ballPosition.y
    });
  }

  // 再描画
  courtLayer.batchDraw();

  // Firebaseに選択した配置を同期
  scheduleBoardSync();

  console.log("選択したフォーメーションを同期しました");
}



// ===================================
// フォーメーション追加
// 現在の選手配置を保存
// ===================================

function addFormation() {

  const name = prompt("フォーメーション名を入力してください");

  if (name === null || name.trim() === "") {
    return;
  }

  // 現在の選手位置を保存
  const positions = players.map(player => ({
    x: player.x(),
    y: player.y()
  }));

  // ボールの位置を保存
  const ballPosition = {
    x: ball.x(),
    y: ball.y()
  };

  // フォーメーションを追加
  formations.push({
    name: name.trim(),
    positions: positions,
    ballPosition: ballPosition
  });

  // Firebaseに保存
  saveFormations();

  // フォーメーション一覧を更新
  updateFormationList();

  alert("「" + name + "」を保存しました");

  console.log("追加したフォーメーション：", formations);

}


// ===================================
// フォーメーションをFirebaseに保存
// ===================================

const formationsRef = database.ref("boards/default/formations");

function saveFormations() {

  formationsRef.set(formations)
    .then(() => {
      console.log("フォーメーションをFirebaseに保存しました");
    })
    .catch((error) => {
      console.error("フォーメーションの保存に失敗しました", error);
    });

}


// ===================================
// Firebaseからフォーメーションを読み込み
// リアルタイム同期
// ===================================

function loadFormations() {

  formationsRef.on("value", (snapshot) => {

    const savedFormations = snapshot.val();

    if (Array.isArray(savedFormations)) {

      formations.splice(
        0,
        formations.length,
        ...savedFormations
      );

    } else {

      formations.splice(0, formations.length);

    }

    updateFormationList();

    console.log("フォーメーション一覧を更新しました");

  });

}


// ===================================
// フォーメーション一覧を更新
// ===================================
function updateFormationList() {
  const list = document.getElementById("formationList");
  if (!list) return;

  list.innerHTML = "";

  if (formations.length === 0) {
    list.textContent = "保存されているフォーメーションはありません";
    return;
  }

  formations.forEach((formation, index) => {
    const button = document.createElement("button");
    button.textContent = formation.name || "フォーメーション" + (index + 1);

    button.onclick = function () {
      formation.positions.forEach((position, i) => {
        if (players[i]) {
          players[i].position({ x: position.x, y: position.y });
        }
      });

      if (formation.ballPosition && ball) {
        ball.position({
          x: formation.ballPosition.x,
          y: formation.ballPosition.y
        });
      }

      courtLayer.batchDraw();
      closeFormationMenu();
    };

    list.appendChild(button);
  });
}

// ===================================
// フォーメーション一覧を閉じる
// ===================================
function closeFormationMenu() {
  const menu = document.getElementById("formationMenu");
  if (menu) menu.style.display = "none";
}
