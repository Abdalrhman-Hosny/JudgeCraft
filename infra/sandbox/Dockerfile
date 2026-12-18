# Image that compiles and runs untrusted student code. It never runs as root (see docker-runner.ts).
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends gcc g++ libc6-dev python3 openjdk-17-jdk-headless \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir /w && chown 65534:65534 /w
WORKDIR /w
