#!/bin/sh
# Links the app's data and uploads folders to the persistent volume.
set -e
mkdir -p /data/data /data/uploads
[ -e /app/data ] && [ ! -L /app/data ] && rm -rf /app/data
[ -e /app/uploads ] && [ ! -L /app/uploads ] && rm -rf /app/uploads
ln -sfn /data/data /app/data
ln -sfn /data/uploads /app/uploads
if [ -z "$SESSION_SECRET" ]; then
  echo "SESSION_SECRET is not set. Refusing to start in production." >&2
  exit 1
fi
exec "$@"
