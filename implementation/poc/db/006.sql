CREATE OR REPLACE FUNCTION clab_recreated.reject_source_snapshot_update()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'SOURCE_SNAPSHOT_IMMUTABLE';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS source_snapshots_immutable ON clab_recreated.source_snapshots;
CREATE TRIGGER source_snapshots_immutable
BEFORE UPDATE ON clab_recreated.source_snapshots
FOR EACH ROW EXECUTE FUNCTION clab_recreated.reject_source_snapshot_update();