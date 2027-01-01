# How a hosting service builds and runs Schmoll Crossword's server.
# A Dockerfile is a recipe for a "container": a small Linux machine with exactly what the app needs.
# The website itself is a separate static site (render.yaml); this image is only the Java server, so it carries
# only what the server serves itself (the admin page, the error pages, the share-picture fonts), not the game's
# 200 MB of scripts, pictures and music. Two stages: one has Maven and builds the jar, the last only has Java and runs
# it (smaller, safer). Built to deploy and start fast: libraries are downloaded in their own layer (reused when only
# code changes), the jar is small, and the Java classes the server needs are saved in an archive at build time so
# it starts in about half the time.

# ---- Stage 1: build ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline          # download libraries first, so Docker can reuse them when only code changes
COPY src ./src
# What the server serves from its own address (everything else is on the static site)
COPY web/admin.html ./site/admin.html
COPY web/css/admin.css ./site/css/admin.css
COPY web/js/admin.js ./site/js/admin.js
COPY web/error ./site/error
COPY web/fonts/LilitaOne-Regular.ttf web/fonts/Quicksandwght.ttf ./site/fonts/
COPY docker/api-index.html ./site/index.html
# Tests run on your computer (mvn test) before you push; skipping them here (and not compiling them) keeps deploys
# fast and avoids timing tests failing on a slow build machine.
RUN mvn -q package -Dmaven.test.skip=true -Dweb.dir=site

# ---- Stage 2: run ----
FROM eclipse-temurin:21-jre
WORKDIR /app

# curl for the health check below
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# The app runs as its own user, not root: if someone ever found a hole in it, they couldn't change the system.
# /data (puzzles, reports, leaderboard) belongs to that user. A host's persistent disk mounted at /data must be
# writable by it too (uid 10001); the admin status page says if it isn't.
RUN useradd --system --uid 10001 --no-create-home --shell /usr/sbin/nologin schmoll \
    && mkdir -p /data && chown schmoll:schmoll /data

# The jar is unpacked (Spring Boot's own "extract" tool) and the server is started once, only to build up the saved
# list of the Java classes it loads (app.jsa); later starts read that instead of loading them one by one. If this
# step fails, the server still starts, only a little slower.
COPY --from=build /app/target/crossword-backend-1.0-SNAPSHOT.jar /tmp/app.jar
# The server is always /app/server.jar: the unpacked jar (with its lib/ beside it) if unpacking worked, otherwise the
# whole jar as it was built. The build stops if there is no jar at all.
RUN set -e; \
    mkdir -p /app/unpacked; \
    if java -Djarmode=tools -jar /tmp/app.jar extract --destination /app/unpacked && [ -d /app/unpacked/lib ] && ls /app/unpacked/*.jar > /dev/null 2>&1; then \
        mv /app/unpacked/*.jar /app/server.jar && mv /app/unpacked/lib /app/lib; \
    else \
        echo "unpacking did not work; using the whole jar"; cp /tmp/app.jar /app/server.jar; \
    fi; \
    rm -rf /app/unpacked /tmp/app.jar; \
    (PUZZLE_DIR=/tmp/training java -XX:ArchiveClassesAtExit=/app/app.jsa -Dspring.context.exit=onRefresh -jar /app/server.jar > /tmp/training.log 2>&1 || echo "class list not made (the server still starts)"); \
    rm -rf /tmp/training /tmp/training.log; \
    chmod -R a+rX /app && chown -R schmoll:schmoll /app; \
    ls -la /app; test -s /app/server.jar
USER schmoll

# The daily puzzle changes at midnight in THIS time zone (the server's date picks the daily).
# Change it if most players live somewhere else.
ENV TZ=America/New_York
# Where daily puzzles are saved. Attach a persistent disk here on the host, or a restart loses today's clues.
ENV PUZZLE_DIR=/data
# The design options at /demo are only for a local server
ENV SHOW_DEMO=false
# Remember each static file's content hash (IndexPage, LongCache)
ENV RESOURCE_CACHE=true

# The Claude API key is NOT in here. Set it as a secret environment variable in the host's dashboard.

EXPOSE 8080
# Docker asks the app every 30 seconds whether it's up (the host may use its own check on /api/health instead)
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD curl -fsS "http://localhost:${PORT:-8080}/api/health" || exit 1
# MaxRAMPercentage: the most the puzzles and requests (the "heap") may use. Java needs about 120 MB more for itself, so on
#   the 512 MB plan 75% could reach the limit, and the host stops a server that does. The game's own data is about 30 MB.
# ExitOnOutOfMemoryError: if it ever does run out, stop, so the host starts a fresh one instead of leaving it half-working.
# SerialGC: one small collector, the right one for a small container (less memory, less start-up work).
# SharedArchiveFile: the class list made above (ignored if it is missing).
CMD ["java", "-XX:MaxRAMPercentage=50", "-XX:+ExitOnOutOfMemoryError", "-XX:+UseSerialGC", "-XX:SharedArchiveFile=/app/app.jsa", "-Xshare:auto", "-jar", "/app/server.jar"]
