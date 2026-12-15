# フィギュアスケート

3Dのフィギュアスケートゲーム。 https://sorafjah.github.io/skate/

- `index.html` 画面 / `game.js` 公開用にまとめたもの（直接編集しない）
- `src/skater.js` キャラ / `src/poses.js` ポーズ / `src/rink.js` リンク / `src/sound.js` 音 / `src/game.js` 進行と操作
- 直すときは `src` を編集して `npm install && npm run build`
- `src/model.js` モデル置き場（sorafjah/threejs の figure-skater.js）用。`npm run model` で figure-skater.js を作り、threejs リポジトリへコピー
