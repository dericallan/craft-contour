import base64
import uuid

import boto3
from botocore.config import Config

from config import settings


def _client():
    return boto3.client(
        "s3",
        endpoint_url=settings.ai_images_bucket_endpoint,
        aws_access_key_id=settings.ai_images_bucket_access_key_id,
        aws_secret_access_key=settings.ai_images_bucket_secret_access_key,
        region_name=settings.ai_images_bucket_region,
        config=Config(s3={"addressing_style": "virtual"}),
    )


def upload_generated_image(b64_json: str) -> str:
    """Uploads a base64-encoded PNG and returns a presigned GET URL (24h expiry)."""
    image_bytes = base64.b64decode(b64_json)
    key = f"{uuid.uuid4()}.png"
    client = _client()
    client.put_object(
        Bucket=settings.ai_images_bucket_name,
        Key=key,
        Body=image_bytes,
        ContentType="image/png",
    )
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.ai_images_bucket_name, "Key": key},
        ExpiresIn=86400,
    )
