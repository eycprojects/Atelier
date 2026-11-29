CREATE TABLE `cup_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cup_transfers` (
	`id` text PRIMARY KEY NOT NULL,
	`tablet_hash` text NOT NULL,
	`phone_hash` text NOT NULL,
	`expires` integer NOT NULL,
	`status` text NOT NULL,
	`brief` text,
	`cup` text,
	`submission` text
);
--> statement-breakpoint
CREATE INDEX `cup_expiry` ON `cup_transfers` (`expires`);