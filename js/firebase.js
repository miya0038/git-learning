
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


// ===================================
// コート状態をFirebase保存用に変換
// ===================================

function serializeCourtState(state) {

  if (!state) return null;

  return {

    players: (state.players || []).map(saved => ({
      syncId: saved.syncId,
      x: saved.x,
      y: saved.y,
      resetX: saved.resetX ?? null,
      resetY: saved.resetY ?? null,
      resetBenchTeam: saved.resetBenchTeam ?? null
    })),

    myBench: state.myBench || [],
    enemyBench: state.enemyBench || [],

    // ベンチのスクロール位置をコートごとに保存
    myBenchScrollY: state.myBenchScrollY ?? 0,
    enemyBenchScrollY: state.enemyBenchScrollY ?? 0,

    // 旧データとの互換性のため残す
    myBenchStart: state.myBenchStart ?? 0,
    enemyBenchStart: state.enemyBenchStart ?? 0,

    ball: state.ball || null

  };

}


// ===================================
// Firebaseへ保存するデータを取得
// ===================================

function getBoardSyncData() {

  // 現在表示中のコートを保存
  saveCurrentCourtState();


  // ===================================
  // 選手情報は共通データとして保存
  // ===================================

  const roster = {};

  players.forEach(player => {

    const syncId = player.getAttr("syncId");

    if (!syncId) return;

    roster[syncId] = {

      number: player.getAttr("playerNumber") || "",
      name: player.getAttr("playerName") || "",
      color: player.getAttr("playerColor") || "#ea580c",
      team: player.getAttr("team") || "my",
      initialPlayer: !!player.getAttr("initialPlayer"),
      initialNumber: player.getAttr("initialNumber") || null

    };

  });


  // ===================================
  // コートごとの状態を別々に保存
  // ===================================

  return {

    currentCourt: currentCourt,

    roster: roster,

    courtStates: {

      full: serializeCourtState(courtStates.full),
      half: serializeCourtState(courtStates.half)

    },

    updatedAt: Date.now()

  };

}


// ===================================
// 現在の状態をFirebaseへ保存
// ===================================

function saveBoardSyncData() {

  if (applyingRemoteBoard || !boardSyncStarted) return;

  const data = getBoardSyncData();

  boardRef.set(data).catch(error => {
    console.error("作戦盤の同期保存エラー:", error);
  });

}


// ===================================
// 短時間の連続操作をまとめて同期
// ===================================

function scheduleBoardSync() {

  if (applyingRemoteBoard || !boardSyncStarted) return;

  clearTimeout(boardSyncTimer);

  boardSyncTimer = setTimeout(() => {
    saveBoardSyncData();
  }, 80);

}


// ===================================
// Firebaseから受け取った状態を反映
// ===================================

function applyBoardSyncData(data) {

  if (!data) return;


  // 選手をドラッグ中なら反映を一時停止
  const isAnyPlayerDragging = players.some(player =>
    player.isDragging()
  );

  if (isAnyPlayerDragging) {
    return;
  }


  applyingRemoteBoard = true;

  try {

    // ===================================
    // 新形式のデータを取得
    // ===================================

    const remoteRoster = data.roster || {};
    const remoteIds = new Set(Object.keys(remoteRoster));

    const oldCourt = currentCourt;

    const nextCourt =
      data.currentCourt === "half" ? "half" : "full";


    // ===================================
    // Firebaseに存在しない選手を削除
    // ===================================

    players.slice().forEach(player => {

      const syncId = player.getAttr("syncId");

      if (syncId && !remoteIds.has(syncId)) {

        myBenchPlayers = myBenchPlayers.filter(
          p => p !== player
        );

        enemyBenchPlayers = enemyBenchPlayers.filter(
          p => p !== player
        );

        players = players.filter(
          p => p !== player
        );

        if (selectedPlayer === player) {
          selectedPlayer = null;
        }

        if (player.getAttr("initialPlayer")) {

          const number = player.getAttr("initialNumber");
          const team = player.getAttr("team");

          if (team === "my") {
            delete initialMyPlayers[number];
          } else {
            delete initialEnemyPlayers[number];
          }

        }

        player.destroy();

      }

    });


    // ===================================
    // 選手情報を共通データから復元
    // ===================================

    Object.entries(remoteRoster).forEach(([syncId, remote]) => {

      let player = players.find(
        p => p.getAttr("syncId") === syncId
      );


      // この端末に存在しない選手を作成
      if (!player) {

        const color = remote.color ||
          (remote.team === "enemy" ? "#2563eb" : "#ea580c");

        player = createPlayer(
          0,
          0,
          remote.number || "",
          remote.name || "",
          color
        );

        player.setAttr("syncId", syncId);

      }


      // 選手情報を更新
      player.setAttr(
        "playerNumber",
        String(remote.number ?? "")
      );

      player.setAttr(
        "playerName",
        String(remote.name ?? "")
      );

      player.setAttr(
        "playerColor",
        remote.color || "#ea580c"
      );

      player.setAttr(
        "team",
        remote.team || "my"
      );

      player.setAttr(
        "initialPlayer",
        !!remote.initialPlayer
      );

      player.setAttr(
        "initialNumber",
        remote.initialNumber ?? null
      );


      // 初期選手の参照も更新
      if (remote.initialPlayer && remote.initialNumber) {

        if (remote.team === "my") {
          initialMyPlayers[remote.initialNumber] = player;
        } else {
          initialEnemyPlayers[remote.initialNumber] = player;
        }

      }


      // 背番号と名前を画面に反映
      if (player.children && player.children[1]) {

        player.children[1].text(
          String(remote.number ?? "") +
          "\n" +
          String(remote.name ?? "")
        );

      }

    });


    // ===================================
    // コートごとの保存状態を更新
    // ===================================

    const remoteStates = data.courtStates || {};

    courtStates.full = remoteStates.full || null;
    courtStates.half = remoteStates.half || null;


    // ===================================
    // 表示コートを変更
    // ===================================

    currentCourt = nextCourt;


    // ===================================
    // コートが変わった場合だけ再描画
    // ===================================

    if (oldCourt !== nextCourt) {

      const nextState = courtStates[nextCourt];

      if (nextState) {

        myBenchPlayers = (nextState.myBench || [])
          .map(id => players.find(
            player => player.getAttr("syncId") === id
          ))
          .filter(Boolean);

        enemyBenchPlayers = (nextState.enemyBench || [])
          .map(id => players.find(
            player => player.getAttr("syncId") === id
          ))
          .filter(Boolean);

      }

      drawCourt();

    }


    // ===================================
    // 現在のコート状態を復元
    // ===================================

    if (courtStates[currentCourt]) {

      restoreCourtState(currentCourt);

    } else {

      // 初回データで状態がない場合は現在配置を保存
      saveCurrentCourtState();

    }


    // ===================================
    // ベンチ表示を更新
    // ===================================

    myBenchY = 100 + myBenchPlayers.length * 50;
    enemyBenchY = 100 + enemyBenchPlayers.length * 50;

    updateBenchScroll();


    // ===================================
    // 再描画
    // ===================================

    courtLayer.batchDraw();
    benchLayer.batchDraw();
    drawLayer.batchDraw();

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
