"""Image reader required by the upstream 3D image-conditioned trainer."""
from io import BytesIO
from PIL import Image


def read_image(data):
    with Image.open(BytesIO(data)) as image:
        return image.convert("RGB")
