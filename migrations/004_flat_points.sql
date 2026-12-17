-- every problem is worth 100 points at every level
CREATE FUNCTION force_flat_points() RETURNS trigger LANGUAGE plpgsql AS
$$ BEGIN NEW.points := 100; RETURN NEW; END $$;
CREATE TRIGGER problems_flat_points BEFORE INSERT ON problems FOR EACH ROW EXECUTE FUNCTION force_flat_points();
