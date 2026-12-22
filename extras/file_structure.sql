-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: sync_db
-- ------------------------------------------------------
-- Server version	8.0.37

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

--
-- Table structure for table `accounts_customuser`
--

DROP TABLE IF EXISTS `accounts_customuser`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `accounts_customuser` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `password` varchar(128) NOT NULL,
  `last_login` datetime(6) DEFAULT NULL,
  `is_superuser` tinyint(1) NOT NULL,
  `username` varchar(150) NOT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `email` varchar(254) NOT NULL,
  `is_staff` tinyint(1) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `date_joined` datetime(6) NOT NULL,
  `role` varchar(20) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=1663 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `accounts_customuser` DISABLE KEYS */;

/*!40000 ALTER TABLE `accounts_customuser` ENABLE KEYS */;

--
-- Table structure for table `accounts_customuser_groups`
--

DROP TABLE IF EXISTS `accounts_customuser_groups`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `accounts_customuser_groups` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `customuser_id` bigint NOT NULL,
  `group_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `accounts_customuser_groups_customuser_id_group_id_c074bdcb_uniq` (`customuser_id`,`group_id`),
  KEY `accounts_customuser_groups_group_id_86ba5f9e_fk_auth_group_id` (`group_id`),
  CONSTRAINT `accounts_customuser__customuser_id_bc55088e_fk_accounts_` FOREIGN KEY (`customuser_id`) REFERENCES `accounts_customuser` (`id`),
  CONSTRAINT `accounts_customuser_groups_group_id_86ba5f9e_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `accounts_customuser_groups` DISABLE KEYS */;

/*!40000 ALTER TABLE `accounts_customuser_groups` ENABLE KEYS */;

--
-- Table structure for table `accounts_customuser_user_permissions`
--

DROP TABLE IF EXISTS `accounts_customuser_user_permissions`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `accounts_customuser_user_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `customuser_id` bigint NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `accounts_customuser_user_customuser_id_permission_9632a709_uniq` (`customuser_id`,`permission_id`),
  KEY `accounts_customuser__permission_id_aea3d0e5_fk_auth_perm` (`permission_id`),
  CONSTRAINT `accounts_customuser__customuser_id_0deaefae_fk_accounts_` FOREIGN KEY (`customuser_id`) REFERENCES `accounts_customuser` (`id`),
  CONSTRAINT `accounts_customuser__permission_id_aea3d0e5_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `accounts_customuser_user_permissions` DISABLE KEYS */;

/*!40000 ALTER TABLE `accounts_customuser_user_permissions` ENABLE KEYS */;

--
-- Table structure for table `auth_group`
--

DROP TABLE IF EXISTS `auth_group`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `auth_group` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `auth_group` DISABLE KEYS */;

/*!40000 ALTER TABLE `auth_group` ENABLE KEYS */;

--
-- Table structure for table `auth_group_permissions`
--

DROP TABLE IF EXISTS `auth_group_permissions`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `auth_group_permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `permission_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (`group_id`,`permission_id`),
  KEY `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `auth_group_permissions` DISABLE KEYS */;

/*!40000 ALTER TABLE `auth_group_permissions` ENABLE KEYS */;

--
-- Table structure for table `auth_permission`
--

DROP TABLE IF EXISTS `auth_permission`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `auth_permission` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `content_type_id` int NOT NULL,
  `codename` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_permission_content_type_id_codename_01ab375a_uniq` (`content_type_id`,`codename`),
  CONSTRAINT `auth_permission_content_type_id_2f476e4b_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `auth_permission` DISABLE KEYS */;

/*!40000 ALTER TABLE `auth_permission` ENABLE KEYS */;

--
-- Table structure for table `businesses_businessprofile`
--

DROP TABLE IF EXISTS `businesses_businessprofile`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `businesses_businessprofile` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `company_name` varchar(255) NOT NULL,
  `company_website` varchar(200) DEFAULT NULL,
  `industry` varchar(100) NOT NULL,
  `company_description` longtext NOT NULL,
  `contact_email` varchar(254) NOT NULL,
  `contact_phone` varchar(20) NOT NULL,
  `country` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL,
  `typical_budget_min` decimal(10,2) DEFAULT NULL,
  `typical_budget_max` decimal(10,2) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `user_id` bigint NOT NULL,
  `ai_predicted_niche` varchar(100) DEFAULT NULL,
  `ai_predicted_popularity` varchar(20) DEFAULT NULL,
  `niche_probabilities` json NOT NULL DEFAULT (_utf8mb3'{}'),
  `niche_recommendation_explanation` longtext,
  `popularity_probabilities` json NOT NULL DEFAULT (_utf8mb3'{}'),
  `tier_recommendation_explanation` longtext,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `businesses_businessprofile_ai_predicted_niche_0f42b7e3` (`ai_predicted_niche`),
  KEY `businesses_businessprofile_ai_predicted_popularity_610eb302` (`ai_predicted_popularity`),
  CONSTRAINT `businesses_businessp_user_id_4445b269_fk_accounts_` FOREIGN KEY (`user_id`) REFERENCES `accounts_customuser` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `businesses_businessprofile` DISABLE KEYS */;

/*!40000 ALTER TABLE `businesses_businessprofile` ENABLE KEYS */;

--
-- Table structure for table `businesses_businesssearch`
--

DROP TABLE IF EXISTS `businesses_businesssearch`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `businesses_businesssearch` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `business_description` longtext NOT NULL,
  `budget_min` decimal(10,2) NOT NULL,
  `budget_max` decimal(10,2) NOT NULL,
  `top_k` int NOT NULL,
  `predicted_niche_probabilities` json NOT NULL,
  `predicted_popularity_probabilities` json NOT NULL,
  `matched_influencers` json NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `business_user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `businesses_businesss_business_user_id_a44c6705_fk_accounts_` (`business_user_id`),
  CONSTRAINT `businesses_businesss_business_user_id_a44c6705_fk_accounts_` FOREIGN KEY (`business_user_id`) REFERENCES `accounts_customuser` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `businesses_businesssearch` DISABLE KEYS */;

/*!40000 ALTER TABLE `businesses_businesssearch` ENABLE KEYS */;

--
-- Table structure for table `businesses_collaborationrequest`
--

DROP TABLE IF EXISTS `businesses_collaborationrequest`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `businesses_collaborationrequest` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `status` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `campaign_description` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `budget_offer` decimal(10,2) DEFAULT NULL,
  `response_message` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `business_id` bigint NOT NULL,
  `influencer_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `businesses_collabora_business_id_667cd1a2_fk_businesse` (`business_id`),
  KEY `businesses_collabora_influencer_id_d51a6cec_fk_influence` (`influencer_id`),
  KEY `businesses_collaborationrequest_status_2d5c747a` (`status`),
  CONSTRAINT `businesses_collabora_business_id_667cd1a2_fk_businesse` FOREIGN KEY (`business_id`) REFERENCES `businesses_businessprofile` (`id`),
  CONSTRAINT `businesses_collabora_influencer_id_d51a6cec_fk_influence` FOREIGN KEY (`influencer_id`) REFERENCES `influencers_influencerprofile` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `businesses_collaborationrequest` DISABLE KEYS */;

/*!40000 ALTER TABLE `businesses_collaborationrequest` ENABLE KEYS */;

--
-- Table structure for table `django_admin_log`
--

DROP TABLE IF EXISTS `django_admin_log`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `django_admin_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action_time` datetime(6) NOT NULL,
  `object_id` longtext,
  `object_repr` varchar(200) NOT NULL,
  `action_flag` smallint unsigned NOT NULL,
  `change_message` longtext NOT NULL,
  `content_type_id` int DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (`content_type_id`),
  KEY `django_admin_log_user_id_c564eba6_fk_accounts_customuser_id` (`user_id`),
  CONSTRAINT `django_admin_log_content_type_id_c4bce8eb_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`),
  CONSTRAINT `django_admin_log_user_id_c564eba6_fk_accounts_customuser_id` FOREIGN KEY (`user_id`) REFERENCES `accounts_customuser` (`id`),
  CONSTRAINT `django_admin_log_chk_1` CHECK ((`action_flag` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `django_admin_log` DISABLE KEYS */;

/*!40000 ALTER TABLE `django_admin_log` ENABLE KEYS */;

--
-- Table structure for table `django_content_type`
--

DROP TABLE IF EXISTS `django_content_type`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `django_content_type` (
  `id` int NOT NULL AUTO_INCREMENT,
  `app_label` varchar(100) NOT NULL,
  `model` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `django_content_type_app_label_model_76bd3d3b_uniq` (`app_label`,`model`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `django_content_type` DISABLE KEYS */;

/*!40000 ALTER TABLE `django_content_type` ENABLE KEYS */;

--
-- Table structure for table `django_migrations`
--

DROP TABLE IF EXISTS `django_migrations`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `django_migrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `app` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `applied` datetime(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `django_migrations` DISABLE KEYS */;

/*!40000 ALTER TABLE `django_migrations` ENABLE KEYS */;

--
-- Table structure for table `django_session`
--

DROP TABLE IF EXISTS `django_session`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `django_session` (
  `session_key` varchar(40) NOT NULL,
  `session_data` longtext NOT NULL,
  `expire_date` datetime(6) NOT NULL,
  PRIMARY KEY (`session_key`),
  KEY `django_session_expire_date_a5c62663` (`expire_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `django_session` DISABLE KEYS */;

/*!40000 ALTER TABLE `django_session` ENABLE KEYS */;

--
-- Table structure for table `influencers_influencerprofile`
--

DROP TABLE IF EXISTS `influencers_influencerprofile`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `influencers_influencerprofile` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `instagram_handle` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `access_token` longtext COLLATE utf8mb4_unicode_ci,
  `instagram_business_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `verification_status` tinyint(1) NOT NULL,
  `followers_count` int NOT NULL,
  `media_count` int NOT NULL,
  `ave_impressions` double NOT NULL,
  `ave_reach` double NOT NULL,
  `ave_engagement` double NOT NULL,
  `ave_saves` double NOT NULL,
  `ave_video_views` double DEFAULT NULL,
  `engagement_rate_percent` double NOT NULL,
  `follower_growth` int NOT NULL,
  `follower_growth_rate_percent` double NOT NULL,
  `profile_views` int NOT NULL,
  `female_audience_percentage` double NOT NULL,
  `male_audience_percentage` double NOT NULL,
  `audience_summary_string` longtext COLLATE utf8mb4_unicode_ci,
  `last_data_fetch` datetime(6) DEFAULT NULL,
  `data_processing_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `error_message` longtext COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `user_id` bigint NOT NULL,
  `biography` longtext COLLATE utf8mb4_unicode_ci,
  `following_count` int NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `niche_probabilities` json NOT NULL DEFAULT (_utf8mb3'{}'),
  `popularity_probabilities` json NOT NULL DEFAULT (_utf8mb3'{}'),
  `processed_data_snapshot` json NOT NULL DEFAULT (_utf8mb3'{}'),
  `ai_predicted_niche` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ai_predicted_popularity` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `authenticity_score` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bot_detection_flags` json NOT NULL DEFAULT (_utf8mb3'[]'),
  `estimated_price_avg` decimal(10,2) DEFAULT NULL,
  `estimated_price_max` decimal(10,2) DEFAULT NULL,
  `estimated_price_min` decimal(10,2) DEFAULT NULL,
  `niche_classification_explanation` longtext COLLATE utf8mb4_unicode_ci,
  `tier_classification_explanation` longtext COLLATE utf8mb4_unicode_ci,
  `avg_comments` double NOT NULL,
  `avg_likes` double NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `instagram_handle` (`instagram_handle`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `influencers_influencerprofile_ai_predicted_niche_cc037eb2` (`ai_predicted_niche`),
  KEY `influencers_influencerprofile_ai_predicted_popularity_7fea1873` (`ai_predicted_popularity`),
  CONSTRAINT `influencers_influenc_user_id_19d4dc2a_fk_accounts_` FOREIGN KEY (`user_id`) REFERENCES `accounts_customuser` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=1553 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `influencers_influencerprofile` DISABLE KEYS */;

/*!40000 ALTER TABLE `influencers_influencerprofile` ENABLE KEYS */;

--
-- Table structure for table `influencers_mediapost`
--

DROP TABLE IF EXISTS `influencers_mediapost`;

/*!40101 SET @saved_cs_client     = @@character_set_client */;

/*!50503 SET character_set_client = utf8mb4 */;

CREATE TABLE `influencers_mediapost` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `media_id` varchar(100) NOT NULL,
  `media_type` varchar(20) NOT NULL,
  `caption` longtext,
  `timestamp` datetime(6) DEFAULT NULL,
  `impressions` int NOT NULL,
  `reach` int NOT NULL,
  `engagement` int NOT NULL,
  `saved` int NOT NULL,
  `video_views` int DEFAULT NULL,
  `fetched_at` datetime(6) NOT NULL,
  `influencer_id` bigint NOT NULL,
  `comment_count` int NOT NULL,
  `like_count` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `media_id` (`media_id`),
  KEY `influencers_influen_fc88cb_idx` (`influencer_id`,`timestamp` DESC),
  CONSTRAINT `influencers_mediapos_influencer_id_b5d8489a_fk_influence` FOREIGN KEY (`influencer_id`) REFERENCES `influencers_influencerprofile` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=603 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

/*!40101 SET character_set_client = @saved_cs_client */;

/*!40000 ALTER TABLE `influencers_mediapost` DISABLE KEYS */;

/*!40000 ALTER TABLE `influencers_mediapost` ENABLE KEYS */;

/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;

/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;

/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;

/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;

/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-06 17:33:25
