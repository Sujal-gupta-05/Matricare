-- MySQL dump 10.13  Distrib 9.6.0, for macos26.4 (arm64)
--
-- Host: localhost    Database: matricare
-- ------------------------------------------------------
-- Server version	9.6.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
SET @MYSQLDUMP_TEMP_LOG_BIN = @@SESSION.SQL_LOG_BIN;
SET @@SESSION.SQL_LOG_BIN= 0;

--
-- GTID state at the beginning of the backup 
--

SET @@GLOBAL.GTID_PURGED=/*!80000 '+'*/ 'f6e63518-fb5a-11f0-abac-16ec611f78fc:1-119';

--
-- Table structure for table `mother_profiles`
--

DROP TABLE IF EXISTS `mother_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mother_profiles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `age` int DEFAULT NULL,
  `height` decimal(5,2) DEFAULT NULL,
  `pregnancy_week` int DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `blood_group` varchar(10) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `weight` decimal(5,2) DEFAULT NULL,
  `risk_status` varchar(50) COLLATE utf8mb4_general_ci DEFAULT 'Low Risk',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `mother_profiles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mother_profiles`
--

LOCK TABLES `mother_profiles` WRITE;
/*!40000 ALTER TABLE `mother_profiles` DISABLE KEYS */;
INSERT INTO `mother_profiles` VALUES (1,1,25,162.56,3,'2027-02-09','AB+',65.00,'Low Risk','2026-06-05 05:55:41'),(3,5,21,172.00,4,'2027-02-18','B+',62.00,'Low Risk','2026-06-07 14:41:59');
/*!40000 ALTER TABLE `mother_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `risk_assessments`
--

DROP TABLE IF EXISTS `risk_assessments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `risk_assessments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `assessed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `age` tinyint DEFAULT NULL,
  `gravida` tinyint DEFAULT NULL COMMENT 'G — number of pregnancies',
  `para` tinyint DEFAULT NULL COMMENT 'P — number of births past 20 wks',
  `living` tinyint DEFAULT NULL COMMENT 'L — living children',
  `abortion` tinyint DEFAULT NULL COMMENT 'A — abortions / miscarriages',
  `death` tinyint DEFAULT NULL COMMENT 'D — child deaths',
  `systolic_bp` smallint DEFAULT NULL COMMENT 'mmHg',
  `diastolic_bp` smallint DEFAULT NULL COMMENT 'mmHg',
  `body_temp` decimal(4,1) DEFAULT NULL COMMENT '°F',
  `heart_rate` smallint DEFAULT NULL COMMENT 'bpm',
  `rr` tinyint DEFAULT NULL COMMENT 'Respiratory rate breaths/min',
  `rbs` smallint DEFAULT NULL COMMENT 'Random Blood Sugar mg/dL',
  `hb` decimal(4,1) DEFAULT NULL COMMENT 'Hemoglobin g/dL',
  `hba1c` decimal(4,2) DEFAULT NULL COMMENT 'Glycated Hemoglobin %',
  `prediction` tinyint(1) NOT NULL COMMENT '0 = No Risk, 1 = High Risk',
  `risk_label` varchar(20) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'No Risk',
  `prob_no_risk` decimal(5,2) DEFAULT NULL COMMENT '% confidence no risk',
  `prob_high_risk` decimal(5,2) DEFAULT NULL COMMENT '% confidence high risk',
  PRIMARY KEY (`id`),
  KEY `idx_user_time` (`user_id`,`assessed_at`),
  CONSTRAINT `ra_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `risk_assessments`
--

LOCK TABLES `risk_assessments` WRITE;
/*!40000 ALTER TABLE `risk_assessments` DISABLE KEYS */;
INSERT INTO `risk_assessments` VALUES (1,5,'2026-06-14 09:21:26',21,2,1,1,0,0,130,60,99.0,78,19,100,9.0,4.50,0,'No Risk',85.00,15.00),(2,5,'2026-06-14 09:23:36',21,2,1,1,0,0,130,60,99.0,72,15,102,9.0,5.00,0,'No Risk',83.00,17.00),(3,5,'2026-06-14 09:24:59',21,2,1,1,0,0,150,60,92.0,72,14,105,9.0,5.00,0,'No Risk',81.00,19.00),(4,5,'2026-06-14 14:24:51',21,2,1,1,0,0,160,69,98.0,74,14,102,10.0,5.00,0,'No Risk',91.00,9.00),(5,5,'2026-06-19 06:07:54',28,2,1,1,0,0,120,80,99.0,74,18,100,12.0,6.00,0,'No Risk',94.00,6.00),(6,5,'2026-06-19 21:26:17',28,2,1,1,0,0,120,80,98.6,76,15,99,10.0,5.00,0,'No Risk',100.00,0.00),(7,5,'2026-06-23 12:18:24',28,2,1,1,0,0,130,76,99.0,73,18,120,9.0,5.00,0,'No Risk',86.00,14.00);
/*!40000 ALTER TABLE `risk_assessments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `mobile` varchar(15) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `password` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `role` enum('mother','asha') COLLATE utf8mb4_general_ci DEFAULT 'mother',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Himani Nayyar','9872617648','$2b$10$O7TeqiDJS1K74rHGDQfp1O3mC1OCbTgm47aY/O8tSz/PCH9EBDvYm','mother','2026-06-02 07:17:35'),(5,'Sujal Gupta','9682534623','$2b$10$VfmuoNXUd1b/qDAN5DsgPewzYoib2diKYxZ/2MYvHgSgeJ8fDlyRa','mother','2026-06-07 14:29:02');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
SET @@SESSION.SQL_LOG_BIN = @MYSQLDUMP_TEMP_LOG_BIN;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-18 18:18:36
