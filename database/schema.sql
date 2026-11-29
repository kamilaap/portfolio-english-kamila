CREATE DATABASE IF NOT EXISTS my_learning_journey
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE my_learning_journey;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  student_id VARCHAR(50) DEFAULT '',
  class VARCHAR(50) DEFAULT '',
  study_program VARCHAR(150) DEFAULT '',
  campus VARCHAR(150) DEFAULT '',
  bio TEXT,
  photo VARCHAR(255) DEFAULT '',
  interests TEXT,
  skills TEXT,
  learning_goals TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO profiles (full_name, student_id, class, study_program, campus, bio, interests, skills, learning_goals)
SELECT 'Kamila Putri Herlambang', '', 'D3 TI 2C', 'Diploma in Informatics Engineering', '',
'Hi! I am an Informatics Engineering student who enjoys learning technology and exploring creative ideas.',
'Technology, Creative Writing, Communication', 'HTML, CSS, JavaScript, PHP',
'Improve my programming skills and build meaningful projects.'
WHERE NOT EXISTS (SELECT 1 FROM profiles);

CREATE TABLE IF NOT EXISTS materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  meeting VARCHAR(80) DEFAULT '',
  file_url VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  due_date DATE NULL,
  status VARCHAR(50) DEFAULT 'Pending',
  file_url VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS group_work (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  members TEXT,
  status VARCHAR(50) DEFAULT 'In Progress',
  file_url VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS post_tests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  score VARCHAR(30) DEFAULT '',
  completed_at DATE NULL,
  file_url VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS reflections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT,
  meeting VARCHAR(80) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS gallery (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  image_url VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Multiple attachments for materials, assignments, group work, and post tests.
CREATE TABLE IF NOT EXISTS content_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  content_id INT NOT NULL,
  content_type VARCHAR(40) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(120) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_content_files_content_type_id (content_type, content_id)
);
