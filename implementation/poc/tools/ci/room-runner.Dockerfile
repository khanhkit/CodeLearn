FROM debian:trixie-slim AS room-build

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential git ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN git clone https://github.com/shaiq-dev/room.git /src \
    && cd /src \
    && git checkout --detach f33d00704c48774e88d1da9a9112f3b36938d846 \
    && test "$(git rev-parse HEAD)" = f33d00704c48774e88d1da9a9112f3b36938d846 \
    && make

FROM node:24.23.0-trixie-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libc6-dev python3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=room-build /src/build/room /usr/local/bin/room
COPY tools/ci/judge0-room-adapter.py /app/judge0-room-adapter.py

RUN chmod 0755 /usr/local/bin/room \
    && mkdir -p /var/lib/room \
    && chmod 0700 /var/lib/room

ENV PYTHONDONTWRITEBYTECODE=1
EXPOSE 2358
CMD ["python3", "/app/judge0-room-adapter.py"]