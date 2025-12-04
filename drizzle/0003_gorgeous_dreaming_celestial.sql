CREATE TABLE `shippingSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`type` enum('included','separate','regional') NOT NULL,
	`price` int NOT NULL DEFAULT 0,
	`region` varchar(255),
	`isActive` boolean NOT NULL DEFAULT true,
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shippingSettings_id` PRIMARY KEY(`id`)
);
