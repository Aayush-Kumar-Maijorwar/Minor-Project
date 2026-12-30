import io

import pytest

torch = pytest.importorskip("torch")

from app.predictors.ecg import EcgPredictor, parse_heartbeat
from app.predictors.image import ImagePredictor


def test_image_predictor_loads_fake_checkpoint_and_predicts(fake_artifacts_dir):
    ckpt_path = fake_artifacts_dir / "tb" / "tb_best.pt"
    predictor = ImagePredictor(ckpt_path)
    assert predictor.arch == "tiny_test_cnn"

    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (64, 64), color=(120, 120, 120)).save(buf, format="PNG")
    p = predictor.predict_bytes(buf.getvalue())
    assert 0.0 <= p <= 1.0


def test_ecg_predictor_loads_fake_checkpoint_and_predicts(tmp_path):
    """EcgPredictor itself still works (training/train_ecg.py can still produce a
    checkpoint for it) - there is just no registry slot wired to it anymore (no ecg
    model is deployed in this app; see DEMO_DIAGNOSIS.md)."""
    from app.predictors.ecg import Cnn1dSmall

    ckpt_path = tmp_path / "ecg_best.pt"
    model = Cnn1dSmall()
    torch.save(
        dict(task="hypertension_ecg_screen", arch="cnn1d_small", state_dict=model.state_dict(),
             input_len=187, threshold=0.5, classes=["normal", "abnormal"]),
        ckpt_path,
    )
    predictor = EcgPredictor(ckpt_path)
    assert predictor.input_len == 187

    p = predictor.predict([0.0] * 187)
    assert 0.0 <= p <= 1.0


def test_parse_heartbeat_requires_exactly_187_numbers():
    good = ",".join(["0.1"] * 187).encode()
    assert len(parse_heartbeat(good)) == 187

    bad = ",".join(["0.1"] * 100).encode()
    with pytest.raises(ValueError, match="187-sample heartbeat"):
        parse_heartbeat(bad)
