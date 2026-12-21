CREATE TABLE `duels` (
	`id` text PRIMARY KEY NOT NULL,
	`winner_id` integer NOT NULL,
	`loser_id` integer NOT NULL,
	`winner_elo_before` real NOT NULL,
	`winner_elo_after` real NOT NULL,
	`loser_elo_before` real NOT NULL,
	`loser_elo_after` real NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`winner_id`) REFERENCES `games`(`bgg_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`loser_id`) REFERENCES `games`(`bgg_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `duels_winner_id_idx` ON `duels` (`winner_id`);--> statement-breakpoint
CREATE INDEX `duels_loser_id_idx` ON `duels` (`loser_id`);--> statement-breakpoint
CREATE TABLE `games` (
	`bgg_id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`image` text,
	`min_players` integer NOT NULL,
	`max_players` integer NOT NULL,
	`min_time` integer NOT NULL,
	`max_time` integer NOT NULL,
	`weight` real NOT NULL,
	`categories` text NOT NULL,
	`mechanics` text NOT NULL,
	`bgg_rank` integer,
	`bgg_rating` real,
	`bgg_fetched_at` text NOT NULL,
	`elo` real NOT NULL,
	`duel_count` integer DEFAULT 0 NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`stars` integer,
	`added_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
