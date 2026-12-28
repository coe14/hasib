CREATE TABLE "DailyPlan" (
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "day" TEXT NOT NULL CHECK ("day" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' AND "day"::date IS NOT NULL),
    "blocks" JSONB NOT NULL CHECK (jsonb_typeof("blocks") = 'array'),
    "revision" INTEGER NOT NULL CHECK ("revision" > 0),
    PRIMARY KEY ("userId", "day")
);
