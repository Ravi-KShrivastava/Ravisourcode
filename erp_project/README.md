# ERP Project Workspace

A clean working directory structure for Oracle APEX and PL/SQL projects.

## Main Folders
- src/sql/ - SQL source objects
  - tables/
  - packages/
  - triggers/
  - sequences/
  - views/
- src/apex/ - APEX application files
  - workspace/
  - shared_components/
  - pages/
- data/ - Seed and migration data
  - seed/
  - migrations/
- backup/ - Export backups and snapshots

## Recommended Use
- Keep database object definitions in src/sql/
- Keep APEX application assets in src/apex/
- Store reusable data in data/
- Archive backups in backup/
