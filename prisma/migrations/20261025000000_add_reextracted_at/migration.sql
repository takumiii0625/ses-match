-- 再抽出(reextract)の試行済みマーク。一度でもAI再抽出を試みたら立て、埋まらないレコードを
-- 実行のたびにLLM再送しないためのスキップ元にする（コスト削減）。プロンプト変更で再実行したい
-- 場合はこの列をNULLに戻してから流す運用。
ALTER TABLE "Talent" ADD COLUMN "reextractedAt" TIMESTAMP(3);
ALTER TABLE "Project" ADD COLUMN "reextractedAt" TIMESTAMP(3);
