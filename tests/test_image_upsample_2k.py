import base64

from src.Bridge.flow.protocol import (
    IMAGE_UPSAMPLE_RPC,
    build_image_upsample_2k_args,
    extract_upsampled_image_bytes,
)


def test_build_image_upsample_2k_args_shape():
    args = build_image_upsample_2k_args(
        media_id="021A541D-FD86-4E05-950E-44646CD35C00",
        project_id="AE7CE3EB-D0EE-4E8A-9135-6BC076B4091C",
        recaptcha_token="tok-123",
    )
    assert IMAGE_UPSAMPLE_RPC == "SPrCad"
    assert args[0] == "021a541d-fd86-4e05-950e-44646cd35c00"
    assert args[1] == 1
    assert args[2][1] == 22
    assert args[2][5] == "ae7ce3eb-d0ee-4e8a-9135-6bc076b4091c"
    assert args[2][10] == ["tok-123", 1]


def test_extract_upsampled_image_bytes():
    payload = b"\xff\xd8\xff" + b"0" * 2048
    b64 = base64.b64encode(payload).decode("ascii")
    assert extract_upsampled_image_bytes([{"meta": 1}, b64]) == payload
    assert extract_upsampled_image_bytes(["only_one"]) is None
    assert extract_upsampled_image_bytes([None, "not-valid-base64!!!"]) is None
