from os import getenv

from redis import Redis
from redis.backoff import NoBackoff
from redis.retry import Retry


client = Redis.from_url(
    getenv("REDIS_URL", "redis://127.0.0.1:6379/0"),
    decode_responses=True,
    socket_connect_timeout=0.3,
    socket_timeout=0.3,
    retry=Retry(NoBackoff(), 0),
)
