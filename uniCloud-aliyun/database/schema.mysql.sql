CREATE TABLE users (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  openid VARCHAR(64) NOT NULL UNIQUE,
  unionid VARCHAR(64) NULL,
  nickname VARCHAR(80) NULL,
  avatar_url VARCHAR(512) NULL,
  bio VARCHAR(255) NULL,
  city_code VARCHAR(32) NULL,
  trust_score DECIMAL(5, 2) NOT NULL DEFAULT 60.00,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_users_city_status (city_code, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_follows (
  follower_id BIGINT UNSIGNED NOT NULL,
  following_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (follower_id, following_id),
  KEY idx_user_follows_following (following_id, created_at),
  CONSTRAINT fk_user_follows_follower FOREIGN KEY (follower_id) REFERENCES users(id),
  CONSTRAINT fk_user_follows_following FOREIGN KEY (following_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE shops (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  city_code VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL,
  district VARCHAR(80) NULL,
  lng DECIMAL(10, 6) NOT NULL,
  lat DECIMAL(10, 6) NOT NULL,
  cover_image_key VARCHAR(255) NULL,
  avg_price DECIMAL(8, 2) NULL,
  phone VARCHAR(40) NULL,
  opening_hours VARCHAR(255) NULL,
  source VARCHAR(30) NOT NULL DEFAULT 'user_created',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_shops_city_status (city_code, status),
  KEY idx_shops_geo_status (lat, lng, status),
  KEY idx_shops_name_city (city_code, name),
  CONSTRAINT fk_shops_created_by FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE foods (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  shop_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  cover_image_key VARCHAR(255) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_foods_shop (shop_id),
  KEY idx_foods_name (name),
  CONSTRAINT fk_foods_shop FOREIGN KEY (shop_id) REFERENCES shops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tags (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(40) NOT NULL UNIQUE,
  tag_type VARCHAR(30) NOT NULL DEFAULT 'food',
  color VARCHAR(16) NOT NULL DEFAULT '#35b985',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_tags_type (tag_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE shop_tags (
  shop_id BIGINT UNSIGNED NOT NULL,
  tag_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (shop_id, tag_id),
  KEY idx_shop_tags_tag (tag_id, shop_id),
  CONSTRAINT fk_shop_tags_shop FOREIGN KEY (shop_id) REFERENCES shops(id),
  CONSTRAINT fk_shop_tags_tag FOREIGN KEY (tag_id) REFERENCES tags(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checkins (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  shop_id BIGINT UNSIGNED NOT NULL,
  food_id BIGINT UNSIGNED NULL,
  rating_overall DECIMAL(3, 1) NOT NULL,
  rating_taste TINYINT UNSIGNED NULL,
  rating_environment TINYINT UNSIGNED NULL,
  rating_service TINYINT UNSIGNED NULL,
  note VARCHAR(1000) NULL,
  city_code VARCHAR(32) NULL,
  address VARCHAR(255) NULL,
  lng DECIMAL(10, 6) NULL,
  lat DECIMAL(10, 6) NULL,
  visibility VARCHAR(20) NOT NULL DEFAULT 'public',
  audit_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  audit_reason VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_checkins_user_created (user_id, created_at),
  KEY idx_checkins_shop_created (shop_id, created_at),
  KEY idx_checkins_city_created (city_code, created_at),
  KEY idx_checkins_audit_created (audit_status, created_at),
  CONSTRAINT fk_checkins_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_checkins_shop FOREIGN KEY (shop_id) REFERENCES shops(id),
  CONSTRAINT fk_checkins_food FOREIGN KEY (food_id) REFERENCES foods(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checkin_images (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  checkin_id BIGINT UNSIGNED NOT NULL,
  oss_key VARCHAR(255) NOT NULL,
  thumb_oss_key VARCHAR(255) NULL,
  width INT UNSIGNED NULL,
  height INT UNSIGNED NULL,
  size_bytes INT UNSIGNED NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  audit_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  audit_reason VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_checkin_images_checkin (checkin_id, sort_order),
  KEY idx_checkin_images_audit (audit_status, created_at),
  CONSTRAINT fk_checkin_images_checkin FOREIGN KEY (checkin_id) REFERENCES checkins(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checkin_foods (
  checkin_id BIGINT UNSIGNED NOT NULL,
  food_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (checkin_id, food_id),
  KEY idx_checkin_foods_food (food_id),
  CONSTRAINT fk_checkin_foods_checkin FOREIGN KEY (checkin_id) REFERENCES checkins(id),
  CONSTRAINT fk_checkin_foods_food FOREIGN KEY (food_id) REFERENCES foods(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checkin_tags (
  checkin_id BIGINT UNSIGNED NOT NULL,
  tag_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (checkin_id, tag_id),
  KEY idx_checkin_tags_tag (tag_id, checkin_id),
  CONSTRAINT fk_checkin_tags_checkin FOREIGN KEY (checkin_id) REFERENCES checkins(id),
  CONSTRAINT fk_checkin_tags_tag FOREIGN KEY (tag_id) REFERENCES tags(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE likes (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  checkin_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_likes_user_checkin (user_id, checkin_id),
  KEY idx_likes_checkin_created (checkin_id, created_at),
  CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_likes_checkin FOREIGN KEY (checkin_id) REFERENCES checkins(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE comments (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  shop_id BIGINT UNSIGNED NOT NULL,
  checkin_id BIGINT UNSIGNED NULL,
  rating TINYINT UNSIGNED NULL,
  content VARCHAR(1000) NOT NULL,
  audit_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  audit_reason VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_comments_shop_created (shop_id, created_at),
  KEY idx_comments_checkin_created (checkin_id, created_at),
  KEY idx_comments_audit (audit_status, created_at),
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_comments_shop FOREIGN KEY (shop_id) REFERENCES shops(id),
  CONSTRAINT fk_comments_checkin FOREIGN KEY (checkin_id) REFERENCES checkins(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE favorites (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  shop_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_favorites_user_shop (user_id, shop_id),
  KEY idx_favorites_user_created (user_id, created_at),
  KEY idx_favorites_shop_created (shop_id, created_at),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_favorites_shop FOREIGN KEY (shop_id) REFERENCES shops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE shop_rating_stats (
  shop_id BIGINT UNSIGNED PRIMARY KEY,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  avg_rating DECIMAL(3, 2) NOT NULL DEFAULT 0,
  checkin_count INT UNSIGNED NOT NULL DEFAULT 0,
  favorite_count INT UNSIGNED NOT NULL DEFAULT 0,
  like_count INT UNSIGNED NOT NULL DEFAULT 0,
  trend_score DECIMAL(8, 3) NOT NULL DEFAULT 0,
  last_checkin_at DATETIME NULL,
  refreshed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_shop_rating_stats_score (avg_rating, rating_count),
  KEY idx_shop_rating_stats_trend (trend_score, refreshed_at),
  CONSTRAINT fk_shop_rating_stats_shop FOREIGN KEY (shop_id) REFERENCES shops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE city_rankings (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  city_code VARCHAR(32) NOT NULL,
  ranking_type VARCHAR(32) NOT NULL,
  shop_id BIGINT UNSIGNED NOT NULL,
  rank_no INT UNSIGNED NOT NULL,
  score DECIMAL(8, 3) NOT NULL,
  reason VARCHAR(120) NULL,
  refreshed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_city_rankings (city_code, ranking_type, rank_no),
  KEY idx_city_rankings_shop (shop_id),
  CONSTRAINT fk_city_rankings_shop FOREIGN KEY (shop_id) REFERENCES shops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE search_logs (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  city_code VARCHAR(32) NULL,
  keyword VARCHAR(120) NOT NULL,
  result_type VARCHAR(30) NULL,
  target_id BIGINT UNSIGNED NULL,
  clicked TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_search_logs_keyword_created (keyword, created_at),
  KEY idx_search_logs_city_created (city_code, created_at),
  CONSTRAINT fk_search_logs_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
