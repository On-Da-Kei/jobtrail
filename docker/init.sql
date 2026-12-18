-- テスト専用のDB。開発用DB(jobtrail)のデータをテストで消さないために分ける
CREATE DATABASE jobtrail_test OWNER jobtrail;

-- E2E テスト専用のDB。ブラウザ操作のテストが作るゲストを、ほかの DB に入れないために分ける
-- （既にボリュームがある場合は初回起動ではないので、手で CREATE DATABASE jobtrail_e2e OWNER jobtrail; を実行する）
CREATE DATABASE jobtrail_e2e OWNER jobtrail;
