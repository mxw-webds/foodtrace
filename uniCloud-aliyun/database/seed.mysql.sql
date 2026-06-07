INSERT INTO shops (id, city_code, name, address, lng, lat, cover_image_key, avg_price, status)
VALUES
  (1, 'hangzhou', '晴坡小馆', '青芝坞 18 号', 120.129600, 30.268400, 'shops/qingpo-cover.png', 38.00, 'active'),
  (2, 'hangzhou', '云边豆花铺', '曙光路 77 号', 120.143200, 30.255800, 'shops/yunbian-cover.png', 24.00, 'active'),
  (3, 'hangzhou', '草地烤饼', '玉泉路 9 号', 120.124900, 30.263100, 'shops/caodi-cover.png', 18.00, 'active');

INSERT INTO foods (shop_id, name, description, cover_image_key, status)
VALUES
  (1, '手作拌面', '芝麻香气足，适合拍照打卡。', 'foods/banmian.png', 'active'),
  (2, '薄荷豆花', '清爽轻甜，夏天友好。', 'foods/douhua.png', 'active'),
  (3, '葱香烤饼', '外层酥脆，适合作为早餐。', 'foods/kaobing.png', 'active');

INSERT INTO tags (id, name, color)
VALUES
  (1, '早餐', '#35b985'),
  (2, '小吃', '#35b985'),
  (3, '适合拍照', '#22a6d6');

INSERT INTO shop_tags (shop_id, tag_id)
VALUES
  (1, 2), (1, 3),
  (2, 2), (2, 3),
  (3, 1), (3, 2);

INSERT INTO shop_rating_stats (shop_id, rating_count, avg_rating, checkin_count, last_checkin_at)
VALUES
  (1, 88, 4.80, 128, NOW()),
  (2, 64, 4.70, 96, NOW()),
  (3, 41, 4.50, 72, NOW());
