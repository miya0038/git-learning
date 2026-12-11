// ===================================
// KonvaのStageを作成
// ===================================

// 作戦盤全体の幅
const stageWidth = 2150;

// 作戦盤全体の高さ
const stageHeight = 950;

// Konvaの描画領域を作成
const stage = new Konva.Stage({
    container: 'container',
    width: document.getElementById('container').clientWidth,
    height: document.getElementById('container').clientHeight
});




// ベンチ部分の幅
const benchWidth = 70;

// 表示サイズに合わせる倍率と余白
let boardScale = 1;
let boardOffsetX = 0;
let boardOffsetY = 0;

// コート画像だけの位置調整
const courtOffsetX = 0;
const courtOffsetY = 50;

// 作戦線を保存する配列
let lines = [];


// ===================================
// レイヤー作成
// ===================================

// コート上の選手・ベンチ枠を描画するレイヤー
const courtLayer = new Konva.Layer();

// ベンチの控え選手を描画するレイヤー
const benchLayer = new Konva.Layer();

// 作戦線・消しゴムを描画するレイヤー
const drawLayer = new Konva.Layer();

// レイヤーをステージに追加
stage.add(courtLayer);
stage.add(benchLayer);
stage.add(drawLayer);

// ===================================
// PC・iPad画面に合わせて作戦盤を縮尺調整
// 座標系は 1930 × 950 のまま維持する
// ===================================
function resizeBoard() {
    const container = document.getElementById("container");
    console.log("resizeBoard実行");
    console.log("画面領域:", container.clientWidth, container.clientHeight);
    // console.log("作戦盤の倍率:", boardScale);
    //console.log("コート画像のサイズ:", fullCourtImage.naturalWidth, fullCourtImage.naturalHeight);
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // 元のコートサイズに対する倍率
    const boardScale = Math.min(
        containerWidth / stageWidth,
        containerHeight / stageHeight
    ) * 1.1;

    // 作戦盤の表示位置を計算
    boardOffsetX = (containerWidth - stageWidth * boardScale) / 2;
    boardOffsetY = (containerHeight - stageHeight * boardScale) / 2;



    // ステージ自体は表示領域に合わせる
    stage.width(containerWidth);
    stage.height(containerHeight);

    // コート・選手・ベンチ・描画を同じ倍率にする
    [courtLayer, benchLayer, drawLayer].forEach(layer => {
        layer.scale({
            x: boardScale,
            y: boardScale
        });

        layer.position({
            x: boardOffsetX,
            y: boardOffsetY
        });

        layer.batchDraw();
    });

    stage.batchDraw();
}

resizeBoard();

window.addEventListener("resize", resizeBoard);

// ===================================
// マウス・タッチの座標を取得
// ===================================
function getBoardPointerPosition() {

    // マウスの現在位置を取得
    const pointer = stage.getPointerPosition();

    // 位置を取得できない場合
    if (!pointer) {
        return null;
    }

    // 画面上の座標を作戦盤上の座標に変換
    return {
        x: (pointer.x - boardOffsetX) / boardScale,
        y: (pointer.y - boardOffsetY) / boardScale
    };
}

// コート画像の読み込み完了後に描画
window.addEventListener("load", function () {
    drawCourt();
});

// ===================================
// データ
// ===================================

// 現在選択されているスポーツ
// basketball = バスケットボール
let currentSport = "basketball";

// 現在表示しているコート
// full = オールコート
// half = ハーフコート
let currentCourt = "full";

// オールコート用のコマ位置
let fullCourtPositions = [];

// ハーフコート用のコマ位置
let halfCourtPositions = [];

// ===================================
// コートごとの状態を保存
// ===================================

const courtStates = {
    full: null,
    half: null
};

// 作成された選手を保存する配列
let players = [];

// 作成されたボールを保存する変数
let ball = null;

// Undoで使用する移動履歴
let history = [];

// フォーメーション保存データ
let formations = [];

// 録画した選手の動きを保存する配列
let recordings = [];

// 録画中かどうかを管理
let isRecording = false;

// 現在選択されている選手
let selectedPlayer = null;

// 線描画モードがONかどうか
let drawMode = false;

// 消しゴムモードがONかどうか
let eraseMode = false;


// ===================================
// 選手移動開始時の座標
// ===================================

// 移動開始時のX座標
let startX = 0;

// 移動開始時のY座標
let startY = 0;


// ===================================
// ベンチ関連のデータ
// ===================================

// 味方ベンチのY座標
let myBenchY = 100;

// 相手ベンチのY座標
let enemyBenchY = 100;

// 味方の控え選手を保存
let myBenchPlayers = [];

// 相手の控え選手を保存
let enemyBenchPlayers = [];

// 味方ベンチの表示開始位置
let myBenchStart = 0;

// 相手ベンチの表示開始位置
let enemyBenchStart = 0;

// ベンチに一度に表示する選手数
const visibleCount = 15;

// コート上の選手かを、ベンチ配列を基準に判定する
function isPlayerOnBench(player) {
    return myBenchPlayers.includes(player) || enemyBenchPlayers.includes(player);
}

function isPointInsideCourt(x, y) {
    return x > 270 && x < 1880 && y >= 0 && y <= stageHeight;
}

function getCourtPlayerCount(team) {
    return players.filter(player =>
        !isPlayerOnBench(player) &&
        player.getAttr("team") === team
    ).length;
}


// ===================================
// スポーツ設定
// ===================================

const sportSettings = {

    // バスケットボールの設定
    basketball: {

        // コート上に配置する選手数
        playerCount: 5,

        // 味方選手の色
        color: "#ea580c"

    }

};



// ===================================
// 選手生成処理
// 指定された座標に選手を作成する
//
// x      : X座標
// y      : Y座標
// number : 背番号
// name   : 選手名
// color  : チームカラー
// ===================================

function createPlayer(x, y, number, name, color) {

    // ===================================
    // 選手グループを作成
    // ===================================

    const group = new Konva.Group({

        // 選手のX座標
        x: x,

        // 選手のY座標
        y: y,

        // ドラッグ可能にする
        draggable: true

    });

    // Firebase同期用のIDと選手情報を保存
    group.setAttr("syncId", createBoardSyncId());
    group.setAttr("playerNumber", String(number));
    group.setAttr("playerName", String(name));
    group.setAttr("playerColor", color);

    // 選手ごとの初期位置を保存
    group.setAttr("initialX", x);
    group.setAttr("initialY", y);

    // 選手のチーム・初期選手かどうかを記録
    group.setAttr("team", color === "#ea580c" ? "my" : "enemy");
    group.setAttr("initialPlayer", false);
    group.setAttr("initialNumber", number);


    // 選手の円の大きさ
    const size = 27;


    // ===================================
    // 選手の丸を作成
    // ===================================

    const circle = new Konva.Circle({

        // 円の半径
        radius: size,

        // チームカラーを設定
        fill: color

    });


    // ===================================
    // 背番号・名前を表示
    // ===================================

    const text = new Konva.Text({

        // 背番号と名前を2行で表示
        text: number + "\n" + name,

        // 文字サイズ
        fontSize: 15,

        // 文字色
        fill: "white",

        // 中央揃え
        align: "center",

        // テキストの幅
        width: size * 2,

        // X座標
        x: 0,

        // Y座標
        y: 0

    });


    // テキストの中央位置を調整
    text.offsetX(size);

    // テキストの縦位置を調整
    text.offsetY(15);


    // ===================================
    // グループへ追加
    // ===================================

    // 選手の丸をグループへ追加
    group.add(circle);

    // 背番号・名前をグループへ追加
    group.add(text);




    // ===================================
    // 選手クリック時の処理
    // ===================================

    group.on("click", () => {

        // 以前選択していた選手の枠線を消す
        players.forEach(p => {

            p.children[0].stroke(null);

        });


        // クリックした選手を選択状態にする
        selectedPlayer = group;


        // 選択中の選手に黄色い枠線を付ける
        circle.stroke("yellow");

        // 枠線の太さを設定
        circle.strokeWidth(4);


        // コートを再描画
        courtLayer.draw();

    });

    // ===================================
    // 選手を右クリックしたときの処理
    // 文字を編集する
    // ===================================

    group.on("contextmenu", (e) => {

        // ブラウザの右クリックメニューを表示しない
        e.evt.preventDefault();


        // ===================================
        // 背番号を入力
        // ===================================

        const newNumber = prompt(
            "新しい背番号を入力してください",
            number
        );

        // キャンセルされた場合は終了
        if (newNumber === null) {
            return;
        }


        // ===================================
        // 名前を入力
        // ===================================

        const newName = prompt(
            "新しい名前を入力してください",
            name
        );

        // キャンセルされた場合は終了
        if (newName === null) {
            return;
        }


        // ===================================
        // 文字を変更
        // ===================================

        text.text(
            newNumber + "\n" + newName
        );

        // Firebase同期用の選手情報も更新
        group.setAttr("playerNumber", String(newNumber));
        group.setAttr("playerName", String(newName));
        number = newNumber;
        name = newName;
        scheduleBoardSync();


        // ===================================
        // 画面を更新
        // ===================================

        courtLayer.draw();

    });


    // ===================================
    // 選手の移動開始時
    // ===================================
    group.on("dragstart", () => {

        // ドラッグ開始位置を保存
        startX = group.x();
        startY = group.y();

        // Undo用の履歴を保存
        history.push({
            player: group,
            x: startX,
            y: startY
        });

        // 録画中なら開始位置を記録
        if (isRecording) {
            recordings.push({
                player: group,
                x: startX,
                y: startY,
                time: Date.now()
            });
        }
    });


    // ===================================
    // 選手の移動中
    // ===================================
    group.on("dragmove", () => {

        // ドラッグ中の位置をFirebaseへ送信（短い間隔でまとめて送信）
        scheduleBoardSync();

        if (isRecording) {
            recordings.push({
                player: group,
                x: group.x(),
                y: group.y(),
                time: Date.now()
            });
        }
    });


    // ===================================
    // 選手の移動終了時
    // ===================================
    group.on("dragend", () => {

        const endX = group.x();
        const endY = group.y();


        // ===================================
        // コート上の選手数を確認
        // ===================================

        // ドラッグ開始時にベンチにいたか確認
        const wasMyBench = myBenchPlayers.includes(group);
        const wasEnemyBench = enemyBenchPlayers.includes(group);

        // コート上にいる選手だけを数える
        const courtPlayers = players.filter(player =>
            !isPlayerOnBench(player)
        );




        // ===================================
        // 選手同士の交換相手を探す
        // ===================================
        let targetPlayer = null;

        for (const other of players) {

            if (other === group) continue;

            // 相手選手がベンチにいるか確認
            const otherIsMyBench = myBenchPlayers.includes(other);
            const otherIsEnemyBench = enemyBenchPlayers.includes(other);
            const otherIsBench = otherIsMyBench || otherIsEnemyBench;

            // ベンチからコートへ移動する場合
            if (wasMyBench || wasEnemyBench) {

                // ベンチ同士では交換しない
                if (otherIsBench) continue;

                // 同じチームのコート選手だけを対象にする
                if (wasMyBench && other.getAttr("team") !== "my") continue;
                if (wasEnemyBench && other.getAttr("team") !== "enemy") continue;

            } else {

                // コートからベンチへ移動する場合
                // ベンチ選手だけを交換対象にする
                if (!otherIsBench) continue;

                // 同じチームのベンチ選手だけを対象にする
                if (
                    group.getAttr("team") === "my" &&
                    !otherIsMyBench
                ) continue;

                if (
                    group.getAttr("team") === "enemy" &&
                    !otherIsEnemyBench
                ) continue;
            }

            const dx = endX - other.x();
            const dy = endY - other.y();

            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 50) {
                targetPlayer = other;
                break;
            }
        }


        // ===================================
        // 10人制限
        // 交換相手がいない場合だけ判定する
        // ===================================

        const isMovingFromBench =
            (wasMyBench && isPointInsideCourt(endX, endY)) ||
            (wasEnemyBench && isPointInsideCourt(endX, endY));

        const enteringTeam = wasMyBench
            ? "my"
            : wasEnemyBench
                ? "enemy"
                : null;

        if (
            !targetPlayer &&
            isMovingFromBench &&
            (
                courtPlayers.length >= 10 ||
                (enteringTeam && getCourtPlayerCount(enteringTeam) >= 5)
            )
        ) {
            group.position({
                x: startX,
                y: startY
            });

            alert("コート上には最大10人までしか配置できません。");

            updateBenchScroll();
            courtLayer.batchDraw();
            benchLayer.batchDraw();

            return;
        }



        // 録画中なら終了位置を記録
        if (isRecording) {
            recordings.push({
                player: group,
                x: endX,
                y: endY,
                time: Date.now()
            });
        }




        // ===================================
        // 交換処理
        // ===================================

        // ===================================
        // 交換処理
        // ===================================
        if (targetPlayer) {

            const otherX = targetPlayer.x();
            const otherY = targetPlayer.y();

            // 交換相手が元々どちらのベンチにいたか記録
            const targetWasMyBench = myBenchPlayers.includes(targetPlayer);
            const targetWasEnemyBench = enemyBenchPlayers.includes(targetPlayer);


            // ===================================
            // 交換相手の元のベンチ情報を記録
            // ===================================

            // コートからベンチへ移動する場合、
            // コートに出てくるベンチ選手にも元の所属を記録する
            if (targetWasMyBench) {
                targetPlayer.setAttr("resetBenchTeam", "my");
            }

            if (targetWasEnemyBench) {
                targetPlayer.setAttr("resetBenchTeam", "enemy");
            }

            // ベンチからコートへ入った選手の元のベンチを記録
            if (wasMyBench) {
                group.setAttr("resetBenchTeam", "my");
            } else if (wasEnemyBench) {
                group.setAttr("resetBenchTeam", "enemy");
            }

            // 追加選手のリセット位置を保存
            if (
                !group.getAttr("initialPlayer") &&
                (wasMyBench || wasEnemyBench) &&
                group.getAttr("resetX") === undefined
            ) {
                group.setAttr("resetX", otherX);
                group.setAttr("resetY", otherY);
            }

            // ドラッグした選手を交換相手の位置へ移動
            group.position({
                x: otherX,
                y: otherY
            });

            // 交換相手をドラッグ開始位置へ移動
            targetPlayer.position({
                x: startX,
                y: startY
            });

            // 両選手をベンチ配列から一度削除
            myBenchPlayers = myBenchPlayers.filter(p => p !== group);
            enemyBenchPlayers = enemyBenchPlayers.filter(p => p !== group);

            myBenchPlayers = myBenchPlayers.filter(p => p !== targetPlayer);
            enemyBenchPlayers = enemyBenchPlayers.filter(p => p !== targetPlayer);

            // ベンチからコートへ移動した場合
            if (wasMyBench) {
                myBenchPlayers.push(targetPlayer);

            } else if (wasEnemyBench) {
                enemyBenchPlayers.push(targetPlayer);

            }

            // コートからベンチへ移動した場合
            else if (targetWasMyBench) {
                myBenchPlayers.push(group);

            } else if (targetWasEnemyBench) {
                enemyBenchPlayers.push(group);
            }
            // ===================================
            // 選手の所属レイヤーを切り替える
            // ===================================

            // ベンチからコートへ移動した場合
            if (wasMyBench || wasEnemyBench) {
                group.moveTo(courtLayer);
                targetPlayer.moveTo(benchLayer);
            }

            // コートからベンチへ移動した場合
            else if (targetWasMyBench || targetWasEnemyBench) {
                group.moveTo(benchLayer);
                targetPlayer.moveTo(courtLayer);
            }
        } else {

            // ===================================
            // ベンチ・コート間の移動処理
            // ===================================

            // ドラッグ終了位置がコート内か確認
            const isInsideCourt = isPointInsideCourt(endX, endY);

            if (wasMyBench && isInsideCourt) {
                myBenchPlayers = myBenchPlayers.filter(
                    p => p !== group
                );

                // ベンチレイヤーからコートレイヤーへ移動
                group.moveTo(courtLayer);

                // ドラッグ終了位置を維持
                group.position({
                    x: endX,
                    y: endY
                });
            }

            if (wasEnemyBench && isInsideCourt) {
                enemyBenchPlayers = enemyBenchPlayers.filter(
                    p => p !== group
                );

                // ベンチレイヤーからコートレイヤーへ移動
                group.moveTo(courtLayer);

                // ドラッグ終了位置を維持
                group.position({
                    x: endX,
                    y: endY
                });
            }


            // ===================================
            // コートからベンチへ移動した場合
            // ===================================

            if (!wasMyBench && !wasEnemyBench) {

                // 味方選手が味方ベンチに移動した場合
                if (
                    group.getAttr("team") === "my" &&
                    endX < 270
                ) {
                    if (!myBenchPlayers.includes(group)) {
                        myBenchPlayers.push(group);
                    }
                }

                // 相手選手が相手ベンチに移動した場合
                if (
                    group.getAttr("team") === "enemy" &&
                    endX > 1880
                ) {
                    if (!enemyBenchPlayers.includes(group)) {
                        enemyBenchPlayers.push(group);
                    }
                }
            }

            // ===================================
            // 追加選手の最初のコート位置を保存
            // ===================================

            const isOnBench =
                myBenchPlayers.includes(group) ||
                enemyBenchPlayers.includes(group);

            if (
                !group.getAttr("initialPlayer") &&
                !isOnBench &&
                group.getAttr("resetX") === undefined
            ) {
                group.setAttr("resetX", endX);
                group.setAttr("resetY", endY);
            }
        }

        // ベンチの位置を更新
        updateBenchScroll();

        // 移動・選手交換後の状態をFirebaseへ送信
        scheduleBoardSync();

        // 再描画
        courtLayer.batchDraw();
        benchLayer.batchDraw();
    });



    // ===================================
    // レイヤーへ追加
    // ===================================

    courtLayer.add(group);


    // ===================================
    // 配列へ保存
    // ===================================

    players.push(group);

    // ===================================
    // 作成した選手を返す
    // ===================================

    return group;

}

// ===================================
// コートの何もない場所をクリックしたら選択解除
// ===================================
stage.on("click", (e) => {

    // コマをクリックした場合は解除しない
    if (e.target === stage) {

        if (selectedPlayer) {
            selectedPlayer.children[0].stroke(null);
            selectedPlayer = null;
            courtLayer.draw();
        }

    }
});
