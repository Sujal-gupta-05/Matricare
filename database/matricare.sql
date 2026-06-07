-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jun 05, 2026 at 11:44 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `matricare`
--

-- --------------------------------------------------------

--
-- Table structure for table `mother_profiles`
--

CREATE TABLE `mother_profiles` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `age` int(11) DEFAULT NULL,
  `height` decimal(5,2) DEFAULT NULL,
  `pregnancy_week` int(11) DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `blood_group` varchar(10) DEFAULT NULL,
  `weight` decimal(5,2) DEFAULT NULL,
  `risk_status` varchar(50) DEFAULT 'Low Risk',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `mother_profiles`
--

INSERT INTO `mother_profiles` (`id`, `user_id`, `age`, `height`, `pregnancy_week`, `due_date`, `blood_group`, `weight`, `risk_status`, `created_at`) VALUES
(1, 1, 25, 162.56, 3, '2027-02-09', 'AB+', 65.00, 'Low Risk', '2026-06-05 05:55:41'),
(2, 2, 21, 172.72, 4, '2026-02-01', 'B+', 70.00, 'Low Risk', '2026-06-05 07:02:46');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `mobile` varchar(15) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('mother','asha') DEFAULT 'mother',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `mobile`, `password`, `role`, `created_at`) VALUES
(1, 'Himani Nayyar', '9872617648', '$2b$10$O7TeqiDJS1K74rHGDQfp1O3mC1OCbTgm47aY/O8tSz/PCH9EBDvYm', 'mother', '2026-06-02 07:17:35'),
(2, 'Sujal Gupta', '9682534623', '$2b$10$lmpm/69iPgKENI79XTwKYeRJbdKdvRhmUG30bqSTRxMZ/2dVFVqcS', 'mother', '2026-06-02 07:19:46');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `mother_profiles`
--
ALTER TABLE `mother_profiles`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `mother_profiles`
--
ALTER TABLE `mother_profiles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `mother_profiles`
--
ALTER TABLE `mother_profiles`
  ADD CONSTRAINT `mother_profiles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
