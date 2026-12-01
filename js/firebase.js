// ===================================
// Firebase設定
// ===================================

const firebaseConfig = {
  apiKey: "AIzaSyBYJiyr7mmFB4e-7EPGWyzm6wg2HKcTrzA",
  authDomain: "sports-board-system.firebaseapp.com",
  databaseURL: "https://sports-board-system-default-rtdb.firebaseio.com",
  projectId: "sports-board-system",
  storageBucket: "sports-board-system.firebasestorage.app",
  messagingSenderId: "766433575730",
  appId: "1:766433575730:web:5b597a09b1d722e5780d2b",
  measurementId: "G-0F29KCXYNS"
};

// ===================================
// Firebase初期化・認証
// ===================================

firebase.initializeApp(firebaseConfig);

const database = firebase.database();
const auth = firebase.auth();

// 作戦盤全体
const boardRootRef = database.ref("boards/default");

// 作戦盤の状態（選手・ボールなど）
const boardRef = boardRootRef.child("state");

// 接続中の端末情報
const presenceRef = boardRootRef.child("presence");

// Firebaseの匿名認証が完了してから同期を開始する
const firebaseReady = auth.signInAnonymously()
  .then(() => {
    console.log("Firebase接続成功");
  })
  .catch((error) => {
    console.error("Firebase認証エラー:", error);
    throw error;
  });

// ===================================
// 作戦盤リアルタイム同期
// ===================================
let applyingRemoteBoard = false;
let boardSyncTimer = null;

// 選手を識別するためのIDを作成
function createBoardSyncId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return "player-" + window.crypto.randomUUID();
  }

  return "player-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

// 現在の選手・ボールの状態を取得
// 追加選手の情報、ベンチの所属・順番も保存する
function getBoardSyncData() {
  const playerData = {};

  players.forEach((player) => {
    const syncId = player.getAttr("syncId");
    if (!syncId) return;

    const isMyBench = myBenchPlayers.includes(player);
    const isEnemyBench = enemyBenchPlayers.includes(player);

    let benchTeam = null;
    let benchIndex = -1;

    if (isMyBench) {
      benchTeam = "my";
      benchIndex = myBenchPlayers.indexOf(player);
    } else if (isEnemyBench) {
      benchTeam = "enemy";
      benchIndex = enemyBenchPlayers.indexOf(player);
    }

    playerData[syncId] = {
      x: player.x(),
      y: player.y(),
      number: player.getAttr("playerNumber") || "",
      name: player.getAttr("playerName") || "",
      color: player.getAttr("playerColor") || "#ea580c",
      team: player.getAttr("team") || "my",
      initialPlayer: !!player.getAttr("initialPlayer"),
      initialNumber: player.getAttr("initialNumber") || null,
      benchTeam: benchTeam,
      benchIndex: benchIndex
    };
  });

  return {
    players: playerData,
    ball: ball ? { x: ball.x(), y: ball.y() } : null,
    updatedAt: Date.now()
  };
}

// 現在の位置をFirebaseへ保存
function saveBoardSyncData() {
  if (applyingRemoteBoard || !boardSyncStarted) return;

  const data = getBoardSyncData();

  boardRef.update(data).catch((error) => {
    console.error("作戦盤の同期保存エラー:", error);
  });
}

// 短時間の連続操作をまとめてFirebaseへ送信
function scheduleBoardSync() {
  if (applyingRemoteBoard || !boardSyncStarted) return;

  clearTimeout(boardSyncTimer);
  boardSyncTimer = setTimeout(() => {
    saveBoardSyncData();
  }, 80);
}

// Firebaseから受け取った選手・ボールの状態を画面へ反映
function applyBoardSyncData(data) {
  if (!data) return;

  applyingRemoteBoard = true;

  try {
    const remotePlayers = data.players || {};
    const remoteIds = new Set(Object.keys(remotePlayers));

    // Firebase側で削除された選手を、この端末からも削除
    players.slice().forEach((player) => {
      const syncId = player.getAttr("syncId");
      if (syncId && !remoteIds.has(syncId)) {
        myBenchPlayers = myBenchPlayers.filter(p => p !== player);
        enemyBenchPlayers = enemyBenchPlayers.filter(p => p !== player);
        players = players.filter(p => p !== player);
        if (selectedPlayer === player) selectedPlayer = null;
        player.destroy();
      }
    });

    const nextMyBench = [];
    const nextEnemyBench = [];

    // Firebase側に存在する選手を追加・更新
    Object.entries(remotePlayers).forEach(([syncId, remotePlayer]) => {
      let player = players.find(p => p.getAttr("syncId") === syncId);

      console.log(
        "Firebase受信位置:",
        syncId,
        remotePlayer.x,
        remotePlayer.y
      );

      // この端末にまだ存在しない選手を新しく作成
      if (!player) {
        const color = remotePlayer.color ||
          (remotePlayer.team === "enemy" ? "#2563eb" : "#ea580c");

        player = createPlayer(
          Number(remotePlayer.x) || 0,
          Number(remotePlayer.y) || 0,
          remotePlayer.number || "",
          remotePlayer.name || "",
          color
        );

        // createPlayerが発行したIDを、送信元と同じIDに置き換える
        player.setAttr("syncId", syncId);
      }

      // 選手情報を更新
      // 以前の同期データには名前・背番号がないため、未登録なら現在値を残す
      const number = remotePlayer.number ?? player.getAttr("playerNumber") ?? "";
      const name = remotePlayer.name ?? player.getAttr("playerName") ?? "";
      const color = remotePlayer.color || player.getAttr("playerColor") || "#ea580c";
      const team = remotePlayer.team || player.getAttr("team") || "my";

      player.setAttr("playerNumber", String(number));
      player.setAttr("playerName", String(name));
      player.setAttr("playerColor", color);
      player.setAttr("team", team);
      if (remotePlayer.initialPlayer !== undefined) {
        player.setAttr("initialPlayer", !!remotePlayer.initialPlayer);
      }
      if (remotePlayer.initialNumber !== undefined) {
        player.setAttr("initialNumber", remotePlayer.initialNumber);
      }

      // 画面上の背番号・名前も更新
      if (player.children && player.children[1]) {
        player.children[1].text(String(number) + "\n" + String(name));
      }

      // ドラッグ中の選手は位置を上書きしない
      if (!player.isDragging()) {
        player.position({
          x: Number(remotePlayer.x) || 0,
          y: Number(remotePlayer.y) || 0
        });
      }

      // ベンチ所属と順番を復元
      if (remotePlayer.benchTeam === "my") {
        nextMyBench.push({ index: Number(remotePlayer.benchIndex) || 0, player });
      } else if (remotePlayer.benchTeam === "enemy") {
        nextEnemyBench.push({ index: Number(remotePlayer.benchIndex) || 0, player });
      }
    });

    // ベンチ配列をFirebase側の順番に合わせる
    nextMyBench.sort((a, b) => a.index - b.index);
    nextEnemyBench.sort((a, b) => a.index - b.index);
    myBenchPlayers = nextMyBench.map(item => item.player);
    enemyBenchPlayers = nextEnemyBench.map(item => item.player);

    // 次に追加する選手の位置を更新
    myBenchY = 100 + myBenchPlayers.length * 50;
    enemyBenchY = 100 + enemyBenchPlayers.length * 50;

    // ベンチ選手の表示位置・スクロール状態を更新
    if (typeof updateBenchScroll === "function") {
      updateBenchScroll();
    }

    console.log("ベンチ更新後の選手位置");

    players.forEach(player => {
      console.log(
        player.getAttr("syncId"),
        player.x(),
        player.y(),
        "ベンチ:",
        myBenchPlayers.includes(player)
          ? "味方"
          : enemyBenchPlayers.includes(player)
            ? "相手"
            : "コート"
      );
    });

    // ボールの位置を反映
    if (data.ball && ball && !ball.isDragging()) {
      ball.position({
        x: data.ball.x,
        y: data.ball.y
      });
    }

    // 再描画
    courtLayer.batchDraw();

    // Firebaseに配置を送信
    scheduleBoardSync();
    benchLayer.batchDraw();
  } finally {
    applyingRemoteBoard = false;
  }
}

// ===================================
// 作戦盤リアルタイム同期の開始
// ===================================

async function initializeBoardSync() {

  if (boardSyncStarted) return;

  try {

    await firebaseReady;

    // フォーメーションのリアルタイム同期を開始
    loadFormations();

    // この端末専用の接続ID
    const myPresenceRef = presenceRef.push();

    // 切断されたらFirebase側で自動削除
    await myPresenceRef.onDisconnect().remove();

    // 接続情報を登録
    // 最後の端末が閉じられた後の初回起動なら、
    // 前回の作戦盤データを初期化する
    const result = await boardRootRef.transaction((currentData) => {

      currentData = currentData || {};

      currentData.presence = currentData.presence || {};

      const connectedDevices = Object.keys(currentData.presence);

      // 接続中の端末が存在しない場合
      if (connectedDevices.length === 0) {
        currentData.state = null;
      }

      // この端末を接続中として登録
      currentData.presence[myPresenceRef.key] = true;

      return currentData;

    });

    if (!result.committed) {
      throw new Error("端末の接続登録に失敗しました");
    }

    // 初期データがない場合だけ登録
    await boardRef.transaction((currentData) => {

      if (currentData === null) {
        return getBoardSyncData();
      }

      return currentData;

    });

    boardSyncStarted = true;

    // Firebaseの変更を受け取る
    boardRef.on("value", (snapshot) => {

      const data = snapshot.val();

      if (data) {
        applyBoardSyncData(data);
      }

    });

    console.log("作戦盤リアルタイム同期を開始しました");

  } catch (error) {

    console.error("作戦盤同期の開始に失敗しました:", error);

  }

}
