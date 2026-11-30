#!/usr/bin/env bash
set -euo pipefail

build_network="kisan-bol-build"
builder="kisan-bol-mtu1400"

if docker network inspect "$build_network" >/dev/null 2>&1; then
  network_mtu="$(docker network inspect --format '{{ index .Options "com.docker.network.driver.mtu" }}' "$build_network")"
  if [[ "$network_mtu" != "1400" ]]; then
    printf 'Docker network %s has MTU %s; expected 1400.\n' "$build_network" "$network_mtu" >&2
    exit 1
  fi
else
  docker network create \
    --driver bridge \
    --opt com.docker.network.driver.mtu=1400 \
    "$build_network" >/dev/null
fi

if docker buildx inspect "$builder" >/dev/null 2>&1; then
  docker buildx use "$builder"
else
  docker buildx create \
    --name "$builder" \
    --driver docker-container \
    --driver-opt "network=$build_network" \
    --use >/dev/null
fi

builder_details="$(docker buildx inspect "$builder")"
if [[ "$builder_details" != *"network=\"$build_network\""* ]]; then
  printf 'BuildKit builder %s is not attached to %s.\n' "$builder" "$build_network" >&2
  exit 1
fi

docker buildx inspect --bootstrap "$builder" >/dev/null
docker compose up --build -d
