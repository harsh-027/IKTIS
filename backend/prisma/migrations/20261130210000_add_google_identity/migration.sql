-- Add the immutable Google account identifier used for provider lookup.
ALTER TABLE `users` ADD COLUMN `googleSubject` VARCHAR(255) NULL;

CREATE UNIQUE INDEX `users_googleSubject_key` ON `users`(`googleSubject`);
