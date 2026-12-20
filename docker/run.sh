#!/bin/bash
set -eu
java -Xms32m -Xmx280m -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 \
  -Dcard.public-host=true -jar /app/card.jar --server.port=8081 &
java_pid=$!
nginx -g 'daemon off;' &
nginx_pid=$!
trap 'kill "$java_pid" "$nginx_pid" 2>/dev/null || true' EXIT
wait -n "$java_pid" "$nginx_pid"
