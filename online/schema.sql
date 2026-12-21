CREATE TABLE `queue` (
	`host` text PRIMARY KEY NOT NULL,
	`guest` text,
	`created` integer NOT NULL,
	`active` integer NOT NULL,
	`partner` integer,
	`offer` text,
	`answer` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `queue_guest_unique` ON `queue` (`guest`);--> statement-breakpoint
CREATE INDEX `waiting` ON `queue` (`guest`,`created`);