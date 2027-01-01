"""Local inference. Neither input queries nor vectors are written to disk."""

import hashlib
import os
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

LAB = Path(__file__).resolve().parent
TOOLS = Path(os.getenv("ONWARD_TOOLS", LAB / ".cache"))
MODELS = TOOLS / "models" / "node_modules"
MODEL_FILES = {
    "mini": (
        "@maycombhq/embed-model",
        "model.onnx",
        "tokenizer.json",
        "759c3cd2b7fe7e93933ad23c4c9181b7396442a2ed746ec7c1d46192c469c46e",
        "da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0",
    ),
    "bge": (
        "impro-plugin-semantic-mute-model",
        "bge-small-en-v1.5-q8.onnx",
        "bge-small-en-v1.5-tokenizer.json",
        "bf490cda80c5d8b2c8068e60f37304638846cdb1fd124886e42046a7bd56cc63",
        "d241a60d5e8f04cc1b2b3e9ef7a4921b27bf526d9f6050ab90f9267a1f9e5c66",
    ),
}


def normalize(a):
    norm = np.linalg.norm(a, axis=-1, keepdims=True)
    if not (np.isfinite(norm).all() and (norm > 0).all()):
        raise ValueError("Invalid embedding")
    return a / norm


class Encoder:
    def __init__(self, name):
        self.name = name
        folder, model, tokenizer, model_hash, token_hash = MODEL_FILES[name]
        source = MODELS / folder
        for path, expected in [(source / model, model_hash), (source / tokenizer, token_hash)]:
            if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise ValueError(f"Wrong checksum for {path.name}")
        self.tok = Tokenizer.from_file(str(source / tokenizer))
        self.tok.enable_truncation(max_length=256)
        self.tok.enable_padding(pad_id=0, pad_token="[PAD]")
        ort.disable_telemetry_events()
        options = ort.SessionOptions()
        options.intra_op_num_threads = 3
        options.inter_op_num_threads = 1
        self.net = ort.InferenceSession(
            str(source / model), options, providers=["CPUExecutionProvider"]
        )

    def encode(self, texts):
        output = []
        # Quantization dynamically scales by batch. Each query has to be independent.
        step = 1 if self.name == "bge" else 16
        for i in range(0, len(texts), step):
            tokens = self.tok.encode_batch(texts[i : i + step])
            mask = np.array([v.attention_mask for v in tokens], dtype=np.int64)
            inputs = {
                "input_ids": np.array([v.ids for v in tokens], dtype=np.int64),
                "attention_mask": mask,
                "token_type_ids": np.zeros_like(mask),
            }
            hidden = self.net.run(["last_hidden_state"], inputs)[0]
            if self.name == "bge":
                pooled = hidden[:, 0]
            else:
                pooled = (hidden * mask[..., None]).sum(axis=1) / mask.sum(axis=1, keepdims=True)
            output.append(normalize(pooled))
        return np.vstack(output)
