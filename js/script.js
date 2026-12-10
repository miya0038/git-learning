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

// 用のコマ位置
let fullCourtPositions = [];

// ハーフコート用のコマ位置
let halfCourtPositions = [];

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
            !myBenchPlayers.includes(player) &&
            !enemyBenchPlayers.includes(player)
        );

        console.log("===== ベンチ交換判定 =====");
        console.log("操作選手:", group.getAttr("playerNumber"));
        console.log("操作選手の位置:", group.x(), group.y());
        // ===================================
        // 選手同士の交換相手を探す
        // ===================================
        let targetPlayer = null;
        let nearestDistance = 50;

        for (const other of players) {

            if (other === group) continue;

            const dx = endX - other.x();
            const dy = endY - other.y();

            const distance = Math.sqrt(dx * dx + dy * dy);

            // 最も近い選手を交換相手にする
            if (distance < nearestDistance) {

                nearestDistance = distance;
                targetPlayer = other;

            }
        }

        if (targetPlayer) {
            console.log(
                "交換相手:",
                targetPlayer.getAttr("playerNumber"),
                "距離:",
                nearestDistance
            );
        }


        // ===================================
        // 10人制限
        // 味方5人・相手5人・合計10人
        // ===================================

        // コート上の味方選手数
        const myCourtPlayers = players.filter(player =>
            player.getAttr("team") === "my" &&
            !myBenchPlayers.includes(player) &&
            !enemyBenchPlayers.includes(player)
        );

        // コート上の相手選手数
        const enemyCourtPlayers = players.filter(player =>
            player.getAttr("team") === "enemy" &&
            !myBenchPlayers.includes(player) &&
            !enemyBenchPlayers.includes(player)
        );

        // ベンチからコートへ移動するか確認
        const isMovingFromBench =
            (wasMyBench && endX > 270) ||
            (wasEnemyBench && endX < 1900);

        // チームごとの人数制限
        const isTeamLimitReached =
            (wasMyBench && myCourtPlayers.length >= 5) ||
            (wasEnemyBench && enemyCourtPlayers.length >= 5);

        // 合計人数制限
        const isTotalLimitReached =
            myCourtPlayers.length + enemyCourtPlayers.length >= 10;

        // 人数制限を確認
        if (
            !targetPlayer &&
            isMovingFromBench &&
            (isTeamLimitReached || isTotalLimitReached)
        ) {
            group.position({
                x: startX,
                y: startY
            });

            alert("コート上には味方5人・相手5人の合計10人までしか配置できません。");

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



        console.log("===== ベンチ交換後の配列 =====");

        console.log(
            "味方ベンチの順番:",
            myBenchPlayers.map(p => p.getAttr("playerNumber"))
        );

        console.log(
            "味方ベンチの座標:",
            myBenchPlayers.map(p => ({
                number: p.getAttr("playerNumber"),
                x: p.x(),
                y: p.y()
            }))
        );

        // ===================================
        // 交換前のベンチ配列を確認
        // ===================================
        console.log("===== 交換前のベンチ配列 =====");

        console.log(
            "味方ベンチ:",
            myBenchPlayers.map(p => p.getAttr("playerNumber"))
        );

        console.log(
            "相手ベンチ:",
            enemyBenchPlayers.map(p => p.getAttr("playerNumber"))
        );

        // ===================================
        // 交換処理
        // ===================================
        if (targetPlayer) {
            console.log("===== 交換処理開始時の確認 =====");
            console.log("操作選手:", group.getAttr("playerNumber"));
            console.log("wasMyBench:", wasMyBench);
            console.log(
                "操作選手が味方ベンチにいるか:",
                myBenchPlayers.includes(group)
            );
            console.log(
                "味方ベンチ全員:",
                myBenchPlayers.map(p => p.getAttr("playerNumber"))
            );
            // ===================================
            // 同じベンチ内で交換する場合
            // ===================================

            if (
                wasMyBench &&
                myBenchPlayers.includes(targetPlayer)
            ) {
                const index1 = myBenchPlayers.indexOf(group);
                const index2 = myBenchPlayers.indexOf(targetPlayer);

                // ベンチ配列の順番を入れ替える
                [myBenchPlayers[index1], myBenchPlayers[index2]] =
                    [myBenchPlayers[index2], myBenchPlayers[index1]];

            } else if (
                wasEnemyBench &&
                enemyBenchPlayers.includes(targetPlayer)
            ) {
                const index1 = enemyBenchPlayers.indexOf(group);
                const index2 = enemyBenchPlayers.indexOf(targetPlayer);

                // ベンチ配列の順番を入れ替える
                [enemyBenchPlayers[index1], enemyBenchPlayers[index2]] =
                    [enemyBenchPlayers[index2], enemyBenchPlayers[index1]];

            } else {

                // ===================================
                // ベンチとコートの選手を交換する場合
                // ===================================

                const otherX = targetPlayer.x();
                const otherY = targetPlayer.y();

                if (
                    !group.getAttr("initialPlayer") &&
                    (wasMyBench || wasEnemyBench) &&
                    group.getAttr("resetX") === undefined
                ) {
                    group.setAttr("resetX", otherX);
                    group.setAttr("resetY", otherY);
                }

                group.position({
                    x: otherX,
                    y: otherY
                });

                targetPlayer.position({
                    x: startX,
                    y: startY
                });

                myBenchPlayers = myBenchPlayers.filter(
                    p => p !== group
                );

                enemyBenchPlayers = enemyBenchPlayers.filter(
                    p => p !== group
                );

                if (wasMyBench || wasEnemyBench) {
                    if (wasMyBench) {
                        myBenchPlayers.push(targetPlayer);
                    } else if (wasEnemyBench) {
                        enemyBenchPlayers.push(targetPlayer);
                    }
                } else {
                    myBenchPlayers = myBenchPlayers.filter(
                        p => p !== targetPlayer
                    );

                    enemyBenchPlayers = enemyBenchPlayers.filter(
                        p => p !== targetPlayer
                    );

                    if (wasMyBench) {
                        myBenchPlayers.push(targetPlayer);
                    } else if (wasEnemyBench) {
                        enemyBenchPlayers.push(targetPlayer);
                    }
                }
            }

        } else {


            // ===================================
            // ベンチからコートへ移動した場合
            // ===================================

            if (wasMyBench && endX > 100) {
                myBenchPlayers = myBenchPlayers.filter(
                    p => p !== group
                );
            }

            if (wasEnemyBench && endX < 1800) {
                enemyBenchPlayers = enemyBenchPlayers.filter(
                    p => p !== group
                );
            }

            // 追加選手の最初のコート位置を保存
            const isOnBench =
                myBenchPlayers.includes(group) ||
                enemyBenchPlayers.includes(group);

            // ベンチからコートへ移動した追加選手の位置を保存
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
