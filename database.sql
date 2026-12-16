CREATE DATABASE IF NOT EXISTS lumina_db CHARACTER SET utf8mb4;
USE lumina_db;

CREATE TABLE IF NOT EXISTS admins(
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS products(
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  old_price DECIMAL(10,2) DEFAULT NULL,
  stock INT DEFAULT 10,
  featured TINYINT(1) DEFAULT 0,
  description TEXT,
  image VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS services(
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  icon VARCHAR(10) DEFAULT '✨',
  type VARCHAR(40) DEFAULT '',
  price DECIMAL(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings(
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  service VARCHAR(120) NOT NULL,
  appointment DATETIME NOT NULL,
  status ENUM('pending','confirmed','done','cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages(
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gallery(
  id INT AUTO_INCREMENT PRIMARY KEY,
  image VARCHAR(255) NOT NULL,
  caption VARCHAR(120) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews(
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  rating TINYINT NOT NULL,
  text TEXT NOT NULL,
  approved TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings(
  skey VARCHAR(50) PRIMARY KEY,
  svalue TEXT
);

INSERT INTO settings(skey,svalue) VALUES
('shop_name','Glamour Touch'),
('tagline','Beauty Studio'),
('slogans','Glow Beyond Limits|Beauty, Reimagined|Where Style Meets Science|Your Glow, Our Passion|Be Bold. Be Beautiful.'),
('hero_title','Beauty,'),
('hero_highlight','Reimagined.'),
('hero_text','Premium cosmetics and a next-gen beauty studio. Glow with products and services crafted for the future you.'),
('about_text','We are a modern beauty destination that blends authentic cosmetics with expert studio care. Every product is handpicked, every service is delivered by trained professionals, and every visit is designed to make you feel confident and radiant.'),
('phone','+977 9808569506'),
('whatsapp','9779808569506'),
('email','hello@glamourtouch.com'),
('address','Your Address, City'),
('hours','Open daily 9:00 AM – 8:00 PM'),
('instagram','https://www.instagram.com/glamourtouchbeautystudio2071/'),
('facebook','https://www.facebook.com/profile.php?id=100063565281732'),
('tiktok','https://www.tiktok.com/@glamourtouchbeautystudio'),
('youtube',''),
('twitter',''),
('color1','#ff6fb1'),
('color2','#b388ff'),
('color3','#e8468f'),
('logo','') ON DUPLICATE KEY UPDATE skey=VALUES(skey);

INSERT INTO services(name,icon,type,price) VALUES
('Haircut & Styling','💇‍♀️','Hair',800),
('Hair Coloring','🎨','Hair',3000),
('Facial Glow Treatment','🧖‍♀️','Skin',1500),
('Bridal Makeup','👰','Makeup',12000),
('Manicure','💅','Nails',700),
('Pedicure','🦶','Nails',900),
('Threading','🧵','Skin',100),
('Waxing','✨','Skin',1200),
('Hair Spa','🌿','Hair',2000),
('Party Makeup','💄','Makeup',3500),
('Straight Cut','✂️','Hair Cutting',150),
('U & V Cut','✂️','Hair Cutting',250),
('Step Cut','✂️','Hair Cutting',350),
('Layer Cut','✂️','Hair Cutting',450),
('Feather Cut','✂️','Hair Cutting',350),
('Butterfly Cut','✂️','Hair Cutting',450),
('Rihanna Cut','✂️','Hair Cutting',350),
('Thigh Cut','✂️','Hair Cutting',200),
('Half Saggy Cut','✂️','Hair Cutting',150),
('Full Saggy Cut','✂️','Hair Cutting',350);

INSERT INTO products(name,category,price,old_price,stock,featured,description) VALUES
('Glow Vitamin C Serum','Skincare',1800,2200,15,1,'Brightens and evens skin tone.'),
('Velvet Matte Lipstick','Makeup',650,NULL,30,1,'Long-lasting rich colour.'),
('Argan Hair Oil','Haircare',950,1100,4,0,'Deep nourishment and shine.'),
('Neon Nights Perfume','Fragrance',2800,NULL,8,1,'Bold, modern, unforgettable.'),
('Hydra Gel Moisturiser','Skincare',1200,NULL,20,0,'48-hour lightweight hydration.'),
('Gel Nail Polish Set','Nails',899,1199,0,0,'Salon-finish colours at home.');