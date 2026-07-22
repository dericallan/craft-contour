from pydantic import BaseModel, Field


class ImageGenerateRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=500)
    session_id: str | None = None


class ImageGenerateOut(BaseModel):
    image_url: str
