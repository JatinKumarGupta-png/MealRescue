-- Automatically creates an isolated test database on initial container bootstrap
SELECT 'CREATE DATABASE mealrescue_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'mealrescue_test')\gexec
